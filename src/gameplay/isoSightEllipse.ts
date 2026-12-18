import { ArenaConfig, DEFAULT_ARENA_CONFIG } from '../config/arenaConfig.js';
import { WorldPoint } from '../types/core.js';

export const SIGHT_ELLIPSE_CLIP_MARGIN_FACTOR = 1.045;

export interface IsoSightEllipseSpec {
  readonly centerWorld: WorldPoint;
  readonly radiusTiles: number;
  readonly clipMarginFactor: number;
  readonly tileWidth: number;
  readonly tileHeight: number;
}

export function createIsoSightEllipseSpec(
  centerWorld: WorldPoint,
  radiusTiles: number,
  arenaConfig: ArenaConfig = DEFAULT_ARENA_CONFIG,
  clipMarginFactor: number = SIGHT_ELLIPSE_CLIP_MARGIN_FACTOR
): IsoSightEllipseSpec {
  return {
    centerWorld: { x: centerWorld.x, y: centerWorld.y },
    radiusTiles: Math.max(0.5, radiusTiles),
    clipMarginFactor: Number.isFinite(clipMarginFactor) && clipMarginFactor > 0 ? clipMarginFactor : 1,
    tileWidth: Math.max(1, arenaConfig.tileWidth),
    tileHeight: Math.max(1, arenaConfig.tileHeight)
  };
}

/**
 * Normalized rotated 2:1 isometric ellipse metric (d^2) for `point` relative to
 * `spec.centerWorld`, using `effectiveRadius = spec.radiusTiles * spec.clipMarginFactor`.
 * Matches the projected 2:1 isometric screen-space ellipse axes:
 *   sx = (dx - dy) / ratio
 *   sy = dx + dy
 */
export function computeIsoSightEllipseNormSq(
  point: WorldPoint,
  spec: IsoSightEllipseSpec
): number {
  const ratio = Math.max(1, spec.tileWidth / Math.max(1, spec.tileHeight));
  const effectiveR = Math.max(1e-6, spec.radiusTiles * spec.clipMarginFactor);
  const dx = point.x - spec.centerWorld.x;
  const dy = point.y - spec.centerWorld.y;
  const sx = (dx - dy) / ratio;
  const sy = dx + dy;
  return (sx * sx + sy * sy) / (effectiveR * effectiveR);
}

export function isInsideIsoSightEllipse(
  point: WorldPoint,
  spec: IsoSightEllipseSpec
): boolean {
  return computeIsoSightEllipseNormSq(point, spec) < 1;
}

/**
 * Swept segment-vs-ellipse intersection parameter t in [0, 1] for `[start, end]`.
 * Returns:
 * - 0 if `start` is already outside the ellipse
 * - null if both `start` and `end` are inside
 * - t in (0, 1] for the first exit intersection along the segment
 */
export function computeIsoSightEllipseExitT(
  start: WorldPoint,
  end: WorldPoint,
  spec: IsoSightEllipseSpec
): number | null {
  const sNorm = computeIsoSightEllipseNormSq(start, spec);
  const eNorm = computeIsoSightEllipseNormSq(end, spec);

  if (sNorm >= 1) {
    return 0;
  }
  if (eNorm < 1) {
    return null;
  }

  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 18; i++) {
    const mid = 0.5 * (lo + hi);
    const mx = start.x + (end.x - start.x) * mid;
    const my = start.y + (end.y - start.y) * mid;
    if (computeIsoSightEllipseNormSq({ x: mx, y: my }, spec) >= 1) {
      hi = mid;
    } else {
      lo = mid;
    }
  }
  return hi;
}

export function isMovingAwayFromEllipseCenter(
  point: WorldPoint,
  velocity: WorldPoint,
  centerWorld: WorldPoint
): boolean {
  const rx = point.x - centerWorld.x;
  const ry = point.y - centerWorld.y;
  return rx * velocity.x + ry * velocity.y > 0;
}
