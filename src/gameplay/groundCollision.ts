import { GroundHitbox, WorldPoint } from '../types/core.js';

/**
 * Checks overlap between two ground-plane hitboxes using normalized elliptical
 * distance around their feet/ground coordinates (never sprite bounding boxes).
 */
export function areGroundHitboxesOverlapping(a: GroundHitbox, b: GroundHitbox): boolean {
  const rx = Math.max(0.01, a.radiusX + b.radiusX);
  const ry = Math.max(0.01, a.radiusY + b.radiusY);
  const nx = (a.cx - b.cx) / rx;
  const ny = (a.cy - b.cy) / ry;
  return nx * nx + ny * ny <= 1;
}

/**
 * Swept segment-vs-ellipse check in normalized ground-plane coordinates.
 * Prevents fast projectiles from tunneling past enemy groundHitboxes between frames
 * while preserving exact ground-plane (cx, cy, radiusX, radiusY) semantics.
 */
export function isSegmentOverlappingGroundHitbox(
  start: WorldPoint,
  end: WorldPoint,
  target: GroundHitbox,
  extraRadiusX = 0,
  extraRadiusY = 0
): boolean {
  const rx = Math.max(0.01, target.radiusX + extraRadiusX);
  const ry = Math.max(0.01, target.radiusY + extraRadiusY);

  const ax = (start.x - target.cx) / rx;
  const ay = (start.y - target.cy) / ry;
  const bx = (end.x - target.cx) / rx;
  const by = (end.y - target.cy) / ry;

  // Check endpoints first
  if (ax * ax + ay * ay <= 1 || bx * bx + by * by <= 1) {
    return true;
  }

  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 1e-12) {
    return false;
  }

  // Closest point parameter t in [0, 1] on segment AB to unit circle center (0, 0)
  const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / lenSq));
  const closestX = ax + t * dx;
  const closestY = ay + t * dy;

  return closestX * closestX + closestY * closestY <= 1;
}

export interface CombatCollisionState {
  playerHp: number;
  playerInvulnRemainingSeconds: number;
  enemiesDefeated: number;
  playerHitsTaken: number;
}

export function createCombatCollisionState(initialHp = 100): CombatCollisionState {
  return {
    playerHp: initialHp,
    playerInvulnRemainingSeconds: 0,
    enemiesDefeated: 0,
    playerHitsTaken: 0
  };
}
