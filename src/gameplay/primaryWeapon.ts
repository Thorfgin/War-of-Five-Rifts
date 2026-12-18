import { ArenaConfig, DEFAULT_ARENA_CONFIG } from '../config/arenaConfig.js';
import { DEFAULT_MOVEMENT_CONFIG, MovementConfig } from '../config/movementConfig.js';
import {
  computeEffectiveWeaponRangeTiles,
  DEFAULT_WEAPON_CONFIG,
  RangeMode,
  WeaponConfig
} from '../config/weaponConfig.js';
import { GroundHitbox, Poolable, WorldPoint } from '../types/core.js';
import { isWithinArenaBounds } from '../math/isometry.js';
import { ObjectPool } from './objectPool.js';
import {
  computeIsoSightEllipseExitT,
  createIsoSightEllipseSpec,
  isInsideIsoSightEllipse,
  isMovingAwayFromEllipseCenter
} from './isoSightEllipse.js';

export const CIRCLE_CLIP_MARGIN_FACTOR = 1.045;

export interface IsoEllipseRadii {
  readonly rx: number;
  readonly ry: number;
}

export interface RangeContract {
  readonly mode: RangeMode;
  readonly playerWorld?: WorldPoint;
  readonly circleRadiusTiles?: number;
  readonly isoEllipseRadiusTiles?: IsoEllipseRadii;
}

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

/**
 * Computes 2:1 isometric ellipse radii in tile units matching the rendered FoW circle.
 */
export function computeIsoEllipseRadiiFromArena(
  rangeTiles: number,
  arenaConfig: ArenaConfig = DEFAULT_ARENA_CONFIG
): IsoEllipseRadii {
  const safeRange = Math.max(0.5, rangeTiles);
  const ratio = Math.max(1, arenaConfig.tileWidth / Math.max(1, arenaConfig.tileHeight));
  const invSqrt2 = 1 / Math.SQRT2;
  return {
    rx: safeRange * invSqrt2 * ratio,
    ry: safeRange * invSqrt2
  };
}

export function scaleIsoEllipseRadii(
  radii: IsoEllipseRadii,
  factor: number = CIRCLE_CLIP_MARGIN_FACTOR
): IsoEllipseRadii {
  const safeFactor = Number.isFinite(factor) && factor > 0 ? factor : 1;
  return {
    rx: radii.rx * safeFactor,
    ry: radii.ry * safeFactor
  };
}

export function isOutsidePlayerCircle(
  projectileWorld: WorldPoint,
  playerWorld: WorldPoint,
  circleRadiusTiles: number,
  isoAspectRatioOrEllipse?: number | IsoEllipseRadii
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

export function computeEllipseExitHitT(
  start: WorldPoint,
  end: WorldPoint,
  center: WorldPoint,
  radii: IsoEllipseRadii
): number | null {
  const rx = Math.max(1e-6, radii.rx);
  const ry = Math.max(1e-6, radii.ry);

  const sx = (start.x - center.x) / rx;
  const sy = (start.y - center.y) / ry;
  const ex = (end.x - center.x) / rx;
  const ey = (end.y - center.y) / ry;

  const sNorm2 = sx * sx + sy * sy;
  const eNorm2 = ex * ex + ey * ey;

  if (sNorm2 >= 1) {
    return 0;
  }
  if (eNorm2 < 1) {
    return null;
  }

  const dx = ex - sx;
  const dy = ey - sy;
  const a = dx * dx + dy * dy;
  if (a <= 1e-12) {
    return 1;
  }

  const b = 2 * (sx * dx + sy * dy);
  const c = sNorm2 - 1;
  const disc = Math.max(0, b * b - 4 * a * c);
  const t = (-b + Math.sqrt(disc)) / (2 * a);
  return Math.max(0, Math.min(1, t));
}

/**
 * Checks whether a projectile's displacement vector (velocity) moves away from
 * the player's current center while already outside the sight ellipse.
 */
function isMovingAwayFromPlayer(
  worldPos: WorldPoint,
  velocity: WorldPoint,
  playerWorld: WorldPoint
): boolean {
  const rx = worldPos.x - playerWorld.x;
  const ry = worldPos.y - playerWorld.y;
  return rx * velocity.x + ry * velocity.y > 0;
}

export interface ProjectileStepOptions {
  readonly playerWorld?: WorldPoint;
  readonly circleRadiusTiles?: number;
  readonly isoEllipseRadiusTiles?: IsoEllipseRadii;
  readonly fogRadiusTiles?: number;
  readonly rangeMode?: RangeMode;
  readonly isoAspectRatio?: number;
  readonly clipMarginFactor?: number;
}


/**
 * Computes the normalized rotated-isometric ellipse metric (d^2) for a point
 * relative to `center`, aligned with the 2:1 isometric axes:
 *   u = (dx - dy) * 0.5   (screen-X axis)
 *   v = (dx + dy) * 0.5   (screen-Y axis)
 * In 2:1 isometry, a circular sight radius R in world space renders as an
 * axis-aligned screen ellipse with aspect ratio (tileWidth / tileHeight) = 2:1.
 */
function isoEllipseNormSq(
  point: WorldPoint,
  center: WorldPoint,
  radiusTiles: number,
  arenaConfig: ArenaConfig
): number {
  const safeR = Math.max(1e-6, radiusTiles);
  const ratio = Math.max(1, arenaConfig.tileWidth / Math.max(1, arenaConfig.tileHeight));
  const dx = point.x - center.x;
  const dy = point.y - center.y;
  // Screen-space projected offsets (in half-tile units)
  const sx = (dx - dy) / ratio;
  const sy = dx + dy;
  // Scale so that (dx=R, dy=0) and (dx=0, dy=R) match the sight radius
  const denom = safeR * safeR;
  return (sx * sx + sy * sy) / denom;
}

/**
 * Exact bisection exit parameter t in [0, 1] along segment [start, end]
 * for the rotated 2:1 isometric FoW ellipse centered at `center`.
 */
function computeIsoEllipseExitT(
  start: WorldPoint,
  end: WorldPoint,
  center: WorldPoint,
  radiusTiles: number,
  arenaConfig: ArenaConfig
): number | null {
  const sNorm = isoEllipseNormSq(start, center, radiusTiles, arenaConfig);
  const eNorm = isoEllipseNormSq(end, center, radiusTiles, arenaConfig);
  if (sNorm >= 1) {
    return 0;
  }
  if (eNorm < 1) {
    return null;
  }
  let lo = 0;
  let hi = 1;
  for (let iter = 0; iter < 16; iter++) {
    const mid = 0.5 * (lo + hi);
    const mx = start.x + (end.x - start.x) * mid;
    const my = start.y + (end.y - start.y) * mid;
    if (isoEllipseNormSq({ x: mx, y: my }, center, radiusTiles, arenaConfig) >= 1) {
      hi = mid;
    } else {
      lo = mid;
    }
  }
  return hi;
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

  const mode: RangeMode = options?.rangeMode ?? DEFAULT_WEAPON_CONFIG.rangeMode;
  const playerWorld = options?.playerWorld;
  const clipMarginFactor =
    typeof options?.clipMarginFactor === 'number' && options.clipMarginFactor > 0
      ? options.clipMarginFactor
      : CIRCLE_CLIP_MARGIN_FACTOR;
  const circleRadiusTiles =
    typeof options?.circleRadiusTiles === 'number' && options.circleRadiusTiles > 0
      ? options.circleRadiusTiles
      : undefined;
  const fogRadiusTiles =
    typeof options?.fogRadiusTiles === 'number' && options.fogRadiusTiles > 0
      ? options.fogRadiusTiles
      : undefined;
  const baseEllipse: IsoEllipseRadii | undefined =
    options?.isoEllipseRadiusTiles ??
    (circleRadiusTiles !== undefined
      ? computeIsoEllipseRadiiFromArena(circleRadiusTiles, arenaConfig)
      : undefined);

  const expectedScaledRx =
    circleRadiusTiles !== undefined
      ? computeIsoEllipseRadiiFromArena(circleRadiusTiles * clipMarginFactor, arenaConfig).rx
      : undefined;
  const isAlreadyScaled =
    baseEllipse !== undefined &&
    expectedScaledRx !== undefined &&
    Math.abs(baseEllipse.rx - expectedScaledRx) < 1e-4;

  const effectiveClipEllipse: IsoEllipseRadii | undefined = baseEllipse
    ? isAlreadyScaled
      ? baseEllipse
      : scaleIsoEllipseRadii(baseEllipse, clipMarginFactor)
    : undefined;
  const effectiveCircleRadius =
    circleRadiusTiles !== undefined ? circleRadiusTiles * clipMarginFactor : undefined;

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

    const candidateEnd: WorldPoint = {
      x: p.worldPos.x + stepDx,
      y: p.worldPos.y + stepDy
    };

    if (mode === 'world_range') {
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
      p.worldPos.x = candidateEnd.x;
      p.worldPos.y = candidateEnd.y;
      p.traveledDistanceTiles += stepDist;
    } else {
      const remainingByTravel = Math.max(0, p.maxRangeTiles - p.traveledDistanceTiles);
      if (remainingByTravel <= 1e-6) {
        pool.release(p);
        continue;
      }

      let clampedDx = stepDx;
      let clampedDy = stepDy;
      let clampedDist = stepDist;
      let hitRangeLimit = false;

      if (stepDist > remainingByTravel && stepDist > 1e-6) {
        const ratio = remainingByTravel / stepDist;
        clampedDx = stepDx * ratio;
        clampedDy = stepDy * ratio;
        clampedDist = remainingByTravel;
        hitRangeLimit = true;
      }

      const clampedEnd: WorldPoint = {
        x: p.worldPos.x + clampedDx,
        y: p.worldPos.y + clampedDy
      };

      if (playerWorld) {
        const sightSpec = createIsoSightEllipseSpec(
          playerWorld,
          circleRadiusTiles ?? p.maxRangeTiles,
          arenaConfig,
          clipMarginFactor
        );

        // Immediate recycle when already outside the FoW ellipse and moving away
        if (
          !isInsideIsoSightEllipse(p.worldPos, sightSpec) &&
          isMovingAwayFromEllipseCenter(p.worldPos, p.velocity, playerWorld)
        ) {
          pool.release(p);
          continue;
        }

        // Swept segment-vs-ellipse intersection check
        const exitT = computeIsoSightEllipseExitT(p.prevWorldPos, clampedEnd, sightSpec);
        if (exitT !== null) {
          p.worldPos.x = p.prevWorldPos.x + clampedDx * exitT;
          p.worldPos.y = p.prevWorldPos.y + clampedDy * exitT;
          p.traveledDistanceTiles += clampedDist * exitT;
          p.groundHitbox.cx = p.worldPos.x;
          p.groundHitbox.cy = p.worldPos.y;
          pool.release(p);
          continue;
        }
      }

      p.worldPos.x = clampedEnd.x;
      p.worldPos.y = clampedEnd.y;
      p.traveledDistanceTiles += clampedDist;

      if (hitRangeLimit) {
        p.groundHitbox.cx = p.worldPos.x;
        p.groundHitbox.cy = p.worldPos.y;
        pool.release(p);
        continue;
      }

      if (playerWorld) {
        const sightSpec = createIsoSightEllipseSpec(
          playerWorld,
          circleRadiusTiles ?? p.maxRangeTiles,
          arenaConfig,
          clipMarginFactor
        );
        if (!isInsideIsoSightEllipse(p.worldPos, sightSpec)) {
          pool.release(p);
          continue;
        }
      }
    }

    if (!isWithinArenaBounds(p.worldPos, arenaConfig)) {
      pool.release(p);
      continue;
    }

    p.groundHitbox.cx = p.worldPos.x;
    p.groundHitbox.cy = p.worldPos.y;
    activeAfterStep += 1;
  }

  return activeAfterStep;
}
