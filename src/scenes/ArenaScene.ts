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
  stepEnemies,
  stepEnemyProjectiles
} from '../gameplay/enemySystem.js';
import {
  CombatCollisionState,
  applyPlayerKnockback,
  createCombatCollisionState,
  enforceGameOverLock,
  resetRunState
} from '../gameplay/groundCollision.js';
import { computeStableAimTargetWorld, resolvePointerWorldFromCamera } from '../gameplay/aimMath.js';
import { filterEntitiesForFogVisibility } from '../gameplay/fogVisibility.js';
import {
  DEFAULT_PROGRESSION_MODIFIERS,
  createSpawnDirectorState,
  seedInitialEncounter,
  stepSpawnDirector
} from '../gameplay/spawnDirector.js';
import { getArenaScreenBounds, worldToScreen } from '../math/isometry.js';
import { IsoArenaRenderer } from '../render/IsoArenaRenderer.js';
import { PlayerMarkerRenderer } from '../render/PlayerMarkerRenderer.js';
import { ProjectileRenderer } from '../render/ProjectileRenderer.js';
import { EnemyRenderer } from '../render/EnemyRenderer.js';
import { HitFeedbackRenderer } from '../render/HitFeedbackRenderer.js';
import { OffscreenIndicatorRenderer } from '../render/OffscreenIndicatorRenderer.js';
import { TelegraphRenderer } from '../render/TelegraphRenderer.js';
import { PlayerHudRenderer } from '../render/PlayerHudRenderer.js';
import { buildHudModel } from '../ui/hudModel.js';
import {
  createRiftShardSystemState,
  DEFAULT_RIFT_SHARD_CONFIG,
  resetRiftShardSystemState,
  spawnRiftShard,
  updateRiftShards
} from '../gameplay/riftShardSystem.js';
import { RiftShardRenderer } from '../render/RiftShardRenderer.js';
import {
  applyUpgradeChoice,
  createLevelUpState,
  resetLevelUpState,
  formatUpgradeHistorySummary,
  getDamageBonusPercent,
  getMoveSpeedBonusPercent,
  syncLevelUpTrigger
} from '../gameplay/levelUpUpgrade.js';
import { LevelUpUpgradeRenderer } from '../render/LevelUpUpgradeRenderer.js';
import { computeAttackTelegraphs } from '../gameplay/attackTelegraph.js';
import { SfxController } from '../audio/sfxController.js';
import { resolveProjectilePalette } from '../config/projectileVisualConfig.js';
import { createHitFeedbackSystemState, HitFeedbackSystemState, resetHitFeedbackState, spawnHitFeedback, stepHitFeedback } from '../gameplay/hitFeedbackSystem.js';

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
  private hitFeedbackRenderer?: HitFeedbackRenderer;
  private offscreenIndicatorRenderer?: OffscreenIndicatorRenderer;
  private telegraphRenderer?: TelegraphRenderer;
  private playerHudRenderer?: PlayerHudRenderer;
  private riftShardRenderer?: RiftShardRenderer;
  private levelUpRenderer?: LevelUpUpgradeRenderer;
  private readonly levelUpState = createLevelUpState();
  private readonly shardState = createRiftShardSystemState();
  private runElapsedSeconds = 0;
  private killCount = 0;
  private readonly playerMaxHp = 100;
  private upgradeToastUntilSec = 0;
  private latestUpgradeToastText = '';
  private readonly sfxController = new SfxController();
  private hitFeedbackState: HitFeedbackSystemState = createHitFeedbackSystemState();
  private playerState: MovementState = createInitialMovementState(
    { x: 32, y: 16 },
    this.arenaConfig,
    this.movementConfig
  );
  private weaponState: PrimaryWeaponState = createPrimaryWeaponState(this.weaponConfig);
  private waveState: EnemyWaveSystemState = createEnemyWaveSystemState(this.enemyConfig);
  private collisionState: CombatCollisionState = createCombatCollisionState(100);
  private wasdKeys?: WasdKeys;
  private restartKey?: Phaser.Input.Keyboard.Key;
  private statusText?: Phaser.GameObjects.Text;
  private pointerScreen = { x: 0, y: 0 };
  private pointerWorld = { x: 32, y: 16 };
  private handleContextMenu?: (event: MouseEvent) => void;
  private spawnDirectorState = createSpawnDirectorState();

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
    this.hitFeedbackRenderer = new HitFeedbackRenderer(this, this.arenaConfig);
    this.offscreenIndicatorRenderer = new OffscreenIndicatorRenderer(this, this.arenaConfig);
    this.telegraphRenderer = new TelegraphRenderer(this, this.arenaConfig);
    this.playerHudRenderer = new PlayerHudRenderer(this);
    this.riftShardRenderer = new RiftShardRenderer(this, this.arenaConfig);
    this.levelUpRenderer = new LevelUpUpgradeRenderer(this);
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

    seedInitialEncounter(
      this.waveState,
      startPos,
      this.arenaConfig,
      this.enemyConfig,
      this.spawnDirectorState
    );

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
      this.restartKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R);
    }

    // Legacy top debug bar removed for T-10B bottom split HUD (keep optional reference guarded)
    this.statusText = undefined;

    this.updateStatusHud();

    const currentLevelFn = () => 1 + Math.floor((this.killCount * 25) / 100);
    const selectUpgrade = (picked: 'damage_10' | 'move_speed_10' | 'heal_100') => {
      this.collisionState.playerHp = applyUpgradeChoice(
        this.levelUpState,
        picked,
        this.collisionState.playerHp,
        100
      );
      const lastEntry = this.levelUpState.history[this.levelUpState.history.length - 1];
      if (lastEntry) {
        const totalPct = Math.round((lastEntry.resultingMultiplier - 1) * 1000) / 10;
        this.latestUpgradeToastText = lastEntry.optionId === 'heal_100'
          ? `LVL ${lastEntry.level} · HEAL 100%`
          : `LVL ${lastEntry.level} · ${lastEntry.label} (TOTAL +${totalPct}%)`;
        this.upgradeToastUntilSec = this.runElapsedSeconds + 3.2;
      }
      this.levelUpRenderer?.render(false, currentLevelFn());
      this.renderFrame(this.playerState);
    };
    const syncPointer = (pointer: Phaser.Input.Pointer) => {
      this.pointerScreen = { x: pointer.x, y: pointer.y };
      if (this.levelUpState.pendingChoice && this.levelUpRenderer) {
        this.levelUpRenderer.setHover(pointer.x, pointer.y, true, currentLevelFn());
      }
    };
    const handlePointerDown = (pointer: Phaser.Input.Pointer) => {
      this.pointerScreen = { x: pointer.x, y: pointer.y };
      if (this.levelUpState.pendingChoice && this.levelUpRenderer) {
        this.levelUpRenderer.render(true, currentLevelFn());
        const picked = this.levelUpRenderer.hitTest(pointer.x, pointer.y);
        if (picked) {
          selectUpgrade(picked);
        }
      }
    };
    this.input.on('pointermove', syncPointer);
    this.input.on('pointerdown', handlePointerDown);
    if (this.input.keyboard && typeof this.input.keyboard.on === 'function') {
      this.input.keyboard.on('keydown', (event: { key?: string }) => {
        if (!this.levelUpState.pendingChoice) return;
        if (event.key === '1') selectUpgrade('damage_10');
        else if (event.key === '2') selectUpgrade('move_speed_10');
        else if (event.key === '3') selectUpgrade('heal_100');
      });
    }
    if (this.scale && typeof this.scale.on === 'function') {
      this.scale.on('resize', () => {
        if (this.playerState) {
          this.renderFrame(this.playerState);
        }
      });
    }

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
    const circularFog = this.arenaConfig.circularFogOfWar;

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
    this.riftShardRenderer?.render(
      this.shardState.shards,
      focusWorld,
      DEFAULT_RIFT_SHARD_CONFIG.magnetRadiusTiles
    );
    this.hitFeedbackRenderer?.render(
      this.hitFeedbackState.splashPool.getAllItems(),
      this.hitFeedbackState.popupPool.getAllItems()
    );
    this.offscreenIndicatorRenderer?.render(
      this.waveState.enemyPool.getAllItems(),
      focusWorld
    );
    this.telegraphRenderer?.render(
      computeAttackTelegraphs(this.waveState.enemyPool.getAllItems(), focusWorld)
    );
    updateRiftShards(this.shardState, focusWorld, 1 / 60, DEFAULT_RIFT_SHARD_CONFIG);
    const currentLevelForUpgrade = 1 + Math.floor((this.killCount * 25) / 100);
    const pendingUpgrade = syncLevelUpTrigger(this.levelUpState, currentLevelForUpgrade);
    this.levelUpRenderer?.render(pendingUpgrade, currentLevelForUpgrade);
    const activeEnemies = this.waveState.enemyPool.getAllItems().filter((e) => e.active).length;
    if (this.collisionState.isGameOver && (this.shardState.collectedShards > 0 || this.killCount > 0)) {
      resetRiftShardSystemState(this.shardState);
    resetLevelUpState(this.levelUpState);
    this.levelUpRenderer?.render(false, 1);
      this.killCount = 0;
    }
    this.playerHudRenderer?.render(
      buildHudModel({
        hp: this.collisionState.playerHp,
        maxHp: this.playerMaxHp,
        xp: this.killCount * 25,
        xpToNext: 100,
        level: 1 + Math.floor((this.killCount * 25) / 100),
        riftShards: this.shardState.collectedShards,
        faction: 'Human',
        kills: this.killCount,
        wave: Math.max(1, this.spawnDirectorState.waveIndex),
        waveCountdownSeconds: this.spawnDirectorState.cooldownRemainingSeconds,
        elapsedSeconds: this.runElapsedSeconds,
        activeEnemies,
        gameOver: this.collisionState.isGameOver,
        effectiveDamage: 25 * this.levelUpState.modifiers.damageMultiplier,
        damageBonusPct: getDamageBonusPercent(this.levelUpState),
        effectiveMoveSpeed: this.movementConfig.moveSpeedWorldPerSec * this.levelUpState.modifiers.moveSpeedMultiplier,
        moveSpeedBonusPct: getMoveSpeedBonusPercent(this.levelUpState),
        upgradeHistorySummary: formatUpgradeHistorySummary(this.levelUpState),
        latestUpgradeToast: this.runElapsedSeconds <= this.upgradeToastUntilSec ? this.latestUpgradeToastText : ''
      })
    );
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
    const spawned = stepSpawnDirector(
      this.spawnDirectorState,
      this.waveState,
      this.playerState.position,
      dtSeconds,
      this.arenaConfig,
      this.enemyConfig,
      DEFAULT_PROGRESSION_MODIFIERS
    );
    this.waveState.spawnCooldownRemainingSeconds =
      this.spawnDirectorState.cooldownRemainingSeconds;
    void spawned;
  }

  private restartRun(): void {
    resetRiftShardSystemState(this.shardState);
    this.killCount = 0;
    const startPos = {
      x: this.arenaConfig.cols * 0.5,
      y: this.arenaConfig.rows * 0.5
    };
    resetHitFeedbackState(this.hitFeedbackState);
    resetRunState(
      this.collisionState,
      this.waveState,
      this.weaponState.pool,
      this.spawnDirectorState
    );
    this.weaponState = createPrimaryWeaponState(this.weaponConfig);
    this.playerState = createInitialMovementState(
      startPos,
      this.arenaConfig,
      this.movementConfig
    );
    this.pointerWorld = { ...this.playerState.position };
    const startScreen = worldToScreen(startPos, this.arenaConfig);
    this.pointerScreen = { x: startScreen.x, y: startScreen.y };
    seedInitialEncounter(
      this.waveState,
      startPos,
      this.arenaConfig,
      this.enemyConfig,
      this.spawnDirectorState
    );
    this.cameras.main.centerOn(startScreen.x, startScreen.y);
    this.renderFrame(this.playerState);
    this.updateStatusHud();
  }

  public update(_time: number, deltaMs: number): void {
    if (this.levelUpState.pendingChoice) {
      const currentLevel = 1 + Math.floor((this.killCount * 25) / 100);
      this.levelUpRenderer?.render(true, currentLevel);
      this.renderFrame(this.playerState);
      return;
    }
    this.levelUpRenderer?.render(false, 1 + Math.floor((this.killCount * 25) / 100));
    if (enforceGameOverLock(this.collisionState)) {
      if (this.restartKey && Phaser.Input.Keyboard.JustDown(this.restartKey)) {
        this.restartRun();
        return;
      }
      this.renderFrame(this.playerState);
      this.updateStatusHud();
      return;
    }

    const input: WasdInputState = {
      up: Boolean(this.wasdKeys?.w.isDown),
      down: Boolean(this.wasdKeys?.s.isDown),
      left: Boolean(this.wasdKeys?.a.isDown),
      right: Boolean(this.wasdKeys?.d.isDown)
    };

    const boundedDeltaMs = Math.min(this.movementConfig.maxDeltaSeconds * 1000, Math.max(0, deltaMs));
    const dtSeconds = boundedDeltaMs / 1000;

    const moveMult = Math.max(0.1, this.levelUpState.modifiers.moveSpeedMultiplier);
    const effectiveMovementConfig = {
      ...this.movementConfig,
      moveSpeedWorldPerSec: this.movementConfig.moveSpeedWorldPerSec * moveMult
    };
    const nextState = stepMovementState(
      this.playerState,
      input,
      dtSeconds,
      this.arenaConfig,
      effectiveMovementConfig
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

    const prevEnemiesDefeated = this.collisionState.enemiesDefeated;
    const prevPlayerHitsTaken = this.collisionState.playerHitsTaken;
    const enemyItems = this.waveState.enemyPool.getAllItems();
    const prevEnemyHp = new Array<number>(enemyItems.length);
    const prevEnemyX = new Array<number>(enemyItems.length);
    const prevEnemyY = new Array<number>(enemyItems.length);
    for (let i = 0; i < enemyItems.length; i += 1) {
      const active = enemyItems[i].active;
      prevEnemyHp[i] = active ? enemyItems[i].hp : 0;
      prevEnemyX[i] = enemyItems[i].worldPos.x;
      prevEnemyY[i] = enemyItems[i].worldPos.y;
    }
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
    const playerPalette = resolveProjectilePalette('player_human');
    for (let i = 0; i < enemyItems.length; i += 1) {
      const e = enemyItems[i];
      const beforeHp = prevEnemyHp[i];
      if (beforeHp > 0) {
        const afterHp = e.active ? e.hp : 0;
        const baseDmg = beforeHp - afterHp;
        const dmgMult = Math.max(0.1, this.levelUpState.modifiers.damageMultiplier);
        let dmg = 0;
        let isKill = !e.active || afterHp <= 0;
        if (baseDmg > 0) {
          const bonusDmg = dmgMult > 1 ? Math.max(0, Math.round(baseDmg * (dmgMult - 1))) : 0;
          if (bonusDmg > 0 && e.active && afterHp > 0) {
            e.hp = Math.max(0, e.hp - bonusDmg);
            if (e.hp <= 0) {
              e.active = false;
              isKill = true;
            }
          }
          dmg = baseDmg + bonusDmg;
        }
        if (dmg > 0) {
          const pos = isKill ? { x: prevEnemyX[i], y: prevEnemyY[i] } : e.worldPos;
          if (isKill) {
            this.killCount += 1;
            spawnRiftShard(this.shardState, pos, 1, DEFAULT_RIFT_SHARD_CONFIG);
          }
          this.sfxController.play(isKill ? 'kill' : 'hit');
          spawnHitFeedback(
            this.hitFeedbackState,
            pos,
            dmg,
            'enemy_damage',
            this.arenaConfig,
            playerPalette.glowColor,
            isKill
              ? { radius: 0.88, lifetimeSeconds: 0.58, isKill: true }
              : { radius: 0.48, lifetimeSeconds: 0.35, isKill: false }
          );
        }
      }
    }
    if (this.collisionState.playerHitsTaken > prevPlayerHitsTaken) {
      const enemyPalette = resolveProjectilePalette('enemy_skirmisher');
      spawnHitFeedback(
        this.hitFeedbackState,
        nextState.position,
        12,
        'player_damage',
        this.arenaConfig,
        enemyPalette.glowColor
      );
    }
    void prevEnemiesDefeated;
    stepHitFeedback(this.hitFeedbackState, dtSeconds);
    applyPlayerKnockback(
      nextState.position,
      nextState.groundHitbox,
      this.collisionState,
      dtSeconds,
      this.arenaConfig,
      this.movementConfig
    );
    enforceGameOverLock(this.collisionState);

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
    const gameOverSuffix = this.collisionState.isGameOver
      ? ' | GAME OVER (Druk op R om te herstarten)'
      : '';
    this.statusText.setText(
      `War of Five Rifts | v2.9 (${this.arenaConfig.cols}x${this.arenaConfig.rows}) | HP ${this.collisionState.playerHp} | Kills ${this.collisionState.enemiesDefeated} | Enemies ${enemiesActive} | E-Shots ${eShots} | Pos (${x.toFixed(1)}, ${y.toFixed(1)})${gameOverSuffix}`
    );
  }
}
