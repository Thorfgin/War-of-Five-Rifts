import Phaser from 'phaser';
import { ArenaConfig, createArenaConfig } from '../config/arenaConfig.js';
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
import { getArenaScreenBounds, screenToWorld, worldToScreen } from '../math/isometry.js';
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

export function computeRingSpawnPosition(
  focusWorld: { x: number; y: number },
  angleRadians: number,
  config: ArenaConfig,
  progressRatio = 0.5
): { x: number; y: number } {
  const minR = Math.max(4, config.sightRadiusTiles);
  const clampedRatio = Math.max(0, Math.min(1, progressRatio));
  const radius = minR + clampedRatio * Math.max(1, config.spawnBufferTiles);
  const rawX = focusWorld.x + Math.cos(angleRadians) * radius;
  const rawY = focusWorld.y + Math.sin(angleRadians) * radius;
  return {
    x: Math.min(config.cols - 2, Math.max(2, rawX)),
    y: Math.min(config.rows - 2, Math.max(2, rawY))
  };
}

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
  private smoothFocusWorld = { x: 64, y: 64 };
  private handleContextMenu?: (event: MouseEvent) => void;
  private spawnToggle = false;
  private spawnAngleIndex = 0;

  constructor() {
    super({ key: 'ArenaScene' });
  }

  public create(): void {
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
    this.smoothFocusWorld = { ...this.playerState.position };

    const arenaGraphics = this.add.graphics();
    this.arenaRenderer = new IsoArenaRenderer(arenaGraphics, this.arenaConfig);
    this.arenaRenderer.markSightAreaExplored(this.smoothFocusWorld, this.arenaConfig.sightRadiusTiles);
    this.arenaRenderer.renderArena(this.smoothFocusWorld);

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

    const enemyGraphics = this.add.graphics();
    this.enemyRenderer = new EnemyRenderer(
      enemyGraphics,
      this.arenaConfig,
      this.enemyConfig
    );

    // Seed initial runner & skirmisher pair on the sight-ring boundary (R to R + spawnBufferTiles)
    const p0 = computeRingSpawnPosition(this.smoothFocusWorld, -0.6, this.arenaConfig, 0.35);
    const p1 = computeRingSpawnPosition(this.smoothFocusWorld, 2.5, this.arenaConfig, 0.55);
    spawnEnemy(this.waveState, 'runner', p0, this.arenaConfig, this.enemyConfig);
    spawnEnemy(this.waveState, 'skirmisher', p1, this.arenaConfig, this.enemyConfig);

    this.playerRenderer.render(this.playerState);
    this.projectileRenderer.render(this.weaponState.pool.getAllItems());
    this.enemyRenderer.render(
      this.waveState.enemyPool.getAllItems(),
      this.waveState.enemyProjectilePool.getAllItems()
    );

    const bounds = getArenaScreenBounds(this.arenaConfig);
    this.cameras.main.setBounds(
      bounds.minX - 120,
      bounds.minY - 120,
      bounds.width + 240,
      bounds.height + 240
    );
    this.cameras.main.roundPixels = true;
    const focusScreen = worldToScreen(this.smoothFocusWorld, this.arenaConfig);
    this.cameras.main.centerOn(Math.round(focusScreen.x), Math.round(focusScreen.y));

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
      .setDepth(10);

    this.updateStatusHud();

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      this.pointerWorld = screenToWorld({ x: pointer.worldX, y: pointer.worldY }, this.arenaConfig);
      if (this.movementConfig.showDebugCoords) {
        this.updateStatusHud();
      }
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
      const angle = (this.spawnAngleIndex * 1.15) % (Math.PI * 2);
      const ratio = ((this.spawnAngleIndex % 5) + 0.5) / 5;
      this.spawnAngleIndex += 1;
      const spawnPos = computeRingSpawnPosition(
        this.playerState.position,
        angle,
        this.arenaConfig,
        ratio
      );
      spawnEnemy(this.waveState, arch, spawnPos, this.arenaConfig, this.enemyConfig);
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

    // 1. Step simulation first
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

    // 2. Smoothly interpolate view focus & camera after simulation
    const alpha = Math.min(1, this.arenaConfig.cameraLerp * Math.max(0.5, dtSeconds * 60));
    this.smoothFocusWorld.x += (this.playerState.position.x - this.smoothFocusWorld.x) * alpha;
    this.smoothFocusWorld.y += (this.playerState.position.y - this.smoothFocusWorld.y) * alpha;

    const focusScreen = worldToScreen(this.smoothFocusWorld, this.arenaConfig);
    this.cameras.main.centerOn(Math.round(focusScreen.x), Math.round(focusScreen.y));

    // 3. Render synchronized frame (arena + fog states + entities)
    this.arenaRenderer?.renderArena(this.smoothFocusWorld);
    this.playerRenderer?.render(this.playerState);
    this.projectileRenderer?.render(this.weaponState.pool.getAllItems());
    this.enemyRenderer?.render(
      this.waveState.enemyPool.getAllItems(),
      this.waveState.enemyProjectilePool.getAllItems()
    );

    if (this.movementConfig.showDebugCoords) {
      this.updateStatusHud();
    }
  }

  private updateStatusHud(): void {
    if (!this.statusText) return;
    if (!this.movementConfig.showDebugCoords) {
      this.statusText.setText(
        `War of Five Rifts | ${this.arenaConfig.cols}x${this.arenaConfig.rows} Arena (View ${this.arenaConfig.maxViewCols}x${this.arenaConfig.maxViewRows}, R=${this.arenaConfig.sightRadiusTiles})`
      );
      return;
    }
    const { x, y } = this.playerState.position;
    const enemiesActive = this.waveState.enemyPool.getActiveCount();
    const eShots = this.waveState.enemyProjectilePool.getActiveCount();
    this.statusText.setText(
      `War of Five Rifts | T-02C/C2 (${this.arenaConfig.cols}x${this.arenaConfig.rows}, R=${this.arenaConfig.sightRadiusTiles}+${this.arenaConfig.spawnBufferTiles}) | HP ${this.collisionState.playerHp} | Kills ${this.collisionState.enemiesDefeated} | Enemies ${enemiesActive} | E-Shots ${eShots} | Pos (${x.toFixed(1)}, ${y.toFixed(1)})`
    );
  }
}
