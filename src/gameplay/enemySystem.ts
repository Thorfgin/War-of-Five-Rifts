import { ArenaConfig, DEFAULT_ARENA_CONFIG } from '../config/arenaConfig.js';
import { DEFAULT_ENEMY_CONFIG, EnemyArchetype, EnemyConfig } from '../config/enemyConfig.js';
import { DEFAULT_MOVEMENT_CONFIG, MovementConfig } from '../config/movementConfig.js';
import { GroundHitbox, Poolable, WorldPoint } from '../types/core.js';
import { clampWorldToArena, isWithinArenaBounds } from '../math/isometry.js';
import { ObjectPool } from './objectPool.js';
import { computeAimVectorFromWorld, ProjectileState } from './primaryWeapon.js';
import {
  areGroundHitboxesOverlapping,
  CombatCollisionState,
  isSegmentOverlappingGroundHitbox
} from './groundCollision.js';

export class EnemyState implements Poolable {
  public active = false;
  public archetype: EnemyArchetype = 'runner';
  public worldPos: WorldPoint = { x: 0, y: 0 };
  public velocity: WorldPoint = { x: 0, y: 0 };
  public hp = 0;
  public attackCooldownRemainingSeconds = 0;
  public groundHitbox: GroundHitbox = {
    cx: 0,
    cy: 0,
    radiusX: DEFAULT_ENEMY_CONFIG.runnerRadiusX,
    radiusY: DEFAULT_ENEMY_CONFIG.runnerRadiusY
  };

  public reset(): void {
    this.active = false;
    this.archetype = 'runner';
    this.worldPos.x = 0;
    this.worldPos.y = 0;
    this.velocity.x = 0;
    this.velocity.y = 0;
    this.hp = 0;
    this.attackCooldownRemainingSeconds = 0;
    this.groundHitbox.cx = 0;
    this.groundHitbox.cy = 0;
    this.groundHitbox.radiusX = DEFAULT_ENEMY_CONFIG.runnerRadiusX;
    this.groundHitbox.radiusY = DEFAULT_ENEMY_CONFIG.runnerRadiusY;
  }
}

export class EnemyProjectileState implements Poolable {
  public active = false;
  public worldPos: WorldPoint = { x: 0, y: 0 };
  public prevWorldPos: WorldPoint = { x: 0, y: 0 };
  public velocity: WorldPoint = { x: 0, y: 0 };
  public remainingLifeSeconds = 0;
  public maxLifeSeconds = 0;
  public groundHitbox: GroundHitbox = {
    cx: 0,
    cy: 0,
    radiusX: DEFAULT_ENEMY_CONFIG.enemyProjectileRadiusX,
    radiusY: DEFAULT_ENEMY_CONFIG.enemyProjectileRadiusY
  };

  public reset(): void {
    this.active = false;
    this.worldPos.x = 0;
    this.worldPos.y = 0;
    this.prevWorldPos.x = 0;
    this.prevWorldPos.y = 0;
    this.velocity.x = 0;
    this.velocity.y = 0;
    this.remainingLifeSeconds = 0;
    this.maxLifeSeconds = 0;
    this.groundHitbox.cx = 0;
    this.groundHitbox.cy = 0;
    this.groundHitbox.radiusX = DEFAULT_ENEMY_CONFIG.enemyProjectileRadiusX;
    this.groundHitbox.radiusY = DEFAULT_ENEMY_CONFIG.enemyProjectileRadiusY;
  }
}

export interface EnemyWaveSystemState {
  enemyPool: ObjectPool<EnemyState>;
  enemyProjectilePool: ObjectPool<EnemyProjectileState>;
  spawnCooldownRemainingSeconds: number;
}

export function createEnemyWaveSystemState(
  config: EnemyConfig = DEFAULT_ENEMY_CONFIG
): EnemyWaveSystemState {
  return {
    enemyPool: new ObjectPool<EnemyState>(config.enemyPoolCapacity, () => new EnemyState()),
    enemyProjectilePool: new ObjectPool<EnemyProjectileState>(
      config.enemyProjectilePoolCapacity,
      () => new EnemyProjectileState()
    ),
    spawnCooldownRemainingSeconds: 0
  };
}

export function spawnEnemy(
  wave: EnemyWaveSystemState,
  archetype: EnemyArchetype,
  spawnWorld: WorldPoint,
  arenaConfig: ArenaConfig = DEFAULT_ARENA_CONFIG,
  config: EnemyConfig = DEFAULT_ENEMY_CONFIG
): EnemyState | null {
  const slot = wave.enemyPool.acquire();
  if (!slot) {
    return null;
  }

  const clamped = clampWorldToArena(spawnWorld, arenaConfig);
  slot.archetype = archetype;
  slot.worldPos.x = clamped.x;
  slot.worldPos.y = clamped.y;
  slot.velocity.x = 0;
  slot.velocity.y = 0;

  if (archetype === 'skirmisher') {
    slot.hp = config.skirmisherMaxHp;
    slot.attackCooldownRemainingSeconds = config.skirmisherAttackCooldownSeconds * 0.5;
    slot.groundHitbox.radiusX = config.skirmisherRadiusX;
    slot.groundHitbox.radiusY = config.skirmisherRadiusY;
  } else {
    slot.hp = config.runnerMaxHp;
    slot.attackCooldownRemainingSeconds = 0;
    slot.groundHitbox.radiusX = config.runnerRadiusX;
    slot.groundHitbox.radiusY = config.runnerRadiusY;
  }

  slot.groundHitbox.cx = slot.worldPos.x;
  slot.groundHitbox.cy = slot.worldPos.y;
  return slot;
}

export function stepEnemies(
  wave: EnemyWaveSystemState,
  playerWorld: WorldPoint,
  deltaSeconds: number,
  arenaConfig: ArenaConfig = DEFAULT_ARENA_CONFIG,
  config: EnemyConfig = DEFAULT_ENEMY_CONFIG,
  movementConfig: MovementConfig = DEFAULT_MOVEMENT_CONFIG
): number {
  const clampedDt = Math.min(
    movementConfig.maxDeltaSeconds,
    Math.max(0, deltaSeconds)
  );

  let activeEnemies = 0;
  const enemies = wave.enemyPool.getAllItems();

  for (let i = 0; i < enemies.length; i++) {
    const enemy = enemies[i];
    if (!enemy.active) {
      continue;
    }

    const dir = computeAimVectorFromWorld(enemy.worldPos, playerWorld, { x: 1, y: 0 });
    const isSkirmisher = enemy.archetype === 'skirmisher';
    const speed = isSkirmisher ? config.skirmisherSpeedWorldPerSec : config.runnerSpeedWorldPerSec;

    enemy.velocity.x = dir.x * speed;
    enemy.velocity.y = dir.y * speed;

    const nextPos = clampWorldToArena(
      {
        x: enemy.worldPos.x + enemy.velocity.x * clampedDt,
        y: enemy.worldPos.y + enemy.velocity.y * clampedDt
      },
      arenaConfig
    );

    enemy.worldPos.x = nextPos.x;
    enemy.worldPos.y = nextPos.y;
    enemy.groundHitbox.cx = nextPos.x;
    enemy.groundHitbox.cy = nextPos.y;

    if (isSkirmisher) {
      const dxToPlayer = playerWorld.x - enemy.worldPos.x;
      const dyToPlayer = playerWorld.y - enemy.worldPos.y;
      const distToPlayer = Math.hypot(dxToPlayer, dyToPlayer);
      const attackRange =
        typeof config.skirmisherAttackRangeWorld === 'number' &&
        Number.isFinite(config.skirmisherAttackRangeWorld)
          ? config.skirmisherAttackRangeWorld
          : 11.5;

      if (enemy.attackCooldownRemainingSeconds > 0) {
        enemy.attackCooldownRemainingSeconds = Math.max(
          0,
          enemy.attackCooldownRemainingSeconds - clampedDt
        );
      }
      if (distToPlayer <= attackRange && enemy.attackCooldownRemainingSeconds <= 0) {
        const baseAngle = Math.atan2(dir.y, dir.x);
        const count =
          typeof config.radialProjectileCount === 'number' &&
          Number.isFinite(config.radialProjectileCount)
            ? config.radialProjectileCount
            : 1;
        fireRadialPattern(
          wave,
          enemy.worldPos,
          baseAngle,
          count,
          config,
          arenaConfig
        );
        enemy.attackCooldownRemainingSeconds = config.skirmisherAttackCooldownSeconds;
      }
    }

    activeEnemies += 1;
  }

  return activeEnemies;
}

export function stepEnemyProjectiles(
  pool: ObjectPool<EnemyProjectileState>,
  deltaSeconds: number,
  arenaConfig: ArenaConfig = DEFAULT_ARENA_CONFIG,
  movementConfig: MovementConfig = DEFAULT_MOVEMENT_CONFIG
): number {
  const clampedDt = Math.min(
    movementConfig.maxDeltaSeconds,
    Math.max(0, deltaSeconds)
  );

  let activeCount = 0;
  const items = pool.getAllItems();

  for (let i = 0; i < items.length; i++) {
    const p = items[i];
    if (!p.active) {
      continue;
    }

    const LIFE_EPSILON_SECONDS = 1e-9;
    p.remainingLifeSeconds -= clampedDt;
    if (p.remainingLifeSeconds <= LIFE_EPSILON_SECONDS) {
      p.remainingLifeSeconds = 0;
      pool.release(p);
      continue;
    }

    p.prevWorldPos.x = p.worldPos.x;
    p.prevWorldPos.y = p.worldPos.y;
    p.worldPos.x += p.velocity.x * clampedDt;
    p.worldPos.y += p.velocity.y * clampedDt;

    if (!isWithinArenaBounds(p.worldPos, arenaConfig)) {
      pool.release(p);
      continue;
    }

    p.groundHitbox.cx = p.worldPos.x;
    p.groundHitbox.cy = p.worldPos.y;
    activeCount += 1;
  }

  return activeCount;
}

export function resolveCombatGroundCollisions(
  playerGroundHitbox: GroundHitbox,
  playerProjectilePool: ObjectPool<ProjectileState>,
  wave: EnemyWaveSystemState,
  collisionState: CombatCollisionState,
  deltaSeconds: number,
  projectileDamage = 15,
  enemyContactDamage = 10,
  enemyProjectileDamage = 12,
  config: EnemyConfig = DEFAULT_ENEMY_CONFIG,
  movementConfig: MovementConfig = DEFAULT_MOVEMENT_CONFIG
): CombatCollisionState {
  const clampedDt = Math.min(
    movementConfig.maxDeltaSeconds,
    Math.max(0, deltaSeconds)
  );

  const nextInvuln = Math.max(0, collisionState.playerInvulnRemainingSeconds - clampedDt);
  let nextHp = collisionState.playerHp;
  let nextDefeated = collisionState.enemiesDefeated;
  let nextHitsTaken = collisionState.playerHitsTaken;

  const playerShots = playerProjectilePool.getAllItems();
  const enemies = wave.enemyPool.getAllItems();

  // 1. Swept player projectile trajectory vs enemy groundHitbox (prevents tunneling at high speed)
  for (let i = 0; i < playerShots.length; i++) {
    const shot = playerShots[i];
    if (!shot.active) {
      continue;
    }

    for (let j = 0; j < enemies.length; j++) {
      const enemy = enemies[j];
      if (!enemy.active) {
        continue;
      }

      const hit =
        areGroundHitboxesOverlapping(shot.groundHitbox, enemy.groundHitbox) ||
        isSegmentOverlappingGroundHitbox(
          shot.prevWorldPos,
          shot.worldPos,
          enemy.groundHitbox,
          shot.groundHitbox.radiusX,
          shot.groundHitbox.radiusY
        );

      if (hit) {
        playerProjectilePool.release(shot);
        enemy.hp -= projectileDamage;
        if (enemy.hp <= 0) {
          wave.enemyPool.release(enemy);
          nextDefeated += 1;
        }
        break;
      }
    }
  }

  // 2. Enemy groundHitbox & swept enemy projectiles vs player feet groundHitbox
  let invulnRemaining = nextInvuln;

  if (invulnRemaining <= 0) {
    for (let j = 0; j < enemies.length; j++) {
      const enemy = enemies[j];
      if (!enemy.active) {
        continue;
      }
      if (areGroundHitboxesOverlapping(playerGroundHitbox, enemy.groundHitbox)) {
        nextHp = Math.max(0, nextHp - enemyContactDamage);
        nextHitsTaken += 1;
        invulnRemaining = config.playerHitInvulnSeconds;
        break;
      }
    }
  }

  if (invulnRemaining <= 0) {
    const enemyShots = wave.enemyProjectilePool.getAllItems();
    for (let k = 0; k < enemyShots.length; k++) {
      const eShot = enemyShots[k];
      if (!eShot.active) {
        continue;
      }
      const hitPlayer =
        areGroundHitboxesOverlapping(playerGroundHitbox, eShot.groundHitbox) ||
        isSegmentOverlappingGroundHitbox(
          eShot.prevWorldPos,
          eShot.worldPos,
          playerGroundHitbox,
          eShot.groundHitbox.radiusX,
          eShot.groundHitbox.radiusY
        );
      if (hitPlayer) {
        wave.enemyProjectilePool.release(eShot);
        nextHp = Math.max(0, nextHp - enemyProjectileDamage);
        nextHitsTaken += 1;
        invulnRemaining = config.playerHitInvulnSeconds;
        break;
      }
    }
  }

  return {
    ...collisionState,
    playerHp: nextHp,
    playerInvulnRemainingSeconds: invulnRemaining,
    invulnRemainingSeconds: invulnRemaining,
    enemiesDefeated: nextDefeated,
    playerHitsTaken: nextHitsTaken
  };
}

export function computeEnemyProjectileFadeAlpha(
  remainingLifeSeconds: number,
  maxLifeSeconds: number
): number {
  if (maxLifeSeconds <= 0) {
    return 1;
  }
  const ratio = Math.max(0, Math.min(1, remainingLifeSeconds / maxLifeSeconds));
  const fadeWindow = 0.25;
  if (ratio >= fadeWindow) {
    return 1;
  }
  return Math.max(0.15, ratio / fadeWindow);
}

export function fireRadialPattern(
  wave: EnemyWaveSystemState,
  origin: WorldPoint,
  baseAngleRad: number,
  projectileCount: number,
  config: EnemyConfig = DEFAULT_ENEMY_CONFIG,
  arenaConfig: ArenaConfig = DEFAULT_ARENA_CONFIG
): number {
  if (arenaConfig.cols <= 0 || arenaConfig.rows <= 0) {
    return 0;
  }
  const count = Math.max(1, Math.floor(projectileCount));
  const spread =
    typeof config.radialSpreadRadians === 'number' && Number.isFinite(config.radialSpreadRadians)
      ? config.radialSpreadRadians
      : Math.PI * 2;
  const isFullCircle = Math.abs(Math.abs(spread) - Math.PI * 2) <= 1e-6;
  const step = isFullCircle || count === 1 ? spread / count : spread / (count - 1);
  let spawned = 0;
  for (let i = 0; i < count; i++) {
    const slot = wave.enemyProjectilePool.acquire();
    if (!slot) {
      break;
    }
    const angle = baseAngleRad + step * i;
    slot.worldPos.x = origin.x;
    slot.worldPos.y = origin.y;
    slot.prevWorldPos.x = origin.x;
    slot.prevWorldPos.y = origin.y;
    slot.velocity.x = Math.cos(angle) * config.enemyProjectileSpeedWorldPerSec;
    slot.velocity.y = Math.sin(angle) * config.enemyProjectileSpeedWorldPerSec;
    slot.remainingLifeSeconds = config.enemyProjectileLifetimeSeconds;
    slot.maxLifeSeconds = config.enemyProjectileLifetimeSeconds;
    slot.groundHitbox.cx = origin.x;
    slot.groundHitbox.cy = origin.y;
    slot.groundHitbox.radiusX = config.enemyProjectileRadiusX;
    slot.groundHitbox.radiusY = config.enemyProjectileRadiusY;
    spawned += 1;
  }
  return spawned;
}
