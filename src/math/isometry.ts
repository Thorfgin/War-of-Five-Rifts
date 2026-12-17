import { ArenaConfig, DEFAULT_ARENA_CONFIG } from '../config/arenaConfig.js';
import { IsoPoint, ScreenPoint, WorldPoint } from '../types/core.js';

export function worldToIso(world: WorldPoint, config: ArenaConfig = DEFAULT_ARENA_CONFIG): IsoPoint {
  const halfW = config.tileWidth * 0.5;
  const halfH = config.tileHeight * 0.5;
  return {
    isoX: (world.x - world.y) * halfW,
    isoY: (world.x + world.y) * halfH
  };
}

export function isoToWorld(iso: IsoPoint, config: ArenaConfig = DEFAULT_ARENA_CONFIG): WorldPoint {
  const halfW = config.tileWidth * 0.5;
  const halfH = config.tileHeight * 0.5;
  const a = iso.isoX / halfW;
  const b = iso.isoY / halfH;
  return {
    x: (a + b) * 0.5,
    y: (b - a) * 0.5
  };
}

export function worldToScreen(world: WorldPoint, config: ArenaConfig = DEFAULT_ARENA_CONFIG): ScreenPoint {
  const iso = worldToIso(world, config);
  return {
    x: Math.round(config.originX + iso.isoX),
    y: Math.round(config.originY + iso.isoY)
  };
}

export function screenToWorld(screen: ScreenPoint, config: ArenaConfig = DEFAULT_ARENA_CONFIG): WorldPoint {
  return isoToWorld(
    {
      isoX: screen.x - config.originX,
      isoY: screen.y - config.originY
    },
    config
  );
}

export function clampWorldToArena(point: WorldPoint, config: ArenaConfig = DEFAULT_ARENA_CONFIG): WorldPoint {
  const maxX = Math.max(0, config.cols - 0.001);
  const maxY = Math.max(0, config.rows - 0.001);
  return {
    x: Math.min(maxX, Math.max(0, point.x)),
    y: Math.min(maxY, Math.max(0, point.y))
  };
}

export function isWithinArenaBounds(point: WorldPoint, config: ArenaConfig = DEFAULT_ARENA_CONFIG): boolean {
  return point.x >= 0 && point.x < config.cols && point.y >= 0 && point.y < config.rows;
}

export function getArenaScreenBounds(config: ArenaConfig = DEFAULT_ARENA_CONFIG): {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  width: number;
  height: number;
} {
  const corners: WorldPoint[] = [
    { x: 0, y: 0 },
    { x: config.cols, y: 0 },
    { x: 0, y: config.rows },
    { x: config.cols, y: config.rows }
  ].map((p) => worldToScreen(p, config));

  const minX = Math.min(...corners.map((c) => c.x));
  const maxX = Math.max(...corners.map((c) => c.x));
  const minY = Math.min(...corners.map((c) => c.y));
  const maxY = Math.max(...corners.map((c) => c.y));

  return {
    minX,
    maxX,
    minY,
    maxY,
    width: maxX - minX,
    height: maxY - minY
  };
}
