import { ArenaConfig } from '../config/arenaConfig.js';

export function computeRingSpawnPosition(
  focusWorld: { x: number; y: number },
  angleRadians: number,
  config: ArenaConfig,
  progressRatio = 0.5
): { x: number; y: number } {
  const minR = Math.max(4, config.sightRadiusTiles);
  const clampedRatio = Math.max(0, Math.min(1, progressRatio));
  const radius = minR + clampedRatio * Math.max(1, config.spawnBufferTiles);
  const rawX = focusWorld.x + Math.cos(angleRadians) * radius;
  const rawY = focusWorld.y + Math.sin(angleRadians) * radius;
  return {
    x: Math.min(config.cols - 2, Math.max(2, rawX)),
    y: Math.min(config.rows - 2, Math.max(2, rawY))
  };
}
