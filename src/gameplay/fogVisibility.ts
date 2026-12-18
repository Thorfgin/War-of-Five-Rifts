import { ArenaConfig, DEFAULT_ARENA_CONFIG } from '../config/arenaConfig.js';
import { FogState, isWithinCircularSight } from '../render/IsoArenaRenderer.js';

export const LAYER_DEPTH = {
  ARENA_FLOOR: 0,
  FOG_OVERLAY: 10,
  ENTITY_BASE: 20,
  HUD_BASE: 100
} as const;

export interface EntityVisibilityResult {
  fogState: FogState;
  visible: boolean;
  alpha: number;
  depth: number;
}

export function computeEntityDepth(worldX: number, worldY: number): number {
  return LAYER_DEPTH.ENTITY_BASE + worldX + worldY;
}

/**
 * Evaluates entity visibility and z-axis depth against circular fog-of-war (T-02C & T-02C2).
 * Entities in 'unexplored' tiles or outside circular sight (when circularFogOfWar is active)
 * are hidden (`visible: false, alpha: 0`) so enemies never appear floating on top of fog-of-war.
 */
export function evaluateEntityFogVisibility(
  worldPos: { x: number; y: number },
  focusWorld: { x: number; y: number },
  exploredTiles: Set<number>,
  config: ArenaConfig = DEFAULT_ARENA_CONFIG,
  initialized = true
): EntityVisibilityResult {
  const tileX = Math.max(0, Math.min(config.cols - 1, Math.floor(worldPos.x)));
  const tileY = Math.max(0, Math.min(config.rows - 1, Math.floor(worldPos.y)));
  const key = tileY * config.cols + tileX;
  const depth = computeEntityDepth(worldPos.x, worldPos.y);

  if (!config.circularFogOfWar) {
    return {
      fogState: 'visible',
      visible: true,
      alpha: 1,
      depth
    };
  }

  const inSight = initialized && isWithinCircularSight(tileX, tileY, focusWorld, config.sightRadiusTiles, 0);
  if (inSight) {
    return {
      fogState: 'visible',
      visible: true,
      alpha: 1,
      depth
    };
  }

  const fogState: FogState = exploredTiles.has(key) ? 'explored' : 'unexplored';
  return {
    fogState,
    visible: false,
    alpha: 0,
    depth
  };
}
