import { ArenaConfig, DEFAULT_ARENA_CONFIG } from '../config/arenaConfig.js';
import { WorldPoint } from '../types/core.js';

export const SIGHT_ELLIPSE_CLIP_MARGIN_FACTOR = 1.045;
export const ROTATED_ISO_NORM_TOLERANCE = 1.05;

export interface IsoSightEllipseSpec {
  readonly centerWorld: WorldPoint;
  readonly radiusTiles: number;
  readonly clipMarginFactor: number;
  readonly ratio: number;
  readonly clipRadiusTiles: number;
}

export function createIsoSightEllipseSpec(
  centerWorld: WorldPoint,
  radiusTiles: number,
  arenaConfig: ArenaConfig = DEFAULT_ARENA_CONFIG,
  clipMarginFactor: number = SIGHT_ELLIPSE_CLIP_MARGIN_FACTOR
): IsoSightEllipseSpec {
  const safeRadius = Math.max(0.5, radiusTiles);
  const safeMargin =
    Number.isFinite(clipMarginFactor) && clipMarginFactor > 0
      ? clipMarginFactor
      : 1;
  const ratio = Math.max(
    1,
    arenaConfig.tileWidth / Math.max(1, arenaConfig.tileHeight)
  );

  return {
    centerWorld: { x: centerWorld.x, y: centerWorld.y },
    radiusTiles: safeRadius,
    clipMarginFactor: safeMargin,
    ratio,
    clipRadiusTiles: safeRadius * safeMargin
  };
}

/**
 * Rotated 2:1 isometric FoW ellipse metric (d^2) matching the projected screen
 * ellipse and ATC-06B-ISO-CLIP-01:
 *   sx = (dx - dy) / ratio
 *   sy = dx + dy
 *   normSq = (sx^2 + sy^2) / clipRadiusTiles^2
 */
export function computeIsoSightEllipseNormSq(
  point: WorldPoint,
  spec: IsoSightEllipseSpec
): number {
  const dx = point.x - spec.centerWorld.x;
  const dy = point.y - spec.centerWorld.y;
  const sx = (dx - dy) / Math.max(1, spec.ratio);
  const sy = dx + dy;
  const denom = Math.max(1e-6, spec.clipRadiusTiles * spec.clipRadiusTiles);
  return (sx * sx + sy * sy) / denom;
}

export function isInsideIsoSightEllipse(
  point: WorldPoint,
  spec: IsoSightEllipseSpec,
  tolerance: number = ROTATED_ISO_NORM_TOLERANCE
): boolean {
  return computeIsoSightEllipseNormSq(point, spec) <= tolerance;
}

/**
 * Exact bisection swept segment-vs-ellipse exit parameter t in [0, 1] along
 * [start, end] against the unified rotated 2:1 FoW ellipse.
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
  for (let i = 0; i < 20; i++) {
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
