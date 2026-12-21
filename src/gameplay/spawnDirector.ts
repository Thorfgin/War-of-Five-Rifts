import { ArenaConfig, DEFAULT_ARENA_CONFIG } from '../config/arenaConfig.js';
import { DEFAULT_ENEMY_CONFIG, EnemyArchetype, EnemyConfig } from '../config/enemyConfig.js';
import { DEFAULT_POOL_CONFIG, PoolConfig } from '../config/poolConfig.js';
import { WorldPoint } from '../types/core.js';
import { computeRingSpawnPosition } from './ringSpawn.js';
import { EnemyWaveSystemState, spawnEnemy } from './enemySystem.js';

export interface ProgressionModifiers {
  readonly threatLevel: number;
  readonly spawnRateMultiplier: number;
  readonly maxActiveMultiplier: number;
  readonly runnerWeight: number;
  readonly skirmisherWeight: number;
}

export const DEFAULT_PROGRESSION_MODIFIERS: ProgressionModifiers = {
  threatLevel: 1,
  spawnRateMultiplier: 1,
  maxActiveMultiplier: 1,
  runnerWeight: 0.65,
  skirmisherWeight: 0.35
};

export interface SpawnDirectorConfig {
  readonly baseIntervalSeconds: number;
  readonly minIntervalSeconds: number;
  readonly baseTargetActive: number;
  readonly maxTargetActive: number;
  readonly burstSize: number;
  readonly ringFadeMarginTiles: number;
  readonly baseWaveEnemyCount: number;
  readonly waveGrowthRate: number;
  readonly minWaveIncrease: number;
  readonly hpBoostIntervalWaves: number;
  readonly hpBoostRatePerInterval: number;
}

export const DEFAULT_SPAWN_DIRECTOR_CONFIG: SpawnDirectorConfig = {
  baseIntervalSeconds: 6.0,
  minIntervalSeconds: 2.5,
  baseTargetActive: 12,
  maxTargetActive: 48,
  burstSize: 6,
  ringFadeMarginTiles: 2.5,
  baseWaveEnemyCount: 6,
  waveGrowthRate: 0.05,
  minWaveIncrease: 1,
  hpBoostIntervalWaves: 5,
  hpBoostRatePerInterval: 0.05
};

export interface SpawnDirectorState {
  elapsedSeconds: number;
  cooldownRemainingSeconds: number;
  waveIndex: number;
  spawnCursor: number;
  totalSpawned: number;
  lastWaveSpawnCount: number;
}

export function createSpawnDirectorState(): SpawnDirectorState {
  return {
    elapsedSeconds: 0,
    cooldownRemainingSeconds: 0,
    waveIndex: 0,
    spawnCursor: 0,
    totalSpawned: 0,
    lastWaveSpawnCount: 0
  };
}

/**
 * Computes the enemy count for a 1-based wave number:
 * Wave 1 = baseCount; each subsequent wave increases by at least minWaveIncrease (default 1)
 * and at least ceil(prevCount * waveGrowthRate) (+5% per wave).
 */
export function computeWaveEnemyCount(
  waveNumber: number,
  baseCount = DEFAULT_SPAWN_DIRECTOR_CONFIG.baseWaveEnemyCount,
  growthRate = DEFAULT_SPAWN_DIRECTOR_CONFIG.waveGrowthRate,
  minIncrease = DEFAULT_SPAWN_DIRECTOR_CONFIG.minWaveIncrease
): number {
  const safeWave = Math.max(1, Math.floor(waveNumber));
  let count = Math.max(1, Math.floor(baseCount));
  for (let w = 2; w <= safeWave; w += 1) {
    const delta = Math.max(minIncrease, Math.ceil(count * growthRate));
    count += delta;
  }
  return count;
}

/**
 * Computes the HP multiplier for a 1-based wave number:
 * Every 5 waves (waves 6-10, 11-15, ...), creatures increase in health by 5%.
 */
export function computeWaveHpTier(
  waveNumber: number,
  intervalWaves = DEFAULT_SPAWN_DIRECTOR_CONFIG.hpBoostIntervalWaves
): number {
  const safeWave = Math.max(1, Math.floor(waveNumber));
  const safeInterval = Math.max(1, Math.floor(intervalWaves));
  return Math.floor((safeWave - 1) / safeInterval);
}

export function computeWaveHealthMultiplier(
  waveNumber: number,
  intervalWaves = DEFAULT_SPAWN_DIRECTOR_CONFIG.hpBoostIntervalWaves,
  boostRate = DEFAULT_SPAWN_DIRECTOR_CONFIG.hpBoostRatePerInterval
): number {
  const safeWave = Math.max(1, Math.floor(waveNumber));
  const safeInterval = Math.max(1, Math.floor(intervalWaves));
  const tiers = Math.floor((safeWave - 1) / safeInterval);
  return Math.pow(1 + boostRate, tiers);
}

export function computeDirectorTargetActiveCount(
  elapsedSeconds: number,
  modifiers: ProgressionModifiers = DEFAULT_PROGRESSION_MODIFIERS,
  directorConfig: SpawnDirectorConfig = DEFAULT_SPAWN_DIRECTOR_CONFIG,
  poolConfig: PoolConfig = DEFAULT_POOL_CONFIG
): number {
  const threatBonus = Math.max(0, (modifiers.threatLevel - 1) * 3);
  const timeBonus = Math.min(18, Math.floor(Math.max(0, elapsedSeconds) / 15) * 2);
  const rawTarget = (directorConfig.baseTargetActive + threatBonus + timeBonus) *
    Math.max(0.25, modifiers.maxActiveMultiplier);
  const hardPoolCap = Math.max(
    1,
    Math.floor(poolConfig.enemyCapacity * Math.min(1, Math.max(0.5, poolConfig.warnUtilizationRatio)))
  );
  return Math.max(1, Math.min(directorConfig.maxTargetActive, hardPoolCap, Math.round(rawTarget)));
}

export function computeDirectorSpawnInterval(
  elapsedSeconds: number,
  modifiers: ProgressionModifiers = DEFAULT_PROGRESSION_MODIFIERS,
  directorConfig: SpawnDirectorConfig = DEFAULT_SPAWN_DIRECTOR_CONFIG
): number {
  const timeDecay = Math.min(0.45, Math.max(0, elapsedSeconds) / 180);
  const rateScale = Math.max(0.25, modifiers.spawnRateMultiplier * (1 + timeDecay));
  const scaled = directorConfig.baseIntervalSeconds / rateScale;
  return Math.max(directorConfig.minIntervalSeconds, scaled);
}

export function pickSpawnArchetype(
  cursor: number,
  modifiers: ProgressionModifiers = DEFAULT_PROGRESSION_MODIFIERS
): EnemyArchetype {
  const total = Math.max(0.001, modifiers.runnerWeight + modifiers.skirmisherWeight);
  const runnerShare = modifiers.runnerWeight / total;
  const phase = ((cursor * 0.61803398875) % 1 + 1) % 1;
  return phase <= runnerShare ? 'runner' : 'skirmisher';
}

export function seedInitialEncounter(
  waveState: EnemyWaveSystemState,
  focusWorld: WorldPoint,
  arenaConfig: ArenaConfig = DEFAULT_ARENA_CONFIG,
  enemyConfig: EnemyConfig = DEFAULT_ENEMY_CONFIG,
  directorState?: SpawnDirectorState
): number {
  const seedAngles = [-0.55, 0.35, 2.55];
  let spawned = 0;
  for (let i = 0; i < seedAngles.length; i++) {
    const pos = computeRingSpawnPosition(focusWorld, seedAngles[i], arenaConfig, 0.25);
    const arch: EnemyArchetype = i === 1 ? 'skirmisher' : 'runner';
    const entity = spawnEnemy(waveState, arch, pos, arenaConfig, enemyConfig);
    if (entity) {
      spawned += 1;
      if (directorState) {
        directorState.totalSpawned += 1;
        directorState.spawnCursor += 1;
      }
    }
  }
  return spawned;
}

export function stepSpawnDirector(
  directorState: SpawnDirectorState,
  waveState: EnemyWaveSystemState,
  focusWorld: WorldPoint,
  dtSeconds: number,
  arenaConfig: ArenaConfig = DEFAULT_ARENA_CONFIG,
  enemyConfig: EnemyConfig = DEFAULT_ENEMY_CONFIG,
  modifiers: ProgressionModifiers = DEFAULT_PROGRESSION_MODIFIERS,
  directorConfig: SpawnDirectorConfig = DEFAULT_SPAWN_DIRECTOR_CONFIG,
  poolConfig: PoolConfig = DEFAULT_POOL_CONFIG
): number {
  const safeDt = Math.max(0, dtSeconds);
  directorState.elapsedSeconds += safeDt;

  const currentActive = waveState.enemyPool.getActiveCount();
  if (directorState.cooldownRemainingSeconds > 0) {
    // Allow early wave trigger if arena is completely cleared after first wave
    if (!(currentActive === 0 && directorState.waveIndex >= 1)) {
      directorState.cooldownRemainingSeconds = Math.max(
        0,
        directorState.cooldownRemainingSeconds - safeDt
      );
      return 0;
    }
  }

  const nextWaveNumber = directorState.waveIndex + 1;
  const waveCount = computeWaveEnemyCount(
    nextWaveNumber,
    directorConfig.baseWaveEnemyCount,
    directorConfig.waveGrowthRate,
    directorConfig.minWaveIncrease
  );
  const hpMultiplier = computeWaveHealthMultiplier(
    nextWaveNumber,
    directorConfig.hpBoostIntervalWaves,
    directorConfig.hpBoostRatePerInterval
  );

  const hardPoolCap = Math.max(
    1,
    Math.floor(poolConfig.enemyCapacity * Math.min(1, Math.max(0.5, poolConfig.warnUtilizationRatio)))
  );
  const availableSlots = Math.max(0, hardPoolCap - currentActive);
  if (availableSlots <= 0) {
    // Prevent permanent wave stall when pool is saturated: advance wave tier after short retry window
    directorState.waveIndex = nextWaveNumber;
    directorState.lastWaveSpawnCount = 0;
    directorState.cooldownRemainingSeconds = 2.5;
    return 0;
  }

  const toSpawn = Math.min(waveCount, availableSlots);
  let spawned = 0;
  for (let i = 0; i < toSpawn; i++) {
    const angle = directorState.spawnCursor * 2.399963229728653;
    const progress = ((directorState.spawnCursor % 5) / 4) * 0.75 + 0.15;
    const pos = computeRingSpawnPosition(focusWorld, angle, arenaConfig, progress);
    const arch = pickSpawnArchetype(directorState.spawnCursor, modifiers);
    const entity = spawnEnemy(waveState, arch, pos, arenaConfig, enemyConfig);
    directorState.spawnCursor += 1;
    if (!entity) {
      break;
    }
    if (hpMultiplier > 1) {
      entity.hp = Math.max(1, Math.round(entity.hp * hpMultiplier));
    }
    spawned += 1;
    directorState.totalSpawned += 1;
  }

  if (spawned > 0) {
    directorState.waveIndex = nextWaveNumber;
    directorState.lastWaveSpawnCount = spawned;
    directorState.cooldownRemainingSeconds = Math.max(5, spawned);
  }
  return spawned;
}
