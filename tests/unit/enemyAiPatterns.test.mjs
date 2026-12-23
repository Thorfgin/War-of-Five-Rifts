import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_ARENA_CONFIG, createArenaConfig } from '../../.test-build/src/config/arenaConfig.js';
import { DEFAULT_ENEMY_CONFIG, createEnemyConfig } from '../../.test-build/src/config/enemyConfig.js';
import {
  createEnemyWaveSystemState,
  fireRadialPattern,
  spawnEnemy,
  stepEnemies
} from '../../.test-build/src/gameplay/enemySystem.js';

test('ATC-T-09-01: runner chaser AI, skirmisher radial spread, invalid arena & pool exhaustion', () => {
  const wave = createEnemyWaveSystemState(DEFAULT_ENEMY_CONFIG);
  const runner = spawnEnemy(wave, 'runner', { x: 10, y: 10 }, DEFAULT_ARENA_CONFIG, DEFAULT_ENEMY_CONFIG);
  const skirmisher = spawnEnemy(wave, 'skirmisher', { x: 20, y: 10 }, DEFAULT_ARENA_CONFIG, DEFAULT_ENEMY_CONFIG);
  assert.ok(runner && skirmisher);

  const playerPos = { x: 16, y: 10 };
  const initialCooldown = skirmisher.attackCooldownRemainingSeconds;
  stepEnemies(wave, playerPos, 0.25, DEFAULT_ARENA_CONFIG, DEFAULT_ENEMY_CONFIG);
  assert.ok(runner.worldPos.x > 10, 'runner chaser should advance toward player');
  assert.ok(skirmisher.attackCooldownRemainingSeconds < initialCooldown, 'skirmisher cooldown should count down');

  const spreadConfig = createEnemyConfig({ radialSpreadRadians: Math.PI });
  const fired = fireRadialPattern(wave, skirmisher.worldPos, 0, 6, spreadConfig, DEFAULT_ARENA_CONFIG);
  assert.equal(fired, 6);
  assert.equal(wave.enemyProjectilePool.getActiveCount(), 6);

  const activeShots = wave.enemyProjectilePool.getAllItems().filter((p) => p.active);
  const speeds = activeShots.map((p) => Math.hypot(p.velocity.x, p.velocity.y));
  for (const s of speeds) {
    assert.ok(Math.abs(s - spreadConfig.enemyProjectileSpeedWorldPerSec) < 1e-6);
  }

  // ATC-09-03: invalid arena dimensions release/skip without leaking active slots
  const invalidArena = createArenaConfig({ cols: 0, rows: 128 });
  const invalidFired = fireRadialPattern(wave, skirmisher.worldPos, 0, 6, spreadConfig, invalidArena);
  assert.equal(invalidFired, 0);
  assert.equal(wave.enemyProjectilePool.getActiveCount(), 6);

  // Pool exhaustion respects capacity
  const smallConfig = createEnemyConfig({ enemyProjectilePoolCapacity: 4 });
  const smallWave = createEnemyWaveSystemState(smallConfig);
  const cappedFired = fireRadialPattern(smallWave, { x: 5, y: 5 }, 0, 10, smallConfig, DEFAULT_ARENA_CONFIG);
  assert.equal(cappedFired, 4);
  assert.equal(smallWave.enemyProjectilePool.getActiveCount(), 4);
});

test('ATC-T-09-02: skirmisher cooldown expiry couples into radial pattern using config count', () => {
  const cfg = createEnemyConfig({
    skirmisherAttackCooldownSeconds: 0.2,
    radialProjectileCount: 6,
    radialSpreadRadians: Math.PI * 2,
    enemyProjectilePoolCapacity: 32
  });
  const wave = createEnemyWaveSystemState(cfg);
  const skirmisher = spawnEnemy(wave, 'skirmisher', { x: 20, y: 10 }, DEFAULT_ARENA_CONFIG, cfg);
  assert.ok(skirmisher);
  skirmisher.attackCooldownRemainingSeconds = 0;

  stepEnemies(wave, { x: 10, y: 10 }, 0.05, DEFAULT_ARENA_CONFIG, cfg);
  assert.equal(wave.enemyProjectilePool.getActiveCount(), 6);
  assert.ok(skirmisher.attackCooldownRemainingSeconds > 0);
});

test('ATC-T-09-03: skirmisher respects attack range before firing radial pattern', () => {
  const cfg = createEnemyConfig({
    skirmisherAttackCooldownSeconds: 0.2,
    skirmisherAttackRangeWorld: 10,
    radialProjectileCount: 6,
    radialSpreadRadians: Math.PI * 2,
    enemyProjectilePoolCapacity: 32
  });
  const wave = createEnemyWaveSystemState(cfg);
  const farSkirmisher = spawnEnemy(wave, 'skirmisher', { x: 40, y: 10 }, DEFAULT_ARENA_CONFIG, cfg);
  assert.ok(farSkirmisher);
  farSkirmisher.attackCooldownRemainingSeconds = 0;

  // Player at x=10 -> distance 30 (> 10): should NOT fire yet
  stepEnemies(wave, { x: 10, y: 10 }, 0.05, DEFAULT_ARENA_CONFIG, cfg);
  assert.equal(wave.enemyProjectilePool.getActiveCount(), 0);

  // Move skirmisher inside attack range (x=18, distance 8 <= 10)
  farSkirmisher.worldPos.x = 18;
  farSkirmisher.attackCooldownRemainingSeconds = 0;
  stepEnemies(wave, { x: 10, y: 10 }, 0.05, DEFAULT_ARENA_CONFIG, cfg);
  assert.equal(wave.enemyProjectilePool.getActiveCount(), 6);
});
