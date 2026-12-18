import Phaser from 'phaser';
import { ArenaConfig, createArenaConfig } from '../config/arenaConfig.js';
import { EnemyConfig, createEnemyConfig } from '../config/enemyConfig.js';
import { MovementConfig, createMovementConfig } from '../config/movementConfig.js';
import { WeaponConfig, createWeaponConfig } from '../config/weaponConfig.js';
import {
  MovementState,
  WasdInputState,
  createInitialMovementState,
  stepMovementState
} from '../gameplay/isometricMovement.js';
import {
  CIRCLE_CLIP_MARGIN_FACTOR,
  PrimaryWeaponState,
  computeIsoEllipseRadiiFromArena,
  createPrimaryWeaponState,
  stepPrimaryWeapon,
  stepProjectiles
} from '../gameplay/primaryWeapon.js';
import {
  EnemyWaveSystemState,
  createEnemyWaveSystemState,
  resolveCombatGroundCollisions,
  spawnEnemy,
  stepEnemies,
  stepEnemyProjectiles
} from '../gameplay/enemySystem.js';
import { CombatCollisionState, createCombatCollisionState } from '../gameplay/groundCollision.js';
import { computeStableAimTargetWorld, resolvePointerWorldFromCamera } from '../gameplay/aimMath.js';
import { filterEntitiesForFogVisibility } from '../gameplay/fogVisibility.js';
import { getArenaScreenBounds, worldToScreen } from '../math/isometry.js';
import { IsoArenaRenderer } from '../render/IsoArenaRenderer.js';
import { PlayerMarkerRenderer } from '../render/PlayerMarkerRenderer.js';
import { ProjectileRenderer } from '../render/ProjectileRenderer.js';
import { EnemyRenderer } from '../render/EnemyRenderer.js';

interface WasdKeys {
  w: Phaser.Input.Keyboard.Key;
  a: Phaser.Input.Keyboard.Key;
  s: Phaser.Input.Keyboard.Key;
  d: Phaser.Input.Keyboard.Key;
}

export const WAVE_SPAWN_INTERVAL_SECONDS = 2.5;
export const WAVE_MAX_ACTIVE_ENEMIES = 8;

export class ArenaScene extends Phaser.Scene {
  private arenaConfig: ArenaConfig = createArenaConfig();
  private movementConfig: MovementConfig = createMovementConfig();
  private weaponConfig: WeaponConfig = createWeaponConfig();
  private enemyConfig: EnemyConfig = createEnemyConfig();
  private arenaRenderer?: IsoArenaRenderer;
  private playerRenderer?: PlayerMarkerRenderer;
  private projectileRenderer?: ProjectileRenderer;
  private enemyRenderer?: EnemyRenderer;
  private playerState: MovementState = createInitialMovementState(
    { x: 32, y: 16 },
    this.arenaConfig,
    this.movementConfig
  );
  private weaponState: PrimaryWeaponState = createPrimaryWeaponState(this.weaponConfig);
  private waveState: EnemyWaveSystemState = createEnemyWaveSystemState(this.enemyConfig);
  private collisionState: CombatCollisionState = createCombatCollisionState(100);
  private wasdKeys?: WasdKeys;
  private statusText?: Phaser.GameObjects.Text;
  private pointerScreen = { x: 0, y: 0 };
  private pointerWorld = { x: 32, y: 16 };
  private handleContextMenu?: (event: MouseEvent) => void;
  private spawnToggle = false;

  constructor() {
    super({ key: 'ArenaScene' });
  }

  public create(): void {
    const arenaGraphics = this.add.graphics();
    arenaGraphics.setDepth(0);
    this.arenaRenderer = new IsoArenaRenderer(arenaGraphics, this.arenaConfig);

    const playerGraphics = this.add.graphics();
    playerGraphics.setDepth(20);
    this.playerRenderer = new PlayerMarkerRenderer(
      playerGraphics,
      this.arenaConfig,
      this.movementConfig
    );

    const projectileGraphics = this.add.graphics();
    projectileGraphics.setDepth(15);
    this.projectileRenderer = new ProjectileRenderer(
      projectileGraphics,
      this.arenaConfig,
      this.weaponConfig
    );

    const enemyGraphics = this.add.graphics();
    enemyGraphics.setDepth(12);
    this.enemyRenderer = new EnemyRenderer(
      enemyGraphics,
      this.arenaConfig,
      this.enemyConfig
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
    this.pointerWorld = { ...this.playerState.position };
    const startScreen = worldToScreen(startPos, this.arenaConfig);
    this.pointerScreen = { x: startScreen.x, y: startScreen.y };

    spawnEnemy(this.waveState, 'runner', { x: 42, y: 10 }, this.arenaConfig, this.enemyConfig);
    spawnEnemy(this.waveState, 'skirmisher', { x: 20, y: 22 }, this.arenaConfig, this.enemyConfig);

    const bounds = getArenaScreenBounds(this.arenaConfig);
    this.cameras.main.setBounds(
      bounds.minX - 120,
      bounds.minY - 120,
      bounds.width + 240,
      bounds.height + 240
    );
    this.cameras.main.centerOn(startScreen.x, startScreen.y);

    this.renderFrame(this.playerState);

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

    const syncPointer = (pointer: Phaser.Input.Pointer) => {
      this.pointerScreen = { x: pointer.x, y: pointer.y };
      this.syncPointerWorld();
      if (this.movementConfig.showDebugCoords) {
        this.updateStatusHud();
      }
    };

    this.input.on('pointermove', syncPointer);
    this.input.on('pointerdown', syncPointer);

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

  private renderFrame(state: MovementState): void {
    const focusWorld = state.position;
    this.arenaRenderer?.renderArena(focusWorld);
    this.playerRenderer?.render(state);

    const sightRadius = this.arenaConfig.sightRadiusTiles ?? this.weaponConfig.baseRangeTiles;
    const circularFog = this.arenaConfig.circularFogOfWar !== false;

    const visibleEnemies = filterEntitiesForFogVisibility(
      this.waveState.enemyPool.getAllItems(),
      focusWorld,
      sightRadius,
      circularFog
    );
    const visibleEnemyShots = filterEntitiesForFogVisibility(
      this.waveState.enemyProjectilePool.getAllItems(),
      focusWorld,
      sightRadius,
      circularFog
    );

    this.enemyRenderer?.render(visibleEnemies, visibleEnemyShots, {
      focusWorld,
      sightRadiusTiles: sightRadius,
      circular: circularFog
    });
    this.projectileRenderer?.render(this.weaponState.pool.getAllItems());
  }

  private syncPointerWorld(): void {
    const cam = this.cameras.main;
    this.pointerWorld = resolvePointerWorldFromCamera(
      this.pointerScreen,
      cam,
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

  private stepWaveSpawning(dtSeconds: number): void {
    if (this.waveState.spawnCooldownRemainingSeconds > 0) {
      this.waveState.spawnCooldownRemainingSeconds = Math.max(
        0,
        this.waveState.spawnCooldownRemainingSeconds - dtSeconds
      );
      return;
    }

    if (this.waveState.enemyPool.getActiveCount() < WAVE_MAX_ACTIVE_ENEMIES) {
      this.spawnToggle = !this.spawnToggle;
      const arch = this.spawnToggle ? 'runner' : 'skirmisher';
      const sx = this.spawnToggle ? 56 : 8;
      const sy = this.spawnToggle ? 8 : 24;
      spawnEnemy(this.waveState, arch, { x: sx, y: sy }, this.arenaConfig, this.enemyConfig);
      this.waveState.spawnCooldownRemainingSeconds = WAVE_SPAWN_INTERVAL_SECONDS;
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

    const screenPos = worldToScreen(nextState.position, this.arenaConfig);
    this.cameras.main.centerOn(screenPos.x, screenPos.y);

    // Sync pointer world AFTER camera centerOn so diagonal WASD movement
    // updates the cursor's arena world coordinates without stale scroll lag.
    this.syncPointerWorld();

    const aimTarget = computeStableAimTargetWorld(
      nextState.position,
      this.pointerWorld,
      this.weaponState.aimDirection
    );

    const fireRequested = this.isPrimaryFireDown();
    const sightRadiusTiles = this.arenaConfig.sightRadiusTiles ?? this.weaponConfig.baseRangeTiles;

    stepPrimaryWeapon(
      this.weaponState,
      nextState.position,
      aimTarget,
      fireRequested,
      dtSeconds,
      this.weaponConfig,
      this.movementConfig,
      sightRadiusTiles
    );

    // Pass unscaled baseEllipse; stepProjectiles applies clipMarginFactor ONCE.
    const baseEllipse = computeIsoEllipseRadiiFromArena(sightRadiusTiles, this.arenaConfig);
    stepProjectiles(
      this.weaponState.pool,
      dtSeconds,
      this.arenaConfig,
      this.movementConfig,
      {
        rangeMode: this.weaponConfig.rangeMode,
        playerWorld: nextState.position,
        circleRadiusTiles: sightRadiusTiles,
        isoEllipseRadiusTiles: baseEllipse,
        clipMarginFactor: CIRCLE_CLIP_MARGIN_FACTOR
      }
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
    this.renderFrame(this.playerState);

    if (this.movementConfig.showDebugCoords) {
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
    const enemiesActive = this.waveState.enemyPool.getActiveCount();
    const eShots = this.waveState.enemyProjectilePool.getActiveCount();
    this.statusText.setText(
      `War of Five Rifts | v2.9 (${this.arenaConfig.cols}x${this.arenaConfig.rows}) | HP ${this.collisionState.playerHp} | Kills ${this.collisionState.enemiesDefeated} | Enemies ${enemiesActive} | E-Shots ${eShots} | Pos (${x.toFixed(1)}, ${y.toFixed(1)})`
    );
  }
}
