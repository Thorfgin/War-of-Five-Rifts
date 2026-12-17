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
