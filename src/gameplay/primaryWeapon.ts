import { ArenaConfig, DEFAULT_ARENA_CONFIG } from '../config/arenaConfig.js';
import { DEFAULT_MOVEMENT_CONFIG, MovementConfig } from '../config/movementConfig.js';
import {
  computeEffectiveWeaponRangeTiles,
  DEFAULT_WEAPON_CONFIG,
  WeaponConfig
} from '../config/weaponConfig.js';
import { GroundHitbox, Poolable, WorldPoint } from '../types/core.js';
import { isWithinArenaBounds } from '../math/isometry.js';
import { ObjectPool } from './objectPool.js';

export class ProjectileState implements Poolable {
  public active = false;
  public originWorld: WorldPoint = { x: 0, y: 0 };
  public worldPos: WorldPoint = { x: 0, y: 0 };
  public prevWorldPos: WorldPoint = { x: 0, y: 0 };
  public velocity: WorldPoint = { x: 0, y: 0 };
  public remainingLifeSeconds = 0;
  public maxRangeTiles = DEFAULT_WEAPON_CONFIG.baseRangeTiles;
  public traveledDistanceTiles = 0;
  public groundHitbox: GroundHitbox = {
    cx: 0,
    cy: 0,
    radiusX: DEFAULT_WEAPON_CONFIG.projectileRadiusX,
    radiusY: DEFAULT_WEAPON_CONFIG.projectileRadiusY
  };

  public reset(): void {
    this.active = false;
    this.originWorld.x = 0;
    this.originWorld.y = 0;
    this.worldPos.x = 0;
    this.worldPos.y = 0;
    this.prevWorldPos.x = 0;
    this.prevWorldPos.y = 0;
    this.velocity.x = 0;
    this.velocity.y = 0;
    this.remainingLifeSeconds = 0;
    this.maxRangeTiles = DEFAULT_WEAPON_CONFIG.baseRangeTiles;
    this.traveledDistanceTiles = 0;
    this.groundHitbox.cx = 0;
    this.groundHitbox.cy = 0;
    this.groundHitbox.radiusX = DEFAULT_WEAPON_CONFIG.projectileRadiusX;
    this.groundHitbox.radiusY = DEFAULT_WEAPON_CONFIG.projectileRadiusY;
  }
}

export interface PrimaryWeaponState {
  cooldownRemainingSeconds: number;
  aimDirection: WorldPoint;
  pool: ObjectPool<ProjectileState>;
}

export function computeAimVectorFromWorld(
  originWorld: WorldPoint,
  targetWorld: WorldPoint,
  fallbackDirection: WorldPoint = { x: 1, y: 0 }
): WorldPoint {
  const dx = targetWorld.x - originWorld.x;
  const dy = targetWorld.y - originWorld.y;
  const mag = Math.hypot(dx, dy);

  if (mag < 1e-6) {
    const fMag = Math.hypot(fallbackDirection.x, fallbackDirection.y);
    if (fMag < 1e-6) {
      return { x: 1, y: 0 };
    }
    return {
      x: fallbackDirection.x / fMag,
      y: fallbackDirection.y / fMag
    };
  }

  return {
    x: dx / mag,
    y: dy / mag
  };
}

export function createPrimaryWeaponState(
  weaponConfig: WeaponConfig = DEFAULT_WEAPON_CONFIG
): PrimaryWeaponState {
  const pool = new ObjectPool<ProjectileState>(
    weaponConfig.poolCapacity,
    () => new ProjectileState()
  );
  return {
    cooldownRemainingSeconds: 0,
    aimDirection: { x: 1, y: 0 },
    pool
  };
}

export function stepPrimaryWeapon(
  weapon: PrimaryWeaponState,
  originWorld: WorldPoint,
  targetWorld: WorldPoint,
  fireRequested: boolean,
  deltaSeconds: number,
  weaponConfig: WeaponConfig = DEFAULT_WEAPON_CONFIG,
  movementConfig: MovementConfig = DEFAULT_MOVEMENT_CONFIG,
  sightRadiusTiles?: number
): boolean {
  const clampedDt = Math.min(
    movementConfig.maxDeltaSeconds,
    Math.max(0, deltaSeconds)
  );

  weapon.aimDirection = computeAimVectorFromWorld(
    originWorld,
    targetWorld,
    weapon.aimDirection
  );

  if (weapon.cooldownRemainingSeconds > 0) {
    weapon.cooldownRemainingSeconds = Math.max(
      0,
      weapon.cooldownRemainingSeconds - clampedDt
    );
  }

  if (!fireRequested || weapon.cooldownRemainingSeconds > 0) {
    return false;
  }

  const slot = weapon.pool.acquire();
  if (!slot) {
    return false;
  }

  const effectiveRangeTiles = computeEffectiveWeaponRangeTiles(weaponConfig, sightRadiusTiles);

  slot.originWorld.x = originWorld.x;
  slot.originWorld.y = originWorld.y;
  slot.worldPos.x = originWorld.x;
  slot.worldPos.y = originWorld.y;
  slot.prevWorldPos.x = originWorld.x;
  slot.prevWorldPos.y = originWorld.y;
  slot.velocity.x = weapon.aimDirection.x * weaponConfig.projectileSpeedWorldPerSec;
  slot.velocity.y = weapon.aimDirection.y * weaponConfig.projectileSpeedWorldPerSec;
  slot.remainingLifeSeconds = weaponConfig.projectileLifetimeSeconds;
  slot.maxRangeTiles = effectiveRangeTiles;
  slot.traveledDistanceTiles = 0;
  slot.groundHitbox.cx = slot.worldPos.x;
  slot.groundHitbox.cy = slot.worldPos.y;
  slot.groundHitbox.radiusX = weaponConfig.projectileRadiusX;
  slot.groundHitbox.radiusY = weaponConfig.projectileRadiusY;

  weapon.cooldownRemainingSeconds = weaponConfig.fireCooldownSeconds;
  return true;
}

export interface ProjectileStepOptions {
  readonly playerWorld?: WorldPoint;
  readonly circleRadiusTiles?: number;
  /**
   * Optional 2:1 isometric ellipse radii in tile units (radiusX along iso-X, radiusY along iso-Y).
   * When provided, boundary checks match the rendered isometric ellipse around playerWorld.
   */
  readonly isoEllipseRadiusTiles?: {
    readonly rx: number;
    readonly ry: number;
  };
  /**
   * @deprecated Prefer isoEllipseRadiusTiles for 2:1 isometric rendering.
   */
  readonly isoAspectRatio?: number;
}

export function isOutsidePlayerCircle(
  projectileWorld: WorldPoint,
  playerWorld: WorldPoint,
  circleRadiusTiles: number,
  isoAspectRatioOrEllipse?: number | { readonly rx: number; readonly ry: number }
): boolean {
  const dx = projectileWorld.x - playerWorld.x;
  const dy = projectileWorld.y - playerWorld.y;

  if (typeof isoAspectRatioOrEllipse === 'object' && isoAspectRatioOrEllipse !== null) {
    const rx = Math.max(1e-6, isoAspectRatioOrEllipse.rx);
    const ry = Math.max(1e-6, isoAspectRatioOrEllipse.ry);
    const normX = dx / rx;
    const normY = dy / ry;
    return normX * normX + normY * normY >= 1;
  }

  const ratio =
    typeof isoAspectRatioOrEllipse === 'number' && isoAspectRatioOrEllipse > 0
      ? isoAspectRatioOrEllipse
      : 1;
  return Math.hypot(dx, dy * ratio) >= circleRadiusTiles;
}

export function stepProjectiles(
  pool: ObjectPool<ProjectileState>,
  deltaSeconds: number,
  arenaConfig: ArenaConfig = DEFAULT_ARENA_CONFIG,
  movementConfig: MovementConfig = DEFAULT_MOVEMENT_CONFIG,
  options?: ProjectileStepOptions
): number {
  const clampedDt = Math.min(
    movementConfig.maxDeltaSeconds,
    Math.max(0, deltaSeconds)
  );

  const playerWorld = options?.playerWorld;
  const circleRadiusTiles =
    typeof options?.circleRadiusTiles === 'number' && options.circleRadiusTiles > 0
      ? options.circleRadiusTiles
      : undefined;
  const ellipse = options?.isoEllipseRadiusTiles;
  const isoAspectRatio =
    typeof options?.isoAspectRatio === 'number' && options.isoAspectRatio > 0
      ? options.isoAspectRatio
      : 1;

  let activeAfterStep = 0;
  const items = pool.getAllItems();

  for (let i = 0; i < items.length; i++) {
    const p = items[i];
    if (!p.active) {
      continue;
    }

    p.remainingLifeSeconds -= clampedDt;
    if (p.remainingLifeSeconds <= 0) {
      pool.release(p);
      continue;
    }

    p.prevWorldPos.x = p.worldPos.x;
    p.prevWorldPos.y = p.worldPos.y;

    const stepDx = p.velocity.x * clampedDt;
    const stepDy = p.velocity.y * clampedDt;
    const stepDist = Math.hypot(stepDx, stepDy);

    const useCircleBounds = Boolean(playerWorld && (ellipse || circleRadiusTiles !== undefined));
    if (!useCircleBounds) {
      const remainingRange = Math.max(0, p.maxRangeTiles - p.traveledDistanceTiles);
      if (remainingRange <= 1e-6) {
        pool.release(p);
        continue;
      }
      if (stepDist >= remainingRange && stepDist > 1e-6) {
        const ratio = remainingRange / stepDist;
        p.worldPos.x += stepDx * ratio;
        p.worldPos.y += stepDy * ratio;
        p.traveledDistanceTiles = p.maxRangeTiles;
        p.groundHitbox.cx = p.worldPos.x;
        p.groundHitbox.cy = p.worldPos.y;
        pool.release(p);
        continue;
      }
    }

    p.worldPos.x += stepDx;
    p.worldPos.y += stepDy;
    p.traveledDistanceTiles += stepDist;

    if (!isWithinArenaBounds(p.worldPos, arenaConfig)) {
      pool.release(p);
      continue;
    }

    if (useCircleBounds && playerWorld) {
      const boundsSpec = ellipse ?? circleRadiusTiles ?? 0;
      if (isOutsidePlayerCircle(p.worldPos, playerWorld, circleRadiusTiles ?? 0, boundsSpec)) {
        pool.release(p);
        continue;
      }
    }

    p.groundHitbox.cx = p.worldPos.x;
    p.groundHitbox.cy = p.worldPos.y;
    activeAfterStep += 1;
  }

  return activeAfterStep;
}
