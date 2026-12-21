import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_ARENA_CONFIG } from '../../.test-build/src/config/arenaConfig.js';
import { DEFAULT_ENEMY_CONFIG } from '../../.test-build/src/config/enemyConfig.js';
import { createEnemyWaveSystemState } from '../../.test-build/src/gameplay/enemySystem.js';
import {
  DEFAULT_PROGRESSION_MODIFIERS,
  computeDirectorTargetActiveCount,
  createSpawnDirectorState,
  seedInitialEncounter,
  stepSpawnDirector
} from '../../.test-build/src/gameplay/spawnDirector.js';

test('ATC-08-01: seedInitialEncounter spawns near player focus ring', () => {
  const waveState = createEnemyWaveSystemState(DEFAULT_ENEMY_CONFIG);
  const focus = { x: 64, y: 64 };
  const seeded = seedInitialEncounter(waveState, focus, DEFAULT_ARENA_CONFIG, DEFAULT_ENEMY_CONFIG);
  assert.equal(seeded, 3);
  for (const enemy of waveState.enemyPool.getAllItems()) {
    if (!enemy.active) continue;
    const dist = Math.hypot(enemy.worldPos.x - focus.x, enemy.worldPos.y - focus.y);
    assert.ok(dist >= DEFAULT_ARENA_CONFIG.sightRadiusTiles, `expected dist >= sightRadius, got ${dist}`);
    assert.ok(dist <= DEFAULT_ARENA_CONFIG.sightRadiusTiles + DEFAULT_ARENA_CONFIG.spawnBufferTiles + 1);
  }
});

test('ATC-08-02 & 03: stepSpawnDirector respects cooldown and target cap', () => {
  const waveState = createEnemyWaveSystemState(DEFAULT_ENEMY_CONFIG);
  const director = createSpawnDirectorState();
  const focus = { x: 64, y: 64 };
  const first = stepSpawnDirector(director, waveState, focus, 0.016, DEFAULT_ARENA_CONFIG, DEFAULT_ENEMY_CONFIG);
  assert.ok(first >= 1);
  const duringCooldown = stepSpawnDirector(director, waveState, focus, 0.016, DEFAULT_ARENA_CONFIG, DEFAULT_ENEMY_CONFIG);
  assert.equal(duringCooldown, 0);

  const highThreatCap = computeDirectorTargetActiveCount(120, {
    ...DEFAULT_PROGRESSION_MODIFIERS,
    threatLevel: 4,
    maxActiveMultiplier: 1.25
  });
  assert.ok(highThreatCap > 12);
});


import {
  computeWaveEnemyCount,
  computeWaveHealthMultiplier,
  computeWaveHpTier
} from '../../.test-build/src/gameplay/spawnDirector.js';

test('ATC-WAVE-01 & 02: wave count grows +5% (min +1) and HP grows +5% every 5 waves', () => {
  const w1 = computeWaveEnemyCount(1, 6, 0.05, 1);
  const w2 = computeWaveEnemyCount(2, 6, 0.05, 1);
  const w6 = computeWaveEnemyCount(6, 6, 0.05, 1);
  assert.equal(w1, 6);
  assert.ok(w2 >= w1 + 1);
  assert.ok(w6 > w2);

  assert.equal(computeWaveHealthMultiplier(1, 5, 0.05), 1);
  assert.equal(computeWaveHealthMultiplier(5, 5, 0.05), 1);
  assert.ok(Math.abs(computeWaveHealthMultiplier(6, 5, 0.05) - 1.05) < 1e-6);
  assert.ok(Math.abs(computeWaveHealthMultiplier(11, 5, 0.05) - 1.1025) < 1e-6);
});

test('T-11B / v1.34: computeWaveHpTier aligns with 5-wave HP scaling steps', () => {
  assert.equal(computeWaveHpTier(1, 5), 0);
  assert.equal(computeWaveHpTier(5, 5), 0);
  assert.equal(computeWaveHpTier(6, 5), 1);
  assert.equal(computeWaveHpTier(11, 5), 2);
});
