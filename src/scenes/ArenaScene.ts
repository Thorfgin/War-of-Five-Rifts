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
import {
  EnemyRenderItem,
  EnemyRenderer,
  resolveEnemyArchetype,
  resolveEnemyWorldPos,
  resolveProjectileWorldPos
} from '../render/EnemyRenderer.js';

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
  private spawnToggle = false;
  private readonly entityVisuals: Map<string, DisplayObjectLike> = new Map();
  private readonly enemyArcs: Phaser.GameObjects.Arc[] = [];
  private readonly enemyProjArcs: Phaser.GameObjects.Arc[] = [];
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

  private ensureSceneLayers(
    host: SceneGraphicsHost | undefined,
    focusWorld: { x: number; y: number }
  ): void {
    const graphicsFactory = host?.add?.graphics ?? (this.add as unknown as SceneGraphicsHost['add'])?.graphics;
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

  private syncEnemyArcSprites(
    enemies: ReadonlyArray<EnemyRenderItem>,
    projectiles: ReadonlyArray<{ active?: boolean; position?: { x: number; y: number }; worldPos?: { x: number; y: number }; x?: number; y?: number }>
  ): void {
    if (!this.add || typeof this.add.circle !== 'function') {
      return;
    }

    const activeEnemies = enemies.filter((e) => e && e.active !== false);
    while (this.enemyArcs.length < activeEnemies.length) {
      const arc = this.add.circle(0, 0, 12, 0xff1e7a, 1);
      arc.setStrokeStyle(2.5, 0xffffff, 1);
      arc.setDepth(60);
      this.enemyArcs.push(arc);
    }

    for (let i = 0; i < this.enemyArcs.length; i++) {
      const arc = this.enemyArcs[i];
      const enemy = activeEnemies[i];
      if (!enemy) {
        arc.setVisible(false);
        continue;
      }
      const worldPos = resolveEnemyWorldPos(enemy);
      const screenPos = worldToScreen(worldPos, this.arenaConfig);
      const isRunner = resolveEnemyArchetype(enemy) === 'runner';
      const isFlashing = (enemy.flashTimer ?? 0) > 0;
      const color = isFlashing ? 0xffffff : isRunner ? 0xff1e7a : 0xff7700;
      arc.setPosition(screenPos.x, screenPos.y - 8);
      arc.setFillStyle(color, 1);
      arc.setStrokeStyle(2.5, 0xffffff, 1);
      arc.setDepth(60);
      arc.setVisible(true);
    }

    const activeShots = projectiles.filter((p) => p && p.active !== false);
    while (this.enemyProjArcs.length < activeShots.length) {
      const pArc = this.add.circle(0, 0, 5, 0xfacc15, 1);
      pArc.setStrokeStyle(1.5, 0xff1e7a, 1);
      pArc.setDepth(61);
      this.enemyProjArcs.push(pArc);
    }

    for (let i = 0; i < this.enemyProjArcs.length; i++) {
      const pArc = this.enemyProjArcs[i];
      const shot = activeShots[i];
      if (!shot) {
        pArc.setVisible(false);
        continue;
      }
      const worldPos = resolveProjectileWorldPos(shot);
      const screenPos = worldToScreen(worldPos, this.arenaConfig);
      pArc.setPosition(screenPos.x, screenPos.y - 4);
      pArc.setDepth(61);
      pArc.setVisible(true);
    }
  }

  private renderCombatLayers(): void {
    const focusWorld = this.playerState.position;
    this.arenaRenderer?.renderArena(focusWorld);
    if (this.fogOverlayGraphics) {
      applyFogOverlayLayerDepth(this.fogOverlayGraphics, this.arenaConfig);
    }

    const focusScreen = worldToScreen(focusWorld, this.arenaConfig);
    this.cameras.main.centerOn(focusScreen.x, focusScreen.y);

    if (this.playerGraphics) {
      this.playerGraphics.setDepth(50);
    }
    if (this.projectileGraphics) {
      this.projectileGraphics.setDepth(51);
    }
    if (this.enemyGraphics) {
      this.enemyGraphics.setDepth(52);
    }

    const allEnemies = this.waveState.enemyPool.getAllItems() as ReadonlyArray<EnemyRenderItem>;
    const allEnemyShots = this.waveState.enemyProjectilePool.getAllItems();

    this.playerRenderer?.render(this.playerState);
    this.projectileRenderer?.render(this.weaponState.pool.getAllItems());
    this.enemyRenderer?.render(allEnemies, allEnemyShots);
    this.syncEnemyArcSprites(allEnemies, allEnemyShots);
  }

  public create(): void {
    const arenaGraphics = this.add.graphics();
    arenaGraphics.setDepth(LAYER_DEPTH.ARENA_FLOOR);
    this.arenaRenderer = new IsoArenaRenderer(arenaGraphics, this.arenaConfig);

    this.fogOverlayGraphics = this.add.graphics();
    applyFogOverlayLayerDepth(this.fogOverlayGraphics, this.arenaConfig);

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
    this.playerGraphics.setDepth(50);
    this.playerRenderer = new PlayerMarkerRenderer(
      this.playerGraphics,
      this.arenaConfig,
      this.movementConfig
    );

    this.projectileGraphics = this.add.graphics();
    this.projectileGraphics.setDepth(51);
    this.projectileRenderer = new ProjectileRenderer(
      this.projectileGraphics,
      this.arenaConfig,
      this.weaponConfig
    );

    this.enemyGraphics = this.add.graphics();
    this.enemyGraphics.setDepth(52);
    this.enemyRenderer = new EnemyRenderer(
      this.enemyGraphics,
      this.arenaConfig,
      this.enemyConfig
    );

    spawnEnemy(
      this.waveState,
      'runner',
      { x: startPos.x + 3.5, y: startPos.y - 2.5 },
      this.arenaConfig,
      this.enemyConfig
    );
    spawnEnemy(
      this.waveState,
      'skirmisher',
      { x: startPos.x - 3.5, y: startPos.y + 2.5 },
      this.arenaConfig,
      this.enemyConfig
    );
    spawnEnemy(
      this.waveState,
      'runner',
      { x: startPos.x + 4, y: startPos.y + 3 },
      this.arenaConfig,
      this.enemyConfig
    );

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
      .setDepth(100);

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

    if (this.waveState.enemyPool.getActiveCount() < 8) {
      this.spawnToggle = !this.spawnToggle;
      const arch = this.spawnToggle ? 'runner' : 'skirmisher';
      const sx = this.playerState.position.x + (this.spawnToggle ? 4.5 : -4.5);
      const sy = this.playerState.position.y + (this.spawnToggle ? -3.5 : 3.5);
      spawnEnemy(this.waveState, arch, { x: sx, y: sy }, this.arenaConfig, this.enemyConfig);
      this.waveState.spawnCooldownRemainingSeconds = 2.5;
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
