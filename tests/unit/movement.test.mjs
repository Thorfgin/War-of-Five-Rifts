import test from 'node:test';
import assert from 'node:assert/strict';
import { createArenaConfig } from '../../.test-build/src/config/arenaConfig.js';
import { createMovementConfig } from '../../.test-build/src/config/movementConfig.js';
import {
  computeIsometricMoveVector,
  createInitialMovementState,
  stepMovementState
} from '../../.test-build/src/gameplay/isometricMovement.js';

test('ATC-03-01: 8-direction WASD vector has unit length and isometric axis alignment', () => {
  const dirs = [
    { up: true, down: false, left: false, right: false },
    { up: false, down: true, left: false, right: false },
    { up: false, down: false, left: true, right: false },
    { up: false, down: false, left: false, right: true },
    { up: true, down: false, left: false, right: true },
    { up: true, down: false, left: true, right: false },
    { up: false, down: true, left: false, right: true },
    { up: false, down: true, left: true, right: false }
  ];

  for (const d of dirs) {
    const vec = computeIsometricMoveVector(d);
    const len = Math.hypot(vec.x, vec.y);
    assert.ok(Math.abs(len - 1) < 1e-9, `Expected unit vector length, got ${len}`);
  }

  const rightVec = computeIsometricMoveVector({ up: false, down: false, left: false, right: true });
  assert.ok(rightVec.x > 0 && rightVec.y < 0);

  const upRightVec = computeIsometricMoveVector({ up: true, down: false, left: false, right: true });
  assert.ok(Math.abs(upRightVec.x) < 1e-9 && Math.abs(upRightVec.y + 1) < 1e-9);
});

test('ATC-03-02: opposing inputs cancel out and movement clamps to arena with ground hitbox', () => {
  const arenaCfg = createArenaConfig({ cols: 64, rows: 32 });
  const moveCfg = createMovementConfig({ moveSpeedWorldPerSec: 10 });

  const cancelled = computeIsometricMoveVector({ up: true, down: true, left: true, right: true });
  assert.deepEqual(cancelled, { x: 0, y: 0 });

  let state = createInitialMovementState({ x: 62, y: 16 }, arenaCfg, moveCfg);
  state = stepMovementState(state, { up: false, down: false, left: false, right: true }, 0.05, arenaCfg, moveCfg);

  assert.ok(state.position.x <= 63.999);
  assert.ok(state.position.x >= 0);
  assert.ok(state.position.y >= 0);
  assert.equal(state.groundHitbox.cx, state.position.x);
  assert.equal(state.groundHitbox.cy, state.position.y);
});

test('ATC-03-03: diagonal clamping, idle facingWorld preservation, and deltaMs clamping', () => {
  const arenaCfg = createArenaConfig({ cols: 64, rows: 32 });
  const moveCfg = createMovementConfig({ moveSpeedWorldPerSec: 10, maxDeltaSeconds: 0.05 });

  let state = createInitialMovementState({ x: 63.5, y: 31.5 }, arenaCfg, moveCfg);
  state = { ...state, facingWorld: { x: 0.6, y: -0.8 } };

  const idleAfterStall = stepMovementState(
    state,
    { up: false, down: false, left: false, right: false },
    4.0,
    arenaCfg,
    moveCfg
  );
  assert.deepEqual(idleAfterStall.facingWorld, { x: 0.6, y: -0.8 });
  assert.deepEqual(idleAfterStall.velocity, { x: 0, y: 0 });
  assert.deepEqual(idleAfterStall.position, state.position);

  const diagMoved = stepMovementState(
    state,
    { up: false, down: true, left: false, right: true },
    0.05,
    arenaCfg,
    moveCfg
  );
  assert.ok(diagMoved.position.x <= 63.999 && diagMoved.position.x >= 0);
  assert.ok(diagMoved.position.y <= 31.999 && diagMoved.position.y >= 0);
  assert.equal(diagMoved.groundHitbox.cx, diagMoved.position.x);
  assert.equal(diagMoved.groundHitbox.cy, diagMoved.position.y);
});
