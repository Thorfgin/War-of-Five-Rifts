import { ArenaConfig, DEFAULT_ARENA_CONFIG } from '../config/arenaConfig.js';
import { WorldPoint } from '../types/core.js';

export interface OffscreenArrowIndicator {
  readonly angleRad: number;
  readonly dirX: number;
  readonly dirY: number;
  readonly distanceTiles: number;
  readonly screenX: number;
  readonly screenY: number;
}

export interface MinimapPoint {
  readonly normX: number;
  readonly normY: number;
}

export function computeCullDistanceTiles(
  arenaConfig: ArenaConfig = DEFAULT_ARENA_CONFIG
): number {
  const sight = Math.max(1, arenaConfig.sightRadiusTiles);
  const margin = Math.max(0, arenaConfig.cullMarginTiles);
  return sight + margin * 2.5;
}

export function isOutsideCullDistance(
  entityPos: WorldPoint,
  focusPos: WorldPoint,
  arenaConfig: ArenaConfig = DEFAULT_ARENA_CONFIG
): boolean {
  const dist = Math.hypot(entityPos.x - focusPos.x, entityPos.y - focusPos.y);
  return dist > computeCullDistanceTiles(arenaConfig);
}

export function clampSpawnWorldPos(
  candidate: WorldPoint,
  focusPos: WorldPoint,
  arenaConfig: ArenaConfig = DEFAULT_ARENA_CONFIG
): WorldPoint {
  const maxX = Math.max(1, arenaConfig.cols - 1);
  const maxY = Math.max(1, arenaConfig.rows - 1);
  let x = Math.max(0, Math.min(maxX, candidate.x));
  let y = Math.max(0, Math.min(maxY, candidate.y));

  const minBuffer = Math.max(0, arenaConfig.spawnBufferTiles);
  const dx = x - focusPos.x;
  const dy = y - focusPos.y;
  const dist = Math.hypot(dx, dy);
  if (minBuffer > 0 && dist < minBuffer) {
    const angle = dist > 1e-4 ? Math.atan2(dy, dx) : 0;
    x = Math.max(0, Math.min(maxX, focusPos.x + Math.cos(angle) * minBuffer));
    y = Math.max(0, Math.min(maxY, focusPos.y + Math.sin(angle) * minBuffer));
  }
  return { x, y };
}

export function computeOffscreenArrowIndicators(
  enemies: ReadonlyArray<{ active: boolean; worldPos: WorldPoint }>,
  focusPos: WorldPoint,
  viewportWidth: number,
  viewportHeight: number,
  arenaConfig: ArenaConfig = DEFAULT_ARENA_CONFIG,
  maxArrows = 16
): OffscreenArrowIndicator[] {
  const sightRadius = Math.max(1, arenaConfig.sightRadiusTiles);
  const cullDist = computeCullDistanceTiles(arenaConfig);
  const centerX = viewportWidth * 0.5;
  const centerY = viewportHeight * 0.5;
  const ringRadiusX = Math.max(36, centerX - 44);
  const ringRadiusY = Math.max(36, centerY - 44);
  const out: OffscreenArrowIndicator[] = [];

  for (let i = 0; i < enemies.length; i += 1) {
    if (out.length >= maxArrows) break;
    const e = enemies[i];
    if (!e || !e.active) continue;
    const dx = e.worldPos.x - focusPos.x;
    const dy = e.worldPos.y - focusPos.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= sightRadius || dist > cullDist) continue;
    const angleRad = Math.atan2(dy, dx);
    const dirX = Math.cos(angleRad);
    const dirY = Math.sin(angleRad);
    out.push({
      angleRad,
      dirX,
      dirY,
      distanceTiles: dist,
      screenX: centerX + dirX * ringRadiusX,
      screenY: centerY + dirY * ringRadiusY
    });
  }
  return out;
}

export function computeMinimapPoints(
  enemies: ReadonlyArray<{ active: boolean; worldPos: WorldPoint }>,
  arenaConfig: ArenaConfig = DEFAULT_ARENA_CONFIG,
  maxPoints = 32
): MinimapPoint[] {
  const cols = Math.max(1, arenaConfig.cols);
  const rows = Math.max(1, arenaConfig.rows);
  const points: MinimapPoint[] = [];
  for (let i = 0; i < enemies.length; i += 1) {
    if (points.length >= maxPoints) break;
    const e = enemies[i];
    if (!e || !e.active) continue;
    points.push({
      normX: Math.max(0, Math.min(1, e.worldPos.x / cols)),
      normY: Math.max(0, Math.min(1, e.worldPos.y / rows))
    });
  }
  return points;
}
