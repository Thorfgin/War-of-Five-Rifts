import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createPlayerDamageFeedback,
  resetRunState,
  stepPlayerDamageFeedback
} from '../../.test-build/src/gameplay/groundCollision.js';

test('ATC-08B-02 & 03: i-frames, knockback and game-over lock', () => {
  let fb = createPlayerDamageFeedback();
  fb = stepPlayerDamageFeedback(fb, 90, 0.016, true, { x: -1, y: 0 }, 0.75, 6);
  assert.ok(fb.invulnRemainingSeconds > 0.7);
  assert.ok(fb.knockbackVelocity.x < 0);
  assert.equal(fb.gameOver, false);

  const locked = stepPlayerDamageFeedback(fb, 0, 0.016, true, { x: -1, y: 0 });
  assert.equal(locked.gameOver, true);
  assert.equal(locked.invulnRemainingSeconds, 0);
});

test('ATC-08B-04: resetRunState restores clean HP and feedback', () => {
  const reset = resetRunState(100);
  assert.equal(reset.collisionState.playerHp, 100);
  assert.equal(reset.damageFeedback.gameOver, false);
  assert.equal(reset.damageFeedback.invulnRemainingSeconds, 0);
});
