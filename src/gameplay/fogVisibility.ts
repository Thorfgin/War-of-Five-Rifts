import { isWithinCircularSight } from '../render/IsoArenaRenderer.js';

export interface FogFilterableEntity {
  readonly active?: boolean;
  readonly position?: { readonly x: number; readonly y: number };
  readonly worldPos?: { readonly x: number; readonly y: number };
}

export interface EntityVisibilityResult {
  readonly visible: boolean;
  readonly alpha: number;
  readonly depth: number;
}

export const LAYER_DEPTH = {
  ARENA_BASE: 0,
  FOG_OVERLAY: 5,
  ENEMY_PROJECTILES: 11,
  ENEMIES: 12,
  PLAYER_PROJECTILES: 15,
  PLAYER: 20,
  HUD: 50
} as const;

export function computeEntityDepth(
  worldX: number,
  worldY: number,
  baseLayerDepth = 0
): number {
  const isoSort = (worldX + worldY) * 0.001;
  return baseLayerDepth + Math.max(0, Math.min(0.999, isoSort));
}

/**
 * Filters entities so enemies and enemy projectiles outside the player's
 * circular field-of-view (Fog of War) are never rendered.
 */
export function filterEntitiesForFogVisibility<T extends FogFilterableEntity>(
  entities: readonly T[],
  focusWorld: { readonly x: number; readonly y: number },
  sightRadiusTiles: number,
  circularFogOfWar: boolean
): T[] {
  if (!circularFogOfWar) {
    return entities.filter((e) => e.active !== false);
  }
  const result: T[] = [];
  for (let i = 0; i < entities.length; i++) {
    const entity = entities[i];
    if (entity.active === false) {
      continue;
    }
    const pos = entity.position ?? entity.worldPos;
    if (!pos) {
      continue;
    }
    const gx = Math.floor(pos.x);
    const gy = Math.floor(pos.y);
    // Keep a 2.5-tile outer margin so EnemyRenderer can smoothly fade edge entities
    // instead of hard-popping them at the ellipse boundary.
    if (isWithinCircularSight(gx, gy, focusWorld, sightRadiusTiles, 2.5)) {
      result.push(entity);
    }
  }
  return result;
}
