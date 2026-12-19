import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_ARENA_CONFIG } from '../../.test-build/src/config/arenaConfig.js';
import { DEFAULT_ENEMY_CONFIG } from '../../.test-build/src/config/enemyConfig.js';
import {
  createEnemyWaveSystemState,
  fireRadialPattern,
  spawnEnemy,
  stepEnemies
} from '../../.test-build/src/gameplay/enemySystem.js';

test('ATC-09-01: runner chaser AI moves toward player and skirmisher fires radial pattern within pool bounds', () => {
  const wave = createEnemyWaveSystemState(DEFAULT_ENEMY_CONFIG);
  const runner = spawnEnemy(wave, 'runner', { x: 10, y: 10 }, DEFAULT_ARENA_CONFIG, DEFAULT_ENEMY_CONFIG);
  const skirmisher = spawnEnemy(wave, 'skirmisher', { x: 20, y: 10 }, DEFAULT_ARENA_CONFIG, DEFAULT_ENEMY_CONFIG);
  assert.ok(runner && skirmisher);

  const playerPos = { x: 16, y: 10 };
  stepEnemies(wave, playerPos, 0.25, DEFAULT_ARENA_CONFIG, DEFAULT_ENEMY_CONFIG);
  assert.ok(runner.worldPos.x > 10, 'runner chaser should advance toward player');

  const fired = fireRadialPattern(wave, skirmisher.worldPos, 0, 6, DEFAULT_ENEMY_CONFIG, DEFAULT_ARENA_CONFIG);
  assert.equal(fired, 6);
  assert.ok(wave.enemyProjectilePool.getActiveCount() <= DEFAULT_ENEMY_CONFIG.enemyProjectilePoolCapacity);
});
