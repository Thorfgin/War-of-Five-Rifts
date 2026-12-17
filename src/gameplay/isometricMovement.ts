import { ArenaConfig, DEFAULT_ARENA_CONFIG } from '../config/arenaConfig.js';
import { DEFAULT_MOVEMENT_CONFIG, MovementConfig } from '../config/movementConfig.js';
import { GroundHitbox, WorldPoint } from '../types/core.js';
import { clampWorldToArena } from '../math/isometry.js';

export interface WasdInputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}

export interface MovementState {
  position: WorldPoint;
  velocity: WorldPoint;
  facingWorld: WorldPoint;
  groundHitbox: GroundHitbox;
}

export function computeIsometricMoveVector(input: WasdInputState): WorldPoint {
  const sx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const sy = (input.down ? 1 : 0) - (input.up ? 1 : 0);

  if (sx === 0 && sy === 0) {
    return { x: 0, y: 0 };
  }

  const rawX = sx + sy;
  const rawY = sy - sx;
  const magnitude = Math.hypot(rawX, rawY);

  if (magnitude === 0) {
    return { x: 0, y: 0 };
  }

  return {
    x: rawX / magnitude,
    y: rawY / magnitude
  };
}

export function createGroundHitbox(
  position: WorldPoint,
  config: MovementConfig = DEFAULT_MOVEMENT_CONFIG
): GroundHitbox {
  return {
    cx: position.x,
    cy: position.y,
    radiusX: config.groundHitboxRadiusX,
    radiusY: config.groundHitboxRadiusY
  };
}

export function createInitialMovementState(
  startPosition: WorldPoint,
  arenaConfig: ArenaConfig = DEFAULT_ARENA_CONFIG,
  movementConfig: MovementConfig = DEFAULT_MOVEMENT_CONFIG
): MovementState {
  const clamped = clampWorldToArena(startPosition, arenaConfig);
  return {
    position: clamped,
    velocity: { x: 0, y: 0 },
    facingWorld: { x: 1, y: 0 },
    groundHitbox: createGroundHitbox(clamped, movementConfig)
  };
}

export function stepMovementState(
  state: MovementState,
  input: WasdInputState,
  deltaSeconds: number,
  arenaConfig: ArenaConfig = DEFAULT_ARENA_CONFIG,
  movementConfig: MovementConfig = DEFAULT_MOVEMENT_CONFIG
): MovementState {
  const clampedDt = Math.min(
    movementConfig.maxDeltaSeconds,
    Math.max(0, deltaSeconds)
  );
  const dir = computeIsometricMoveVector(input);
  const isMoving = dir.x !== 0 || dir.y !== 0;

  const velocity: WorldPoint = {
    x: dir.x * movementConfig.moveSpeedWorldPerSec,
    y: dir.y * movementConfig.moveSpeedWorldPerSec
  };

  const nextPos = clampWorldToArena(
    {
      x: state.position.x + velocity.x * clampedDt,
      y: state.position.y + velocity.y * clampedDt
    },
    arenaConfig
  );

  const facingWorld = isMoving ? dir : { ...state.facingWorld };

  return {
    position: nextPos,
    velocity,
    facingWorld,
    groundHitbox: createGroundHitbox(nextPos, movementConfig)
  };
}
