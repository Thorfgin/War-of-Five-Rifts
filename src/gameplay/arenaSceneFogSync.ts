import { ArenaConfig, DEFAULT_ARENA_CONFIG } from '../config/arenaConfig.js';
import { FogState, IsoArenaRenderer } from '../render/IsoArenaRenderer.js';
import { EntityVisibilityResult, LAYER_DEPTH, computeEntityDepth } from './fogVisibility.js';

export interface WorldEntityLike {
  id?: string;
  position: { x: number; y: number };
  active?: boolean;
}

export interface DisplayObjectLike {
  setPosition?(x: number, y: number): void;
  setVisible?(visible: boolean): void;
  setAlpha?(alpha: number): void;
  setDepth?(depth: number): void;
  visible?: boolean;
  alpha?: number;
  depth?: number;
}

export interface SyncedEntityState {
  fogState: FogState;
  visible: boolean;
  alpha: number;
  depth: number;
}

export interface EnemyRenderCandidate {
  readonly id?: string;
  readonly active: boolean;
  readonly worldPos: { readonly x: number; readonly y: number };
  readonly archetype?: string;
}

export interface FilteredEnemyRenderItem<T extends EnemyRenderCandidate = EnemyRenderCandidate> {
  readonly enemy: T;
  readonly fogState: FogState;
  readonly visible: boolean;
  readonly alpha: number;
  readonly depth: number;
}

export function applyDisplayVisibility(
  target: DisplayObjectLike | null | undefined,
  visibility: Pick<EntityVisibilityResult, 'visible' | 'alpha' | 'depth'>
): void {
  if (!target) {
    return;
  }
  if (typeof target.setVisible === 'function') {
    target.setVisible(visibility.visible);
  } else {
    target.visible = visibility.visible;
  }

  if (typeof target.setAlpha === 'function') {
    target.setAlpha(visibility.alpha);
  } else {
    target.alpha = visibility.alpha;
  }

  if (typeof target.setDepth === 'function') {
    target.setDepth(visibility.depth);
  } else {
    target.depth = visibility.depth;
  }
}

export function syncEntityWithFog(
  entity: WorldEntityLike,
  displayObject: DisplayObjectLike | null | undefined,
  renderer: IsoArenaRenderer,
  focusWorld: { x: number; y: number },
  isPlayer = false
): SyncedEntityState {
  const depth = computeEntityDepth(entity.position.x, entity.position.y);
  if (isPlayer) {
    const state: SyncedEntityState = {
      fogState: 'visible',
      visible: true,
      alpha: 1,
      depth
    };
    applyDisplayVisibility(displayObject, state);
    return state;
  }

  const vis = renderer.getEntityVisibility(entity.position, focusWorld);
  const state: SyncedEntityState = {
    fogState: vis.fogState,
    visible: vis.visible,
    alpha: vis.alpha,
    depth: vis.depth
  };
  applyDisplayVisibility(displayObject, state);
  return state;
}

export function applyFogOverlayLayerDepth(
  fogOverlay: DisplayObjectLike | null | undefined,
  config: ArenaConfig = DEFAULT_ARENA_CONFIG
): number {
  void config;
  const depth = LAYER_DEPTH.FOG_OVERLAY;
  if (fogOverlay) {
    if (typeof fogOverlay.setDepth === 'function') {
      fogOverlay.setDepth(depth);
    } else {
      fogOverlay.depth = depth;
    }
  }
  return depth;
}

/**
 * Filters active enemies for rendering so out-of-sight or unexplored enemies
 * are never drawn above the Fog of War, and visible/edge enemies respect fog alpha.
 */
export function filterEnemiesForFogRender<T extends EnemyRenderCandidate>(
  enemies: readonly T[],
  renderer: IsoArenaRenderer | undefined,
  focusWorld: { x: number; y: number }
): FilteredEnemyRenderItem<T>[] {
  const result: FilteredEnemyRenderItem<T>[] = [];
  for (let i = 0; i < enemies.length; i++) {
    const enemy = enemies[i];
    if (!enemy.active) {
      continue;
    }
    const depth = computeEntityDepth(enemy.worldPos.x, enemy.worldPos.y);
    if (!renderer) {
      result.push({
        enemy,
        fogState: 'visible',
        visible: true,
        alpha: 1,
        depth
      });
      continue;
    }
    const vis = renderer.getEntityVisibility(enemy.worldPos, focusWorld);
    if (!vis.visible || vis.alpha <= 0.01) {
      continue;
    }
    result.push({
      enemy,
      fogState: vis.fogState,
      visible: true,
      alpha: Math.max(0, Math.min(1, vis.alpha)),
      depth: vis.depth
    });
  }
  return result;
}
