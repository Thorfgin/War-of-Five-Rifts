export interface ArenaConfig {
  cols: number;
  rows: number;
  maxViewCols: number;
  maxViewRows: number;
  cullMarginTiles: number;
  sightRadiusTiles: number;
  circularFogOfWar: boolean;
  cameraLerp: number;
  spawnBufferTiles: number;
  ringSpawnEnabled: boolean;
  tileWidth: number;
  tileHeight: number;
  originX: number;
  originY: number;
  floorColor: number;
  altTileColor: number;
  gridLineColor: number;
  borderColor: number;
  fogOuterColor: number;
  fogEdgeColor: number;
  arenaWidth: number;
  arenaHeight: number;
}

export const DEFAULT_ARENA_CONFIG: ArenaConfig = {
  cols: 128,
  rows: 128,
  maxViewCols: 32,
  maxViewRows: 32,
  cullMarginTiles: 6,
  sightRadiusTiles: 15,
  circularFogOfWar: true,
  cameraLerp: 0.16,
  spawnBufferTiles: 4,
  ringSpawnEnabled: true,
  tileWidth: 32,
  tileHeight: 16,
  originX: 0,
  originY: 120,
  floorColor: 0x16202c,
  altTileColor: 0x1d2b3a,
  gridLineColor: 0x2c4257,
  borderColor: 0x38bdf8,
  fogOuterColor: 0x070b11,
  fogEdgeColor: 0x0e1722,
  arenaWidth: 128 * 32,
  arenaHeight: 128 * 16
};

export function createArenaConfig(overrides: Partial<ArenaConfig> = {}): ArenaConfig {
  const cols = overrides.cols ?? DEFAULT_ARENA_CONFIG.cols;
  const rows = overrides.rows ?? DEFAULT_ARENA_CONFIG.rows;
  const maxViewCols = Math.min(32, Math.max(1, overrides.maxViewCols ?? DEFAULT_ARENA_CONFIG.maxViewCols));
  const maxViewRows = Math.min(32, Math.max(1, overrides.maxViewRows ?? DEFAULT_ARENA_CONFIG.maxViewRows));
  const cullMarginTiles = Math.max(0, overrides.cullMarginTiles ?? DEFAULT_ARENA_CONFIG.cullMarginTiles);
  const sightRadiusTiles = Math.max(2, overrides.sightRadiusTiles ?? DEFAULT_ARENA_CONFIG.sightRadiusTiles);
  const circularFogOfWar = overrides.circularFogOfWar ?? DEFAULT_ARENA_CONFIG.circularFogOfWar;
  const cameraLerp = Math.min(1, Math.max(0.01, overrides.cameraLerp ?? DEFAULT_ARENA_CONFIG.cameraLerp));
  const spawnBufferTiles = Math.max(1, overrides.spawnBufferTiles ?? DEFAULT_ARENA_CONFIG.spawnBufferTiles);
  const ringSpawnEnabled = overrides.ringSpawnEnabled ?? DEFAULT_ARENA_CONFIG.ringSpawnEnabled;
  const tileWidth = overrides.tileWidth ?? DEFAULT_ARENA_CONFIG.tileWidth;
  const tileHeight = overrides.tileHeight ?? DEFAULT_ARENA_CONFIG.tileHeight;

  return {
    ...DEFAULT_ARENA_CONFIG,
    ...overrides,
    cols,
    rows,
    maxViewCols,
    maxViewRows,
    cullMarginTiles,
    sightRadiusTiles,
    circularFogOfWar,
    cameraLerp,
    spawnBufferTiles,
    ringSpawnEnabled,
    tileWidth,
    tileHeight,
    arenaWidth: overrides.arenaWidth ?? cols * tileWidth,
    arenaHeight: overrides.arenaHeight ?? rows * tileHeight
  };
}
