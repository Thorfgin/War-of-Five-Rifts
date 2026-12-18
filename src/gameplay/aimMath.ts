import { ArenaConfig } from '../config/arenaConfig.js';
import { screenToWorld } from '../math/isometry.js';
import { WorldPoint } from '../types/core.js';

export interface CameraLike {
  scrollX?: number;
  scrollY?: number;
  zoom?: number;
  getWorldPoint?: (x: number, y: number) => { x: number; y: number };
}

/**
 * Resolves the cursor's arena world position from screen coordinates using
 * the active camera's transform/scroll state.
 */
export function resolvePointerWorldFromCamera(
  pointerScreen: { x: number; y: number },
  camera: CameraLike,
  arenaConfig: ArenaConfig
): WorldPoint {
  if (typeof camera.getWorldPoint === 'function') {
    const wp = camera.getWorldPoint(pointerScreen.x, pointerScreen.y);
    return screenToWorld({ x: wp.x, y: wp.y }, arenaConfig);
  }
  const zoom = typeof camera.zoom === 'number' && camera.zoom > 0 ? camera.zoom : 1;
  const worldScreenX = pointerScreen.x / zoom + (camera.scrollX ?? 0);
  const worldScreenY = pointerScreen.y / zoom + (camera.scrollY ?? 0);
  return screenToWorld({ x: worldScreenX, y: worldScreenY }, arenaConfig);
}

/**
 * Computes a stable aim target in arena world coordinates.
 * If the cursor coincides with the player's world position, falls back to
 * a unit offset along previousAimDirection so the aim vector never degenerates.
 */
export function computeStableAimTargetWorld(
  playerWorld: WorldPoint,
  pointerWorld: WorldPoint,
  previousAimDirection: WorldPoint
): WorldPoint {
  const dx = pointerWorld.x - playerWorld.x;
  const dy = pointerWorld.y - playerWorld.y;
  const mag = Math.hypot(dx, dy);
  if (mag < 1e-4) {
    const fMag = Math.hypot(previousAimDirection.x, previousAimDirection.y);
    const fx = fMag > 1e-6 ? previousAimDirection.x / fMag : 1;
    const fy = fMag > 1e-6 ? previousAimDirection.y / fMag : 0;
    return {
      x: playerWorld.x + fx,
      y: playerWorld.y + fy
    };
  }
  return { x: pointerWorld.x, y: pointerWorld.y };
}
