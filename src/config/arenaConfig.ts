export interface ArenaConfig {
  cols: number;
  rows: number;
  tileWidth: number;
  tileHeight: number;
  originX: number;
  originY: number;
  maxViewCols: number;
  maxViewRows: number;
  cullMarginTiles: number;
  sightRadiusTiles: number;
  spawnBufferTiles: number;
  circularFogOfWar: boolean;
  floorColor: number;
  altTileColor: number;
  gridLineColor: number;
  borderColor: number;
  fogEdgeColor: number;
}

export const DEFAULT_ARENA_CONFIG: ArenaConfig = {
  cols: 128,
  rows: 128,
  tileWidth: 32,
  tileHeight: 16,
  originX: 0,
  originY: 120,
  maxViewCols: 32,
  maxViewRows: 32,
  cullMarginTiles: 6,
  sightRadiusTiles: 15,
  spawnBufferTiles: 6,
  circularFogOfWar: true,
  floorColor: 0x1f2937,
  altTileColor: 0x17202e,
  gridLineColor: 0x334155,
  borderColor: 0x38bdf8,
  fogEdgeColor: 0x60a5fa
};

export function createArenaConfig(overrides: Partial<ArenaConfig> = {}): ArenaConfig {
  return {
    ...DEFAULT_ARENA_CONFIG,
    ...overrides
  };
}
