import { ArenaConfig, DEFAULT_ARENA_CONFIG } from '../config/arenaConfig.js';
import { DEFAULT_MOVEMENT_CONFIG, MovementConfig } from '../config/movementConfig.js';
import { clampWorldToArena } from '../math/isometry.js';
import { GroundHitbox, WorldPoint } from '../types/core.js';
import { EnemyWaveSystemState } from './enemySystem.js';
import { ProjectileState } from './primaryWeapon.js';
import { ObjectPool } from './objectPool.js';

export interface CombatCollisionState {
  playerHp: number;
  playerMaxHp: number;
  playerInvulnRemainingSeconds: number;
  invulnRemainingSeconds: number;
  knockbackVel: WorldPoint;
  isGameOver: boolean;
  enemiesDefeated: number;
  playerHitsTaken: number;
  projectilesRecycledByHit: number;
  enemyProjectilesRecycledByHit: number;
}

export function createCombatCollisionState(playerMaxHp = 100): CombatCollisionState {
  const safeMax = Math.max(1, playerMaxHp);
  return {
    playerHp: safeMax,
    playerMaxHp: safeMax,
    playerInvulnRemainingSeconds: 0,
    invulnRemainingSeconds: 0,
    knockbackVel: { x: 0, y: 0 },
    isGameOver: false,
    enemiesDefeated: 0,
    playerHitsTaken: 0,
    projectilesRecycledByHit: 0,
    enemyProjectilesRecycledByHit: 0
  };
}

export function syncInvulnTimers(state: CombatCollisionState): void {
  const maxVal = Math.max(
    0,
    state.playerInvulnRemainingSeconds ?? 0,
    state.invulnRemainingSeconds ?? 0
  );
  state.playerInvulnRemainingSeconds = maxVal;
  state.invulnRemainingSeconds = maxVal;
}

export function enforceGameOverLock(
  collisionState: CombatCollisionState
): boolean {
  syncInvulnTimers(collisionState);
  if (collisionState.playerHp <= 0) {
    collisionState.playerHp = 0;
    collisionState.isGameOver = true;
    collisionState.knockbackVel.x = 0;
    collisionState.knockbackVel.y = 0;
  }
  return collisionState.isGameOver;
}

export function clearPoolItems<T extends { reset(): void; active?: boolean }>(
  pool: { getAllItems(): readonly T[]; releaseAll?(): void; clearActive?(): void }
): void {
  if (typeof pool.releaseAll === 'function') {
    pool.releaseAll();
    pool.clearActive?.();
    return;
  }
  for (const item of pool.getAllItems()) {
    item.reset();
    if ('active' in item) {
      (item as { active: boolean }).active = false;
    }
  }
  pool.clearActive?.();
}

export function resetRunState(
  collisionState: CombatCollisionState,
  waveState: EnemyWaveSystemState,
  playerProjectilePool?: ObjectPool<ProjectileState>,
  directorState?: {
    elapsedSeconds: number;
    cooldownRemainingSeconds: number;
    waveIndex: number;
    spawnCursor: number;
    totalSpawned: number;
  }
): void {
  collisionState.playerHp = collisionState.playerMaxHp;
  collisionState.playerInvulnRemainingSeconds = 0;
  collisionState.invulnRemainingSeconds = 0;
  collisionState.knockbackVel.x = 0;
  collisionState.knockbackVel.y = 0;
  collisionState.isGameOver = false;
  collisionState.enemiesDefeated = 0;
  collisionState.playerHitsTaken = 0;
  collisionState.projectilesRecycledByHit = 0;
  collisionState.enemyProjectilesRecycledByHit = 0;
  waveState.spawnCooldownRemainingSeconds = 0;

  clearPoolItems(waveState.enemyPool);
  clearPoolItems(waveState.enemyProjectilePool);

  if (playerProjectilePool) {
    clearPoolItems(playerProjectilePool);
  }

  if (directorState) {
    directorState.elapsedSeconds = 0;
    directorState.cooldownRemainingSeconds = 0;
    directorState.waveIndex = 0;
    directorState.spawnCursor = 0;
    directorState.totalSpawned = 0;
  }
}

export function areGroundHitboxesOverlapping(a: GroundHitbox, b: GroundHitbox): boolean {
  const dx = a.cx - b.cx;
  const dy = a.cy - b.cy;
  const rx = Math.max(0.05, a.radiusX + b.radiusX);
  const ry = Math.max(0.05, a.radiusY + b.radiusY);
  return (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) <= 1;
}

export function isSegmentOverlappingGroundHitbox(
  start: WorldPoint,
  end: WorldPoint,
  hitbox: GroundHitbox,
  extraRadiusX = 0,
  extraRadiusY = 0
): boolean {
  const rx = Math.max(0.05, hitbox.radiusX + Math.max(0, extraRadiusX));
  const ry = Math.max(0.05, hitbox.radiusY + Math.max(0, extraRadiusY));
  const sx = (start.x - hitbox.cx) / rx;
  const sy = (start.y - hitbox.cy) / ry;
  const ex = (end.x - hitbox.cx) / rx;
  const ey = (end.y - hitbox.cy) / ry;

  const vx = ex - sx;
  const vy = ey - sy;
  const lenSq = vx * vx + vy * vy;
  if (lenSq <= 1e-9) {
    return sx * sx + sy * sy <= 1;
  }
  const t = Math.max(0, Math.min(1, -(sx * vx + sy * vy) / lenSq));
  const cx = sx + vx * t;
  const cy = sy + vy * t;
  return cx * cx + cy * cy <= 1;
}

export function applyPlayerKnockback(
  playerPos: WorldPoint,
  hitbox: GroundHitbox,
  collisionState: CombatCollisionState,
  dtSeconds: number,
  arenaConfig: ArenaConfig = DEFAULT_ARENA_CONFIG,
  movementConfig: MovementConfig = DEFAULT_MOVEMENT_CONFIG
): void {
  void movementConfig;
  const safeDt = Math.max(0, dtSeconds);
  syncInvulnTimers(collisionState);
  if (collisionState.playerInvulnRemainingSeconds > 0) {
    const nextInvuln = Math.max(0, collisionState.playerInvulnRemainingSeconds - safeDt);
    collisionState.playerInvulnRemainingSeconds = nextInvuln;
    collisionState.invulnRemainingSeconds = nextInvuln;
  }

  const kx = collisionState.knockbackVel.x;
  const ky = collisionState.knockbackVel.y;
  if (Math.abs(kx) > 1e-4 || Math.abs(ky) > 1e-4) {
    const margin = 0;
    const nextPos = clampWorldToArena(
      { x: playerPos.x + kx * safeDt, y: playerPos.y + ky * safeDt },
      arenaConfig,
      margin
    );
    playerPos.x = nextPos.x;
    playerPos.y = nextPos.y;
    hitbox.cx = nextPos.x;
    hitbox.cy = nextPos.y;

    const damping = Math.exp(-12 * safeDt);
    collisionState.knockbackVel.x *= damping;
    collisionState.knockbackVel.y *= damping;
  }
}

export function applyPlayerDamageWithFeedback(
  collisionState: CombatCollisionState,
  playerPos: WorldPoint,
  sourcePos: WorldPoint,
  damage: number,
  invulnSeconds = 0.75,
  knockbackSpeed = 7.5
): boolean {
  syncInvulnTimers(collisionState);
  if (collisionState.isGameOver || collisionState.playerInvulnRemainingSeconds > 0) {
    return false;
  }
  collisionState.playerHp = Math.max(0, collisionState.playerHp - Math.max(0, damage));
  collisionState.playerHitsTaken += 1;
  const invuln = Math.max(0.1, invulnSeconds);
  collisionState.playerInvulnRemainingSeconds = invuln;
  collisionState.invulnRemainingSeconds = invuln;

  const dx = playerPos.x - sourcePos.x;
  const dy = playerPos.y - sourcePos.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 1e-4) {
    collisionState.knockbackVel.x = (dx / dist) * knockbackSpeed;
    collisionState.knockbackVel.y = (dy / dist) * knockbackSpeed;
  } else {
    collisionState.knockbackVel.x = knockbackSpeed;
    collisionState.knockbackVel.y = 0;
  }

  if (collisionState.playerHp <= 0) {
    collisionState.isGameOver = true;
  }
  return true;
}
