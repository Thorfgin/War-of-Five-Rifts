import Phaser from 'phaser';
import { ArenaConfig, createArenaConfig, DEFAULT_ARENA_CONFIG } from '../config/arenaConfig.js';
import { createEnemyConfig, EnemyConfig } from '../config/enemyConfig.js';
import { createMovementConfig, MovementConfig } from '../config/movementConfig.js';
import { createWeaponConfig, WeaponConfig } from '../config/weaponConfig.js';
import {
  createInitialMovementState,
  MovementState,
  stepMovementState,
  WasdInputState
} from '../gameplay/isometricMovement.js';
import {
  createPrimaryWeaponState,
  PrimaryWeaponState,
  stepPrimaryWeapon,
  stepProjectiles
} from '../gameplay/primaryWeapon.js';
import {
  createEnemyWaveSystemState,
  EnemyWaveSystemState,
  spawnEnemy,
  stepEnemies,
  stepEnemyProjectiles,
  resolveCombatGroundCollisions
} from '../gameplay/enemySystem.js';
import {
  CombatCollisionState,
  createCombatCollisionState
} from '../gameplay/groundCollision.js';
import {
  applyFogOverlayLayerDepth,
  DisplayObjectLike,
  syncEntityWithFog,
  WorldEntityLike
} from '../gameplay/arenaSceneFogSync.js';
import { computeEntityDepth, LAYER_DEPTH } from '../gameplay/fogVisibility.js';
import { getArenaScreenBounds, screenToWorld, worldToScreen } from '../math/isometry.js';
import { IsoArenaRenderer } from '../render/IsoArenaRenderer.js';
import { PlayerMarkerRenderer } from '../render/PlayerMarkerRenderer.js';
import { ProjectileRenderer } from '../render/ProjectileRenderer.js';
import { EnemyRenderItem, EnemyRenderer } from '../render/EnemyRenderer.js';

interface WasdKeys {
  w: Phaser.Input.Keyboard.Key;
  a: Phaser.Input.Keyboard.Key;
  s: Phaser.Input.Keyboard.Key;
  d: Phaser.Input.Keyboard.Key;
}

interface SceneGraphicsHost {
  add?: {
    graphics?(): unknown;
  };
  cameras?: {
    main?: {
      centerOn?(x: number, y: number): void;
    };
  };
}

const PLAYER_LAYER_DEPTH = 20;
const PROJECTILE_LAYER_DEPTH = 21;
const ENEMY_LAYER_DEPTH = 22;
const HUD_LAYER_DEPTH = 100;
const MAX_ACTIVE_ENEMIES = 18;
const WAVE_SIZE = 4;

export class ArenaScene extends Phaser.Scene {
  private arenaConfig: ArenaConfig = createArenaConfig();
  private movementConfig: MovementConfig = createMovementConfig();
  private weaponConfig: WeaponConfig = createWeaponConfig();
  private enemyConfig: EnemyConfig = createEnemyConfig();
  private arenaRenderer?: IsoArenaRenderer;
  private fogOverlayGraphics?: Phaser.GameObjects.Graphics;
  private playerGraphics?: Phaser.GameObjects.Graphics;
  private projectileGraphics?: Phaser.GameObjects.Graphics;
  private enemyGraphics?: Phaser.GameObjects.Graphics;
  private playerRenderer?: PlayerMarkerRenderer;
  private projectileRenderer?: ProjectileRenderer;
  private enemyRenderer?: EnemyRenderer;
  private playerState: MovementState = createInitialMovementState(
    { x: 64, y: 64 },
    this.arenaConfig,
    this.movementConfig
  );
  private weaponState: PrimaryWeaponState = createPrimaryWeaponState(this.weaponConfig);
  private waveState: EnemyWaveSystemState = createEnemyWaveSystemState(this.enemyConfig);
  private collisionState: CombatCollisionState = createCombatCollisionState(100);
  private wasdKeys?: WasdKeys;
  private statusText?: Phaser.GameObjects.Text;
  private pointerWorld = { x: 64, y: 64 };
  private handleContextMenu?: (event: MouseEvent) => void;
  private waveAngleOffset = 0;
  private readonly entityVisuals: Map<string, DisplayObjectLike> = new Map();
  private externalEnemies: WorldEntityLike[] = [];
  private externalProjectiles: WorldEntityLike[] = [];

  constructor(
    sceneOrConfig?: unknown,
    arenaConfigArg?: ArenaConfig,
    initialFocusWorld?: { x: number; y: number }
  ) {
    super({ key: 'ArenaScene' });
    if (arenaConfigArg) {
      this.arenaConfig = arenaConfigArg;
    }
    if (initialFocusWorld) {
      this.playerState = createInitialMovementState(
        initialFocusWorld,
        this.arenaConfig,
        this.movementConfig
      );
      this.pointerWorld = { ...initialFocusWorld };
    }
    const host = sceneOrConfig as SceneGraphicsHost | undefined;
    if (host && typeof host.add?.graphics === 'function') {
      this.ensureSceneLayers(host, initialFocusWorld ?? this.playerState.position);
    }
  }

  private getSightRadiusTiles(): number {
    const cfg = this.arenaConfig as ArenaConfig & { sightRadiusTiles?: number };
    return typeof cfg.sightRadiusTiles === 'number' && cfg.sightRadiusTiles > 0
      ? cfg.sightRadiusTiles
      : 12;
  }

  private ensureSceneLayers(
    host: SceneGraphicsHost | undefined,
    focusWorld: { x: number; y: number }
  ): void {
    const graphicsFactory =
      host?.add?.graphics ?? (this.add as unknown as SceneGraphicsHost['add'])?.graphics;
    if (typeof graphicsFactory !== 'function') {
      return;
    }

    if (!this.arenaRenderer) {
      const arenaGraphics = graphicsFactory.call(host?.add ?? this.add) as Phaser.GameObjects.Graphics;
      if (arenaGraphics && typeof arenaGraphics.setDepth === 'function') {
        arenaGraphics.setDepth(LAYER_DEPTH.ARENA_FLOOR);
      }
      this.arenaRenderer = new IsoArenaRenderer(arenaGraphics as never, this.arenaConfig);
    }

    if (!this.fogOverlayGraphics) {
      const fogGraphics = graphicsFactory.call(host?.add ?? this.add) as Phaser.GameObjects.Graphics;
      if (fogGraphics) {
        this.fogOverlayGraphics = fogGraphics;
        applyFogOverlayLayerDepth(this.fogOverlayGraphics, this.arenaConfig);
      }
    }

    if (this.arenaRenderer) {
      this.arenaRenderer.renderArena(focusWorld);
    }
  }

  public getRenderer(): IsoArenaRenderer | undefined {
    return this.arenaRenderer;
  }

  public setEntities(
    enemies: WorldEntityLike[],
    projectiles: WorldEntityLike[] = [],
    visualsById?: Record<string, DisplayObjectLike>
  ): void {
    this.externalEnemies = enemies;
    this.externalProjectiles = projectiles;
    if (visualsById) {
      for (const [id, visual] of Object.entries(visualsById)) {
        this.entityVisuals.set(id, visual);
      }
    }
  }

  public registerEntityVisual(id: string, visual: DisplayObjectLike): void {
    this.entityVisuals.set(id, visual);
  }

  public updateFrame(
    playerPos: { x: number; y: number },
    cameraTarget?: DisplayObjectLike,
    scene?: SceneGraphicsHost
  ): {
    playerDepth: number;
    enemyVisibilities: Array<{ id?: string; visible: boolean; alpha: number; depth: number }>;
    projectileVisibilities: Array<{ id?: string; visible: boolean; alpha: number; depth: number }>;
  } {
    const focusWorld = { x: playerPos.x, y: playerPos.y };
    this.ensureSceneLayers(scene, focusWorld);

    if (this.arenaRenderer) {
      this.arenaRenderer.renderArena(focusWorld);
    }
    if (this.fogOverlayGraphics) {
      applyFogOverlayLayerDepth(this.fogOverlayGraphics, this.configOrDefault());
    }

    const focusScreen = worldToScreen(focusWorld, this.configOrDefault());
    scene?.cameras?.main?.centerOn?.(focusScreen.x, focusScreen.y);

    const playerSync = this.arenaRenderer
      ? syncEntityWithFog({ id: 'player', position: focusWorld, active: true }, cameraTarget, this.arenaRenderer, focusWorld, true)
      : { fogState: 'visible' as const, visible: true, alpha: 1, depth: computeEntityDepth(focusWorld.x, focusWorld.y) };

    const enemyVisibilities = this.externalEnemies.map((enemy, idx) => {
      const key = enemy.id ?? `enemy_${idx}`;
      const visual = this.entityVisuals.get(key);
      if (!this.arenaRenderer) {
        return { id: enemy.id, visible: true, alpha: 1, depth: computeEntityDepth(enemy.position.x, enemy.position.y) };
      }
      const synced = syncEntityWithFog(enemy, visual, this.arenaRenderer, focusWorld, false);
      return { id: enemy.id, visible: synced.visible, alpha: synced.alpha, depth: synced.depth };
    });

    const projectileVisibilities = this.externalProjectiles.map((proj, idx) => {
      const key = proj.id ?? `proj_${idx}`;
      const visual = this.entityVisuals.get(key);
      if (!this.arenaRenderer) {
        return { id: proj.id, visible: true, alpha: 1, depth: computeEntityDepth(proj.position.x, proj.position.y) };
      }
      const synced = syncEntityWithFog(proj, visual, this.arenaRenderer, focusWorld, false);
      return { id: proj.id, visible: synced.visible, alpha: synced.alpha, depth: synced.depth };
    });

    return {
      playerDepth: playerSync.depth,
      enemyVisibilities,
      projectileVisibilities
    };
  }

  private configOrDefault(): ArenaConfig {
    return this.arenaConfig ?? DEFAULT_ARENA_CONFIG;
  }

  private renderCombatLayers(): void {
    const focusWorld = this.playerState.position;
    this.arenaRenderer?.renderArena(focusWorld);

    if (this.playerGraphics) {
      this.playerGraphics.setDepth(PLAYER_LAYER_DEPTH);
    }
    if (this.projectileGraphics) {
      this.projectileGraphics.setDepth(PROJECTILE_LAYER_DEPTH);
    }
    if (this.enemyGraphics) {
      this.enemyGraphics.setDepth(ENEMY_LAYER_DEPTH);
    }
    if (this.fogOverlayGraphics) {
      applyFogOverlayLayerDepth(this.fogOverlayGraphics, this.arenaConfig);
    }

    const focusScreen = worldToScreen(focusWorld, this.arenaConfig);
    this.cameras.main.centerOn(focusScreen.x, focusScreen.y);

    const fogContext = {
      focusWorld,
      sightRadiusTiles: this.getSightRadiusTiles()
    };

    const allEnemies = this.waveState.enemyPool.getAllItems() as ReadonlyArray<EnemyRenderItem>;
    const allEnemyShots = this.waveState.enemyProjectilePool.getAllItems();

    this.playerRenderer?.render(this.playerState);
    this.projectileRenderer?.render(this.weaponState.pool.getAllItems());
    this.enemyRenderer?.render(allEnemies, allEnemyShots, fogContext);
  }

  private spawnSquadOutsideFog(count: number): void {
    const sightRadius = this.getSightRadiusTiles();
    const spawnRadius = sightRadius + 4.5;
    const minX = 1.5;
    const maxX = Math.max(minX + 1, this.arenaConfig.cols - 1.5);
    const minY = 1.5;
    const maxY = Math.max(minY + 1, this.arenaConfig.rows - 1.5);

    for (let i = 0; i < count; i++) {
      if (this.waveState.enemyPool.getActiveCount() >= MAX_ACTIVE_ENEMIES) {
        break;
      }
      const angle = this.waveAngleOffset + (i / Math.max(1, count)) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const radiusJitter = spawnRadius + (Math.random() - 0.5) * 2.5;
      const sx = Math.max(minX, Math.min(maxX, this.playerState.position.x + Math.cos(angle) * radiusJitter));
      const sy = Math.max(minY, Math.min(maxY, this.playerState.position.y + Math.sin(angle) * radiusJitter));
      const archetype = i % 2 === 0 ? 'runner' : 'skirmisher';
      spawnEnemy(this.waveState, archetype, { x: sx, y: sy }, this.arenaConfig, this.enemyConfig);
    }

    this.waveAngleOffset += 0.7;
  }

  public create(): void {
    const arenaGraphics = this.add.graphics();
    arenaGraphics.setDepth(LAYER_DEPTH.ARENA_FLOOR);
    this.arenaRenderer = new IsoArenaRenderer(arenaGraphics, this.arenaConfig);

    const startPos = {
      x: this.arenaConfig.cols * 0.5,
      y: this.arenaConfig.rows * 0.5
    };
    this.playerState = createInitialMovementState(
      startPos,
      this.arenaConfig,
      this.movementConfig
    );
    this.pointerWorld = { ...this.playerState.position };

    this.playerGraphics = this.add.graphics();
    this.playerGraphics.setDepth(PLAYER_LAYER_DEPTH);
    this.playerRenderer = new PlayerMarkerRenderer(
      this.playerGraphics,
      this.arenaConfig,
      this.movementConfig
    );

    this.projectileGraphics = this.add.graphics();
    this.projectileGraphics.setDepth(PROJECTILE_LAYER_DEPTH);
    this.projectileRenderer = new ProjectileRenderer(
      this.projectileGraphics,
      this.arenaConfig,
      this.weaponConfig
    );

    this.enemyGraphics = this.add.graphics();
    this.enemyGraphics.setDepth(ENEMY_LAYER_DEPTH);
    this.enemyRenderer = new EnemyRenderer(
      this.enemyGraphics,
      this.arenaConfig,
      this.enemyConfig
    );

    this.fogOverlayGraphics = this.add.graphics();
    applyFogOverlayLayerDepth(this.fogOverlayGraphics, this.arenaConfig);

    this.spawnSquadOutsideFog(6);
    this.renderCombatLayers();

    const bounds = getArenaScreenBounds(this.arenaConfig);
    this.cameras.main.setBounds(
      bounds.minX - 120,
      bounds.minY - 120,
      bounds.width + 240,
      bounds.height + 240
    );
    const startScreen = worldToScreen(this.playerState.position, this.arenaConfig);
    this.cameras.main.centerOn(startScreen.x, startScreen.y);

    if (this.input.keyboard) {
      this.wasdKeys = this.input.keyboard.addKeys({
        w: Phaser.Input.Keyboard.KeyCodes.W,
        a: Phaser.Input.Keyboard.KeyCodes.A,
        s: Phaser.Input.Keyboard.KeyCodes.S,
        d: Phaser.Input.Keyboard.KeyCodes.D
      }) as WasdKeys;
    }

    this.statusText = this.add
      .text(16, 16, '', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#e2e8f0',
        backgroundColor: '#0f172a'
      })
      .setScrollFactor(0)
      .setDepth(HUD_LAYER_DEPTH);

    this.updateStatusHud();

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      this.pointerWorld = screenToWorld({ x: pointer.worldX, y: pointer.worldY }, this.arenaConfig);
      this.updateStatusHud();
    });

    const canvas = this.game.canvas;
    if (canvas) {
      this.handleContextMenu = (event: MouseEvent) => {
        event.preventDefault();
      };
      canvas.addEventListener('contextmenu', this.handleContextMenu);
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        if (this.handleContextMenu) {
          canvas.removeEventListener('contextmenu', this.handleContextMenu);
          this.handleContextMenu = undefined;
        }
      });
    }
  }

  private isPrimaryFireDown(): boolean {
    const pointer = this.input.activePointer;
    if (!pointer || !pointer.isDown) {
      return false;
    }
    return pointer.button === 0 || Boolean(pointer.leftButtonDown());
  }

  private stepWaveSpawning(dtSeconds: number): void {
    if (this.waveState.spawnCooldownRemainingSeconds > 0) {
      this.waveState.spawnCooldownRemainingSeconds = Math.max(
        0,
        this.waveState.spawnCooldownRemainingSeconds - dtSeconds
      );
      return;
    }

    const activeCount = this.waveState.enemyPool.getActiveCount();
    if (activeCount < MAX_ACTIVE_ENEMIES) {
      const batchSize = activeCount < 6 ? WAVE_SIZE + 2 : WAVE_SIZE;
      this.spawnSquadOutsideFog(batchSize);
      this.waveState.spawnCooldownRemainingSeconds = activeCount < 6 ? 2.2 : 3.5;
    }
  }

  public update(_time: number, deltaMs: number): void {
    const input: WasdInputState = {
      up: Boolean(this.wasdKeys?.w.isDown),
      down: Boolean(this.wasdKeys?.s.isDown),
      left: Boolean(this.wasdKeys?.a.isDown),
      right: Boolean(this.wasdKeys?.d.isDown)
    };

    const boundedDeltaMs = Math.min(this.movementConfig.maxDeltaSeconds * 1000, Math.max(0, deltaMs));
    const dtSeconds = boundedDeltaMs / 1000;

    const nextState = stepMovementState(
      this.playerState,
      input,
      dtSeconds,
      this.arenaConfig,
      this.movementConfig
    );

    const fireRequested = this.isPrimaryFireDown();
    stepPrimaryWeapon(
      this.weaponState,
      nextState.position,
      this.pointerWorld,
      fireRequested,
      dtSeconds,
      this.weaponConfig,
      this.movementConfig
    );
    stepProjectiles(
      this.weaponState.pool,
      dtSeconds,
      this.arenaConfig,
      this.movementConfig
    );

    this.stepWaveSpawning(dtSeconds);
    stepEnemies(
      this.waveState,
      nextState.position,
      dtSeconds,
      this.arenaConfig,
      this.enemyConfig,
      this.movementConfig
    );
    stepEnemyProjectiles(
      this.waveState.enemyProjectilePool,
      dtSeconds,
      this.arenaConfig,
      this.movementConfig
    );

    this.collisionState = resolveCombatGroundCollisions(
      nextState.groundHitbox,
      this.weaponState.pool,
      this.waveState,
      this.collisionState,
      dtSeconds,
      15,
      10,
      12,
      this.enemyConfig,
      this.movementConfig
    );

    this.playerState = nextState;
    this.renderCombatLayers();
    this.updateStatusHud();
  }

  private updateStatusHud(): void {
    if (!this.statusText) return;
    const { x, y } = this.playerState.position;
    const enemiesActive = this.waveState.enemyPool.getActiveCount();
    const eShots = this.waveState.enemyProjectilePool.getActiveCount();
    this.statusText.setText(
      `War of Five Rifts | ${this.arenaConfig.cols}x${this.arenaConfig.rows} | HP ${this.collisionState.playerHp} | Kills ${this.collisionState.enemiesDefeated} | Enemies ${enemiesActive} | E-Shots ${eShots} | Pos (${x.toFixed(1)}, ${y.toFixed(1)})`
    );
  }
}
