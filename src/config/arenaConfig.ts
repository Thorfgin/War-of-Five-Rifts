export interface ArenaConfig {
  cols: number;
  rows: number;
  tileWidth: number;
  tileHeight: number;
  originX: number;
  originY: number;
  floorColor: number;
  altTileColor: number;
  gridLineColor: number;
  borderColor: number;
  arenaWidth: number;
  arenaHeight: number;
}

export const DEFAULT_ARENA_CONFIG: ArenaConfig = {
  cols: 64,
  rows: 32,
  tileWidth: 32,
  tileHeight: 16,
  originX: 0,
  originY: 120,
  floorColor: 0x16202c,
  altTileColor: 0x1d2b3a,
  gridLineColor: 0x2c4257,
  borderColor: 0x38bdf8,
  arenaWidth: 64 * 32,
  arenaHeight: 32 * 16
};

export function createArenaConfig(overrides: Partial<ArenaConfig> = {}): ArenaConfig {
  const cols = overrides.cols ?? DEFAULT_ARENA_CONFIG.cols;
  const rows = overrides.rows ?? DEFAULT_ARENA_CONFIG.rows;
  const tileWidth = overrides.tileWidth ?? DEFAULT_ARENA_CONFIG.tileWidth;
  const tileHeight = overrides.tileHeight ?? DEFAULT_ARENA_CONFIG.tileHeight;

  return {
    ...DEFAULT_ARENA_CONFIG,
    ...overrides,
    cols,
    rows,
    tileWidth,
    tileHeight,
    arenaWidth: overrides.arenaWidth ?? cols * tileWidth,
    arenaHeight: overrides.arenaHeight ?? rows * tileHeight
  };
}
