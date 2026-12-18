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
