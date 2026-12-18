import { ArenaConfig, DEFAULT_ARENA_CONFIG } from '../config/arenaConfig.js';
import { WorldPoint } from '../math/isometry.js';

export const LAYER_DEPTH = {
  ARENA_FLOOR: 0,
  FOG_OVERLAY: 10,
  ENTITY_BASE: 20
} as const;

export interface EntityVisibilityResult {
  fogState: 'visible' | 'explored' | 'unexplored';
  visible: boolean;
  alpha: number;
  depth: number;
}

export function computeEntityDepth(worldX: number, worldY: number): number {
  return LAYER_DEPTH.ENTITY_BASE + worldX + worldY;
}

export function evaluateEntityFogVisibility(
  entityPos: WorldPoint,
  focusWorld: WorldPoint,
  exploredTiles: ReadonlySet<number> | null | undefined,
  config: ArenaConfig = DEFAULT_ARENA_CONFIG,
  circular = true
): EntityVisibilityResult {
  const dx = entityPos.x - focusWorld.x;
  const dy = entityPos.y - focusWorld.y;
  const radius = Math.max(0.5, config.sightRadiusTiles);
  const inSight = circular
    ? Math.hypot(dx, dy) <= radius
    : Math.abs(dx) <= radius && Math.abs(dy) <= radius;

  const tileX = Math.floor(entityPos.x);
  const tileY = Math.floor(entityPos.y);
  const tileKey = tileY * config.cols + tileX;
  const wasExplored = Boolean(exploredTiles && exploredTiles.has(tileKey));

  const depth = computeEntityDepth(entityPos.x, entityPos.y);

  if (inSight) {
    return {
      fogState: 'visible',
      visible: true,
      alpha: 1,
      depth
    };
  }

  // Entities outside active sight radius must be hidden so enemies/projectiles
  // never appear on top of fog-of-war or in unexplored/unseen areas.
  return {
    fogState: wasExplored ? 'explored' : 'unexplored',
    visible: false,
    alpha: 0,
    depth
  };
}
