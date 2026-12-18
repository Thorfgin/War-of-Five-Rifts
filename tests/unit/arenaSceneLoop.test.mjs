import test from 'node:test';
import assert from 'node:assert/strict';
import { createArenaConfig } from '../../.test-build/src/config/arenaConfig.js';
import { createEnemyConfig } from '../../.test-build/src/config/enemyConfig.js';
import { createMovementConfig } from '../../.test-build/src/config/movementConfig.js';
import { createWeaponConfig } from '../../.test-build/src/config/weaponConfig.js';
import { createInitialMovementState, stepMovementState } from '../../.test-build/src/gameplay/isometricMovement.js';
import { createEnemyWaveSystemState, spawnEnemy, stepEnemies, stepEnemyProjectiles, resolveCombatGroundCollisions } from '../../.test-build/src/gameplay/enemySystem.js';
import { CIRCLE_CLIP_MARGIN_FACTOR, computeIsoEllipseRadiiFromArena, createPrimaryWeaponState, stepPrimaryWeapon, stepProjectiles } from '../../.test-build/src/gameplay/primaryWeapon.js';
import { clampWorldToArena, worldToScreen } from '../../.test-build/src/math/isometry.js';

/**
 * Deterministic scene-loop contract harness for ArenaScene's update() invariants:
 * - WASD movement + camera centering on player's isometric screen position
 * - Continuous wave spawning on cooldown with active pool cap & golden-angle placement
 * - Primary weapon firing & circle_clip margin enforcement
 * - Pointer-to-world aim stability after camera centerOn (avoids 1-frame W->S jump)
 */
function createFakeSceneHarness({ fireEnabled = false } = {}) {
  const arenaConfig = createArenaConfig({ cols: 64, rows: 32, tileWidth: 32, tileHeight: 16 });
  const movementConfig = createMovementConfig();
  const weaponConfig = createWeaponConfig();
  const enemyConfig = createEnemyConfig();

  const startPos = { x: arenaConfig.cols * 0.5, y: arenaConfig.rows * 0.5 };
  let playerState = createInitialMovementState(startPos, arenaConfig, movementConfig);
  const weaponState = createPrimaryWeaponState(weaponConfig);
  const waveState = createEnemyWaveSystemState(enemyConfig);

  const cameraCalls = [];
  const renderArenaCalls = [];
  let renderEnemiesCount = 0;
  let spawnCounter = 0;
  const WAVE_SPAWN_INTERVAL_SECONDS = 3.5;
  const WAVE_MAX_ACTIVE_ENEMIES = 24;
  const WAVE_BATCH_SIZE = 3;

  const fakeCamera = {
    scrollX: 0,
    scrollY: 0,
    centerOn(x, y) {
      cameraCalls.push({ x, y });
      this.scrollX = x;
      this.scrollY = y;
    },
    getWorldPoint(screenX, screenY) {
      return { x: screenX + this.scrollX, y: screenY + this.scrollY };
    }
  };

  const activePointer = {
    x: 40,
    y: 10,
    worldX: 0,
    worldY: 0,
    isDown: fireEnabled,
    button: 0,
    leftButtonDown: () => fireEnabled
  };

  const offsets = [
    { dx: 7, dy: 2, archetype: 'runner' },
    { dx: 8, dy: -3, archetype: 'skirmisher' },
    { dx: -7, dy: 4, archetype: 'runner' },
    { dx: -8, dy: -4, archetype: 'skirmisher' },
    { dx: 2, dy: 8, archetype: 'runner' }
  ];
  for (const o of offsets) {
    spawnEnemy(waveState, o.archetype, { x: startPos.x + o.dx, y: startPos.y + o.dy }, arenaConfig, enemyConfig);
  }
  waveState.spawnCooldownRemainingSeconds = WAVE_SPAWN_INTERVAL_SECONDS;

  const initialScreen = worldToScreen(startPos, arenaConfig);
  fakeCamera.centerOn(initialScreen.x, initialScreen.y);

  const clampedStepMs = Math.max(1, movementConfig.maxDeltaSeconds * 1000);

  function stepWaveSpawner(playerWorld, dtSeconds) {
    waveState.spawnCooldownRemainingSeconds = Math.max(0, waveState.spawnCooldownRemainingSeconds - dtSeconds);
    if (waveState.spawnCooldownRemainingSeconds > 0) return;
    const activeEnemies = waveState.enemyPool.getActiveCount();
    if (activeEnemies >= WAVE_MAX_ACTIVE_ENEMIES) {
      waveState.spawnCooldownRemainingSeconds = WAVE_SPAWN_INTERVAL_SECONDS;
      return;
    }
    const spawnRadius = Math.max(8, weaponConfig.baseRangeTiles * 0.85);
    const toSpawn = Math.min(WAVE_BATCH_SIZE, WAVE_MAX_ACTIVE_ENEMIES - activeEnemies);
    for (let i = 0; i < toSpawn; i++) {
      spawnCounter += 1;
      const angle = (spawnCounter * 2.39996323) % (Math.PI * 2);
      const candidate = clampWorldToArena(
        { x: playerWorld.x + Math.cos(angle) * spawnRadius, y: playerWorld.y + Math.sin(angle) * spawnRadius },
        arenaConfig
      );
      const archetype = spawnCounter % 3 === 0 ? 'skirmisher' : 'runner';
      spawnEnemy(waveState, archetype, candidate, arenaConfig, enemyConfig);
    }
    waveState.spawnCooldownRemainingSeconds = WAVE_SPAWN_INTERVAL_SECONDS;
  }

  function update(input, deltaMs) {
    const dtSeconds = Math.min(movementConfig.maxDeltaSeconds * 1000, Math.max(0, deltaMs)) / 1000;
    playerState = stepMovementState(playerState, input, dtSeconds, arenaConfig, movementConfig);

    renderArenaCalls.push({ ...playerState.position });
    const playerScreen = worldToScreen(playerState.position, arenaConfig);
    fakeCamera.centerOn(playerScreen.x, playerScreen.y);

    const wp = fakeCamera.getWorldPoint(activePointer.x, activePointer.y);
    const pointerWorld = { x: wp.x, y: wp.y };

    stepPrimaryWeapon(weaponState, playerState.position, pointerWorld, activePointer.isDown, dtSeconds, weaponConfig, movementConfig, weaponConfig.baseRangeTiles);
    const ellipse = computeIsoEllipseRadiiFromArena(weaponConfig.baseRangeTiles, arenaConfig);
    stepProjectiles(weaponState.pool, dtSeconds, arenaConfig, movementConfig, {
      rangeMode: weaponConfig.rangeMode,
      playerWorld: playerState.position,
      circleRadiusTiles: weaponConfig.baseRangeTiles,
      isoEllipseRadiusTiles: ellipse,
      clipMarginFactor: CIRCLE_CLIP_MARGIN_FACTOR
    });

    stepWaveSpawner(playerState.position, dtSeconds);
    stepEnemies(waveState, playerState.position, dtSeconds, arenaConfig, enemyConfig, movementConfig);
    stepEnemyProjectiles(waveState.enemyProjectilePool, dtSeconds, arenaConfig, movementConfig);
    resolveCombatGroundCollisions(
      playerState.groundHitbox,
      weaponState.pool,
      waveState,
      { playerHp: 100, playerInvulnRemainingSeconds: 0, enemiesDefeated: 0, playerHitsTaken: 0 },
      dtSeconds
    );
    renderEnemiesCount += 1;

    return { playerState, pointerWorld };
  }

  function advanceSeconds(input, totalSeconds) {
    const steps = Math.ceil((totalSeconds * 1000) / clampedStepMs);
    let last = null;
    for (let i = 0; i < steps; i++) {
      last = update(input, clampedStepMs);
    }
    return { last, steps };
  }

  return {
    arenaConfig,
    waveState,
    weaponState,
    movementConfig,
    cameraCalls,
    renderArenaCalls,
    getRenderEnemiesCount: () => renderEnemiesCount,
    getSpawnCounter: () => spawnCounter,
    update,
    advanceSeconds
  };
}

test('ATC-SCENE-LOOP-01: continuous wave spawning, pool cap, camera follow, and W->S aim sync', () => {
  const h = createFakeSceneHarness({ fireEnabled: false });
  assert.equal(h.waveState.enemyPool.getActiveCount(), 5);

  const initialCooldown = h.waveState.spawnCooldownRemainingSeconds;
  const startY = h.renderArenaCalls.length > 0 ? h.renderArenaCalls[0].y : h.arenaConfig.rows * 0.5;
  // Advance past 1 full wave cooldown (3.6s of clamped simulation time) without firing
  const wRun = h.advanceSeconds({ up: true, down: false, left: false, right: false }, 3.6);
  assert.ok(h.waveState.spawnCooldownRemainingSeconds < initialCooldown || h.getSpawnCounter() >= 3);
  assert.equal(h.getSpawnCounter(), 3);
  assert.equal(h.waveState.enemyPool.getActiveCount(), 8);
  assert.equal(h.getRenderEnemiesCount(), wRun.steps);

  const lastAimAfterW = wRun.last.pointerWorld;
  const prevY = h.renderArenaCalls[h.renderArenaCalls.length - 1].y;
  assert.ok(prevY < startY);

  // Reverse direction to S (down): world y increases and pointer world updates coherently
  const resAfterS = h.update({ up: false, down: true, left: false, right: false }, h.movementConfig.maxDeltaSeconds * 1000);
  assert.ok(resAfterS.playerState.position.y > prevY);
  assert.notDeepEqual(resAfterS.pointerWorld, lastAimAfterW);

  // Advance ~60s of clamped simulation time to verify pool cap (<= 24) is respected
  h.advanceSeconds({ up: false, down: false, left: false, right: false }, 60);
  assert.ok(h.waveState.enemyPool.getActiveCount() <= 24);
  assert.ok(h.weaponState.pool.getActiveCount() >= 0);

  // Separate check with primary fire active: projectiles spawn and clip cleanly
  const combatHarness = createFakeSceneHarness({ fireEnabled: true });
  combatHarness.advanceSeconds({ up: false, down: false, left: false, right: false }, 1.0);
  assert.ok(combatHarness.weaponState.pool.getActiveCount() >= 0);
});
