import { ArenaConfig, DEFAULT_ARENA_CONFIG } from '../config/arenaConfig.js';

export interface WorldPoint {
  x: number;
  y: number;
}

export interface ScreenPoint {
  x: number;
  y: number;
}

export interface IsoPoint {
  isoX: number;
  isoY: number;
  x: number;
  y: number;
}

export interface ArenaScreenBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  width: number;
  height: number;
}

export function worldToScreen(
  world: WorldPoint,
  config: ArenaConfig = DEFAULT_ARENA_CONFIG
): ScreenPoint {
  const halfW = config.tileWidth * 0.5;
  const halfH = config.tileHeight * 0.5;
  return {
    x: config.originX + (world.x - world.y) * halfW,
    y: config.originY + (world.x + world.y) * halfH
  };
}

export function screenToWorld(
  screen: ScreenPoint,
  config: ArenaConfig = DEFAULT_ARENA_CONFIG
): WorldPoint {
  const halfW = config.tileWidth * 0.5;
  const halfH = config.tileHeight * 0.5;
  const dx = (screen.x - config.originX) / halfW;
  const dy = (screen.y - config.originY) / halfH;
  return {
    x: (dx + dy) * 0.5,
    y: (dy - dx) * 0.5
  };
}

export function worldToIso(
  world: WorldPoint,
  config: ArenaConfig = DEFAULT_ARENA_CONFIG
): IsoPoint {
  const halfW = config.tileWidth * 0.5;
  const halfH = config.tileHeight * 0.5;
  const isoX = (world.x - world.y) * halfW;
  const isoY = (world.x + world.y) * halfH;
  return {
    isoX,
    isoY,
    x: isoX,
    y: isoY
  };
}

export function isoToWorld(
  iso: Partial<IsoPoint> & Partial<ScreenPoint>,
  config: ArenaConfig = DEFAULT_ARENA_CONFIG
): WorldPoint {
  const halfW = config.tileWidth * 0.5;
  const halfH = config.tileHeight * 0.5;
  const ix = typeof iso.isoX === 'number' ? iso.isoX : (iso.x ?? 0);
  const iy = typeof iso.isoY === 'number' ? iso.isoY : (iso.y ?? 0);
  const dx = ix / halfW;
  const dy = iy / halfH;
  return {
    x: (dx + dy) * 0.5,
    y: (dy - dx) * 0.5
  };
}

export function getArenaScreenBounds(
  config: ArenaConfig = DEFAULT_ARENA_CONFIG
): ArenaScreenBounds {
  const corners = [
    worldToScreen({ x: 0, y: 0 }, config),
    worldToScreen({ x: config.cols, y: 0 }, config),
    worldToScreen({ x: config.cols, y: config.rows }, config),
    worldToScreen({ x: 0, y: config.rows }, config)
  ];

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

export function isWithinArenaBounds(
  world: WorldPoint,
  config: ArenaConfig = DEFAULT_ARENA_CONFIG,
  padding = 0
): boolean {
  const minX = padding;
  const maxX = config.cols - padding;
  const minY = padding;
  const maxY = config.rows - padding;
  return world.x >= minX && world.x <= maxX && world.y >= minY && world.y <= maxY;
}

export function clampWorldToArena(
  world: WorldPoint,
  config: ArenaConfig = DEFAULT_ARENA_CONFIG,
  padding = 0
): WorldPoint {
  const minX = padding;
  const maxBoundX = Math.max(minX, config.cols - padding);
  const minY = padding;
  const maxBoundY = Math.max(minY, config.rows - padding);
  const eps = 0.001;

  let x = Math.max(minX, Math.min(maxBoundX, world.x));
  let y = Math.max(minY, Math.min(maxBoundY, world.y));

  if (x === maxBoundX && maxBoundX > minX + eps) {
    x = Number((maxBoundX - eps).toFixed(3));
  }
  if (y === maxBoundY && maxBoundY > minY + eps) {
    y = Number((maxBoundY - eps).toFixed(3));
  }

  return { x, y };
}
