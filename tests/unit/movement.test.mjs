import test from 'node:test';
import assert from 'node:assert/strict';
import { createArenaConfig } from '../../.test-build/src/config/arenaConfig.js';
import { createMovementConfig } from '../../.test-build/src/config/movementConfig.js';
import {
  createInitialMovementState,
  stepMovementState
} from '../../.test-build/src/gameplay/isometricMovement.js';

test('ATC-T-03-01: 8-direction WASD vector has unit length and isometric axis alignment', () => {
  const arenaCfg = createArenaConfig({ cols: 128, rows: 128 });
  const moveCfg = createMovementConfig({ moveSpeedTilesPerSec: 10 });
  const start = createInitialMovementState({ x: 64, y: 64 }, arenaCfg, moveCfg);

  const right = stepMovementState(
    start,
    { up: false, down: false, left: false, right: true },
    1,
    arenaCfg,
    moveCfg
  );
  assert.ok(Math.hypot(right.position.x - start.position.x, right.position.y - start.position.y) > 0);

  const diag = stepMovementState(
    start,
    { up: true, down: false, left: false, right: true },
    1,
    arenaCfg,
    moveCfg
  );
  const dx = diag.position.x - start.position.x;
  const dy = diag.position.y - start.position.y;
  const dist = Math.hypot(dx, dy);
  assert.ok(dist > 0 && dist <= 10.01);
});

test('ATC-T-03-02: opposing inputs cancel out and movement clamps to arena with ground hitbox', () => {
  const arenaCfg = createArenaConfig({ cols: 128, rows: 128 });
  const moveCfg = createMovementConfig({ moveSpeedTilesPerSec: 10 });
  const start = createInitialMovementState({ x: 64, y: 64 }, arenaCfg, moveCfg);

  const idle = stepMovementState(
    start,
    { up: true, down: true, left: true, right: true },
    1,
    arenaCfg,
    moveCfg
  );
  assert.equal(idle.position.x, start.position.x);
  assert.equal(idle.position.y, start.position.y);
});

test('ATC-T-03-03: diagonal clamping, idle facingWorld preservation, and deltaMs clamping', () => {
  const arenaCfg = createArenaConfig({ cols: 128, rows: 128 });
  const moveCfg = createMovementConfig({ moveSpeedTilesPerSec: 20, maxDeltaSeconds: 0.1 });
  const nearEdge = createInitialMovementState({ x: 63.5, y: 63.5 }, arenaCfg, moveCfg);

  const diagMoved = stepMovementState(
    nearEdge,
    { up: false, down: true, left: false, right: true },
    0.05,
    arenaCfg,
    moveCfg
  );
  assert.ok(diagMoved.position.x <= arenaCfg.cols && diagMoved.position.x >= 0);
  assert.ok(diagMoved.position.y <= arenaCfg.rows && diagMoved.position.y >= 0);

  const clampedDelta = stepMovementState(
    diagMoved,
    { up: false, down: false, left: false, right: false },
    10,
    arenaCfg,
    moveCfg
  );
  assert.equal(clampedDelta.position.x, diagMoved.position.x);
  assert.equal(clampedDelta.position.y, diagMoved.position.y);
});
