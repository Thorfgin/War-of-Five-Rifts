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
  CIRCLE_CLIP_MARGIN_FACTOR,
  computeIsoEllipseRadiiFromArena,
  createPrimaryWeaponState,
  PrimaryWeaponState,
  stepPrimaryWeapon,
  stepProjectiles
} from '../gameplay/primaryWeapon.js';
import {
  createEnemyWaveSystemState,
  EnemyWaveSystemState,
  resolveCombatGroundCollisions,
  spawnEnemy,
  stepEnemies,
  stepEnemyProjectiles
} from '../gameplay/enemySystem.js';
import {
  applyFogOverlayLayerDepth,
  DisplayObjectLike,
  filterEnemiesForFogRender,
  syncEntityWithFog,
  WorldEntityLike
} from '../gameplay/arenaSceneFogSync.js';
import { LAYER_DEPTH } from '../gameplay/fogVisibility.js';
import { clampWorldToArena, getArenaScreenBounds, screenToWorld, worldToScreen } from '../math/isometry.js';
import { GraphicsLike, IsoArenaRenderer } from '../render/IsoArenaRenderer.js';
import { PlayerMarkerRenderer } from '../render/PlayerMarkerRenderer.js';
import { ProjectileRenderer } from '../render/ProjectileRenderer.js';

interface WasdKeys {
  w: Phaser.Input.Keyboard.Key;
  a: Phaser.Input.Keyboard.Key;
  s: Phaser.Input.Keyboard.Key;
  d: Phaser.Input.Keyboard.Key;
}

export interface ArenaSceneHostLike {
  add?: {
    graphics?(config?: { x?: number; y?: number }): GraphicsLike & DisplayObjectLike;
  };
  cameras?: {
    main?: {
      centerOn?(x: number, y: number): void;
      setRoundPixels?(round: boolean): void;
    };
  };
}

const WAVE_SPAWN_INTERVAL_SECONDS = 3.5;
const WAVE_MAX_ACTIVE_ENEMIES = 24;
const WAVE_BATCH_SIZE = 3;

export class ArenaScene extends Phaser.Scene {
  private arenaConfig: ArenaConfig = createArenaConfig();
  private movementConfig: MovementConfig = createMovementConfig();
  private weaponConfig: WeaponConfig = createWeaponConfig();
  private enemyConfig: EnemyConfig = createEnemyConfig();
  private arenaRenderer?: IsoArenaRenderer;
  private playerRenderer?: PlayerMarkerRenderer;
  private projectileRenderer?: ProjectileRenderer;
  private enemyGraphics?: Phaser.GameObjects.Graphics;
  private playerState: MovementState = createInitialMovementState(
    { x: 32, y: 16 },
    this.arenaConfig,
    this.movementConfig
  );
  private weaponState: PrimaryWeaponState = createPrimaryWeaponState(this.weaponConfig);
  private waveState: EnemyWaveSystemState = createEnemyWaveSystemState(this.enemyConfig);
  private wasdKeys?: WasdKeys;
  private statusText?: Phaser.GameObjects.Text;
  private pointerWorld = { x: 32, y: 16 };
  private handleContextMenu?: (event: MouseEvent) => void;
  private playerHp = 100;
  private playerInvulnRemainingSeconds = 0;
  private enemiesDefeated = 0;
  private playerHitsTaken = 0;
  private spawnCounter = 0;

  // Fog / unit-test coupling state
  private hostScene?: ArenaSceneHostLike;
  private fogOverlayGraphics?: GraphicsLike & DisplayObjectLike;
  private readonly entityVisuals: Map<string, DisplayObjectLike> = new Map();
  private fogEnemies: WorldEntityLike[] = [];
  private fogProjectiles: WorldEntityLike[] = [];
  private fogPlayerEntity: WorldEntityLike = {
    id: 'player',
    position: { x: 64, y: 64 },
    active: true
  };

  constructor(
    sceneOrConfig?: ArenaSceneHostLike | ArenaConfig,
    arenaConfigArg?: ArenaConfig,
    initialFocusWorld?: { x: number; y: number }
  ) {
    super({ key: 'ArenaScene' });

    if (sceneOrConfig && 'add' in sceneOrConfig) {
      this.hostScene = sceneOrConfig;
      this.arenaConfig = arenaConfigArg ?? DEFAULT_ARENA_CONFIG;
      const startPos = initialFocusWorld ?? {
        x: this.arenaConfig.cols * 0.5,
        y: this.arenaConfig.rows * 0.5
      };
      this.fogPlayerEntity = { id: 'player', position: { ...startPos }, active: true };
      this.ensureHostLayers(this.hostScene);
    } else if (sceneOrConfig && 'cols' in sceneOrConfig) {
      this.arenaConfig = sceneOrConfig;
    }
  }

  private ensureHostLayers(host?: ArenaSceneHostLike): void {
    if (!host?.add?.graphics) {
      return;
    }
    if (!this.arenaRenderer) {
      const floorGraphics = host.add.graphics({ x: 0, y: 0 });
      if (typeof floorGraphics.setDepth === 'function') {
        floorGraphics.setDepth(LAYER_DEPTH.ARENA_FLOOR);
      }
      this.arenaRenderer = new IsoArenaRenderer(floorGraphics, this.arenaConfig);
    }
    if (!this.fogOverlayGraphics) {
      this.fogOverlayGraphics = host.add.graphics({ x: 0, y: 0 });
      applyFogOverlayLayerDepth(this.fogOverlayGraphics, this.arenaConfig);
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
    this.fogEnemies = enemies;
    this.fogProjectiles = projectiles;
    if (visualsById) {
      for (const [id, visual] of Object.entries(visualsById)) {
        this.entityVisuals.set(id, visual);
      }
    }
  }

  public updateFrame(
    playerPos: { x: number; y: number },
    cameraTarget?: DisplayObjectLike,
    scene?: ArenaSceneHostLike
  ): {
    playerDepth: number;
    enemyVisibilities: Array<{ id?: string; visible: boolean; alpha: number; depth: number }>;
    projectileVisibilities: Array<{ id?: string; visible: boolean; alpha: number; depth: number }>;
  } {
    const host = scene ?? this.hostScene;
    this.ensureHostLayers(host);

    this.fogPlayerEntity.position = { x: playerPos.x, y: playerPos.y };
    const focusWorld = this.fogPlayerEntity.position;

    if (!this.arenaRenderer) {
      return {
        playerDepth: LAYER_DEPTH.ENTITY_BASE,
        enemyVisibilities: [],
        projectileVisibilities: []
      };
    }

    this.arenaRenderer.renderArena(focusWorld);

    if (this.fogOverlayGraphics) {
      applyFogOverlayLayerDepth(this.fogOverlayGraphics, this.arenaConfig);
    }

    const focusScreen = worldToScreen(focusWorld, this.arenaConfig);
    host?.cameras?.main?.centerOn?.(focusScreen.x, focusScreen.y);

    const playerSync = syncEntityWithFog(
      this.fogPlayerEntity,
      cameraTarget,
      this.arenaRenderer,
      focusWorld,
      true
    );

    const enemyVisibilities = this.fogEnemies.map((enemy, idx) => {
      const key = enemy.id ?? `enemy_${idx}`;
      const visual = this.entityVisuals.get(key);
      const synced = syncEntityWithFog(enemy, visual, this.arenaRenderer!, focusWorld, false);
      return {
        id: enemy.id,
        visible: synced.visible,
        alpha: synced.alpha,
        depth: synced.depth
      };
    });

    const projectileVisibilities = this.fogProjectiles.map((proj, idx) => {
      const key = proj.id ?? `proj_${idx}`;
      const visual = this.entityVisuals.get(key);
      const synced = syncEntityWithFog(proj, visual, this.arenaRenderer!, focusWorld, false);
      return {
        id: proj.id,
        visible: synced.visible,
        alpha: synced.alpha,
        depth: synced.depth
      };
    });

    return {
      playerDepth: playerSync.depth,
      enemyVisibilities,
      projectileVisibilities
    };
  }

  private seedInitialEnemies(center: { x: number; y: number }): void {
    const offsets: Array<{ dx: number; dy: number; archetype: 'runner' | 'skirmisher' }> = [
      { dx: 7, dy: 2, archetype: 'runner' },
      { dx: 8, dy: -3, archetype: 'skirmisher' },
      { dx: -7, dy: 4, archetype: 'runner' },
      { dx: -8, dy: -4, archetype: 'skirmisher' },
      { dx: 2, dy: 8, archetype: 'runner' }
    ];
    for (const o of offsets) {
      spawnEnemy(
        this.waveState,
        o.archetype,
        { x: center.x + o.dx, y: center.y + o.dy },
        this.arenaConfig,
        this.enemyConfig
      );
    }
    this.waveState.spawnCooldownRemainingSeconds = WAVE_SPAWN_INTERVAL_SECONDS;
  }

  private stepWaveSpawner(playerWorld: { x: number; y: number }, dtSeconds: number): void {
    this.waveState.spawnCooldownRemainingSeconds = Math.max(
      0,
      this.waveState.spawnCooldownRemainingSeconds - dtSeconds
    );
    if (this.waveState.spawnCooldownRemainingSeconds > 0) {
      return;
    }

    const activeEnemies = this.waveState.enemyPool.getActiveCount();
    if (activeEnemies >= WAVE_MAX_ACTIVE_ENEMIES) {
      this.waveState.spawnCooldownRemainingSeconds = WAVE_SPAWN_INTERVAL_SECONDS;
      return;
    }

    const spawnRadius = Math.max(8, this.weaponConfig.baseRangeTiles * 0.85);
    const toSpawn = Math.min(WAVE_BATCH_SIZE, WAVE_MAX_ACTIVE_ENEMIES - activeEnemies);

    for (let i = 0; i < toSpawn; i++) {
      this.spawnCounter += 1;
      const angle = (this.spawnCounter * 2.39996323) % (Math.PI * 2);
      const candidate = clampWorldToArena(
        {
          x: playerWorld.x + Math.cos(angle) * spawnRadius,
          y: playerWorld.y + Math.sin(angle) * spawnRadius
        },
        this.arenaConfig
      );
      const archetype = this.spawnCounter % 3 === 0 ? 'skirmisher' : 'runner';
      spawnEnemy(this.waveState, archetype, candidate, this.arenaConfig, this.enemyConfig);
    }

    this.waveState.spawnCooldownRemainingSeconds = WAVE_SPAWN_INTERVAL_SECONDS;
  }

  private renderEnemies(): void {
    if (!this.enemyGraphics) return;
    this.enemyGraphics.clear();
    const enemies = this.waveState.enemyPool.getAllItems();
    const visibleEnemies = filterEnemiesForFogRender(
      enemies,
      this.arenaRenderer,
      this.playerState.position
    );

    for (let i = 0; i < visibleEnemies.length; i++) {
      const { enemy: e, alpha } = visibleEnemies[i];
      const screen = worldToScreen(e.worldPos, this.arenaConfig);
      const isSkirmisher = e.archetype === 'skirmisher';
      const fill = isSkirmisher ? 0x9333ea : 0x7e22ce;
      const core = isSkirmisher ? 0xd8b4fe : 0xc084fc;
      this.enemyGraphics.fillStyle(fill, 0.9 * alpha);
      this.enemyGraphics.fillEllipse(screen.x, screen.y + 4, 14, 7);
      this.enemyGraphics.fillStyle(core, alpha);
      this.enemyGraphics.fillPoints(
        [
          { x: screen.x, y: screen.y - 12 },
          { x: screen.x + 6, y: screen.y - 4 },
          { x: screen.x, y: screen.y + 3 },
          { x: screen.x - 6, y: screen.y - 4 }
        ],
        true
      );
    }
  }

  public create(): void {
    const arenaGraphics = this.add.graphics();
    arenaGraphics.setDepth(LAYER_DEPTH.ARENA_FLOOR);
    this.arenaRenderer = new IsoArenaRenderer(arenaGraphics, this.arenaConfig);

    const fogGraphics = this.add.graphics();
    applyFogOverlayLayerDepth(fogGraphics, this.arenaConfig);
    this.fogOverlayGraphics = fogGraphics;

    this.enemyGraphics = this.add.graphics();
    this.enemyGraphics.setDepth(LAYER_DEPTH.ENTITY_BASE + 1);

    const playerGraphics = this.add.graphics();
    this.playerRenderer = new PlayerMarkerRenderer(
      playerGraphics,
      this.arenaConfig,
      this.movementConfig
    );

    const projectileGraphics = this.add.graphics();
    this.projectileRenderer = new ProjectileRenderer(
      projectileGraphics,
      this.arenaConfig,
      this.weaponConfig
    );

    const startPos = {
      x: this.arenaConfig.cols * 0.5,
      y: this.arenaConfig.rows * 0.5
    };
    this.playerState = createInitialMovementState(
      startPos,
      this.arenaConfig,
      this.movementConfig
    );
    this.seedInitialEnemies(startPos);
    this.arenaRenderer.renderArena(this.playerState.position);
    this.pointerWorld = { ...this.playerState.position };
    this.playerRenderer.render(this.playerState);
    this.renderEnemies();
    this.projectileRenderer.render(this.weaponState.pool.getAllItems());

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
      .setDepth(50);

    this.updateStatusHud();

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      this.syncPointerWorld(pointer);
      if (this.movementConfig.showDebugCoords) {
        this.updateStatusHud();
      }
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.syncPointerWorld(pointer);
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

  private syncPointerWorld(pointer: Phaser.Input.Pointer): void {
    const cam = this.cameras.main;
    const screenX = typeof pointer.x === 'number' ? pointer.x : pointer.worldX;
    const screenY = typeof pointer.y === 'number' ? pointer.y : pointer.worldY;

    let worldX = pointer.worldX;
    let worldY = pointer.worldY;
    if (cam && typeof cam.getWorldPoint === 'function') {
      const wp = cam.getWorldPoint(screenX, screenY) as { x?: number; y?: number };
      if (typeof wp?.x === 'number' && typeof wp?.y === 'number') {
        worldX = wp.x;
        worldY = wp.y;
      }
    } else if (cam) {
      worldX = screenX + cam.scrollX;
      worldY = screenY + cam.scrollY;
    }

    this.pointerWorld = screenToWorld(
      { x: worldX, y: worldY },
      this.arenaConfig
    );
  }

  private isPrimaryFireDown(): boolean {
    const pointer = this.input.activePointer;
    if (!pointer || !pointer.isDown) {
      return false;
    }
    return pointer.button === 0 || Boolean(pointer.leftButtonDown());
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

    this.playerState = nextState;
    this.arenaRenderer?.renderArena(this.playerState.position);
    const playerScreen = worldToScreen(this.playerState.position, this.arenaConfig);
    this.cameras.main.centerOn(playerScreen.x, playerScreen.y);

    const activePointer = this.input.activePointer;
    if (activePointer) {
      this.syncPointerWorld(activePointer);
    }

    const fireRequested = this.isPrimaryFireDown();
    const sightRadiusTiles = this.weaponConfig.baseRangeTiles;

    stepPrimaryWeapon(
      this.weaponState,
      this.playerState.position,
      this.pointerWorld,
      fireRequested,
      dtSeconds,
      this.weaponConfig,
      this.movementConfig,
      sightRadiusTiles
    );

    const ellipse = computeIsoEllipseRadiiFromArena(sightRadiusTiles, this.arenaConfig);
    stepProjectiles(
      this.weaponState.pool,
      dtSeconds,
      this.arenaConfig,
      this.movementConfig,
      {
        rangeMode: this.weaponConfig.rangeMode,
        playerWorld: this.playerState.position,
        circleRadiusTiles: sightRadiusTiles,
        isoEllipseRadiusTiles: ellipse,
        clipMarginFactor: CIRCLE_CLIP_MARGIN_FACTOR
      }
    );

    this.stepWaveSpawner(this.playerState.position, dtSeconds);
    stepEnemies(
      this.waveState,
      this.playerState.position,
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

    const collisionResult = resolveCombatGroundCollisions(
      this.playerState.groundHitbox,
      this.weaponState.pool,
      this.waveState,
      {
        playerHp: this.playerHp,
        playerInvulnRemainingSeconds: this.playerInvulnRemainingSeconds,
        enemiesDefeated: this.enemiesDefeated,
        playerHitsTaken: this.playerHitsTaken
      },
      dtSeconds
    );
    this.playerHp = collisionResult.playerHp;
    this.playerInvulnRemainingSeconds = collisionResult.playerInvulnRemainingSeconds;
    this.enemiesDefeated = collisionResult.enemiesDefeated;
    this.playerHitsTaken = collisionResult.playerHitsTaken;

    const moved =
      nextState.position.x !== this.playerState.position.x ||
      nextState.position.y !== this.playerState.position.y;

    this.playerRenderer?.render(this.playerState);
    this.renderEnemies();
    this.projectileRenderer?.render(this.weaponState.pool.getAllItems());

    if (moved || this.movementConfig.showDebugCoords) {
      this.updateStatusHud();
    }
  }

  private updateStatusHud(): void {
    if (!this.statusText) return;
    if (!this.movementConfig.showDebugCoords) {
      this.statusText.setText(
        `War of Five Rifts | ${this.arenaConfig.cols}x${this.arenaConfig.rows} Arena`
      );
      return;
    }
    const { x, y } = this.playerState.position;
    const activeShots = this.weaponState.pool.getActiveCount();
    const activeEnemies = this.waveState.enemyPool.getActiveCount();
    this.statusText.setText(
      `War of Five Rifts | T-04 Aim+Fire (${this.arenaConfig.cols}x${this.arenaConfig.rows}) | Pos (${x.toFixed(2)}, ${y.toFixed(2)}) | Aim (${this.pointerWorld.x.toFixed(1)}, ${this.pointerWorld.y.toFixed(1)}) | Shots ${activeShots} | Enemies ${activeEnemies}`
    );
  }
}
