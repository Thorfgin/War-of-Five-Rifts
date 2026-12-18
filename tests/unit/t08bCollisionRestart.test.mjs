import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_ARENA_CONFIG } from '../../.test-build/src/config/arenaConfig.js';
import { DEFAULT_ENEMY_CONFIG } from '../../.test-build/src/config/enemyConfig.js';
import { DEFAULT_MOVEMENT_CONFIG } from '../../.test-build/src/config/movementConfig.js';
import { createEnemyWaveSystemState, spawnEnemy } from '../../.test-build/src/gameplay/enemySystem.js';
import {
  applyPlayerDamageWithFeedback,
  applyPlayerKnockback,
  areGroundHitboxesOverlapping,
  createCombatCollisionState,
  enforceGameOverLock,
  resetRunState
} from '../../.test-build/src/gameplay/groundCollision.js';

test('ATC-08B-01..04: ground-plane overlap, i-frames, knockback, game-over and restart', () => {
  const hbA = { cx: 10, cy: 10, radiusX: 0.5, radiusY: 0.4 };
  const hbB = { cx: 10.4, cy: 10.2, radiusX: 0.5, radiusY: 0.4 };
  assert.equal(areGroundHitboxesOverlapping(hbA, hbB), true);

  const state = createCombatCollisionState(100);
  const pos = { x: 10, y: 10 };
  const hit1 = applyPlayerDamageWithFeedback(state, pos, { x: 9, y: 10 }, 40, 0.75, 8);
  assert.equal(hit1, true);
  assert.equal(state.playerHp, 60);

  // During i-frames no duplicate damage
  const hit2 = applyPlayerDamageWithFeedback(state, pos, { x: 9, y: 10 }, 40, 0.75, 8);
  assert.equal(hit2, false);
  assert.equal(state.playerHp, 60);

  applyPlayerKnockback(pos, hbA, state, 0.05, DEFAULT_ARENA_CONFIG, DEFAULT_MOVEMENT_CONFIG);
  assert.ok(pos.x > 10);

  // Fatal damage triggers game-over (remaining HP is 60)
  state.invulnRemainingSeconds = 0;
  state.playerInvulnRemainingSeconds = 0;
  applyPlayerDamageWithFeedback(state, pos, { x: 9, y: 10 }, 60, 0.75, 8);
  assert.equal(state.playerHp, 0);
  assert.equal(state.isGameOver, true);

  // Restart resets state and pools
  const waveState = createEnemyWaveSystemState(DEFAULT_ENEMY_CONFIG);
  spawnEnemy(waveState, 'runner', { x: 12, y: 12 }, DEFAULT_ARENA_CONFIG, DEFAULT_ENEMY_CONFIG);
  resetRunState(state, waveState);
  assert.equal(state.isGameOver, false);
  assert.equal(state.playerHp, 100);
  assert.equal(waveState.enemyPool.getActiveCount(), 0);

  // Sticky game-over lock stays true even if playerHp is mutated
  state.playerHp = 0;
  assert.equal(enforceGameOverLock(state), true);
  assert.equal(state.isGameOver, true);
});
