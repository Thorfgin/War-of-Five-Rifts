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
 * Computes pointer world coordinates consistently after camera movement.
 * Uses camera.getWorldPoint when available, otherwise falls back to scrollX/scrollY.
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
 * Keeps a stable world-space aim target while moving diagonally so bullets
 * travel toward the cursor's world position without flipping when WASD reverses.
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
    return {
      x: playerWorld.x + previousAimDirection.x,
      y: playerWorld.y + previousAimDirection.y
    };
  }
  return { x: pointerWorld.x, y: pointerWorld.y };
}
