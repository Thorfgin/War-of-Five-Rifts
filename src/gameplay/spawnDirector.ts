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
}

export const DEFAULT_SPAWN_DIRECTOR_CONFIG: SpawnDirectorConfig = {
  baseIntervalSeconds: 1.25,
  minIntervalSeconds: 0.45,
  baseTargetActive: 12,
  maxTargetActive: 32,
  burstSize: 2,
  ringFadeMarginTiles: 2.5
};

export interface SpawnDirectorState {
  elapsedSeconds: number;
  cooldownRemainingSeconds: number;
  waveIndex: number;
  spawnCursor: number;
  totalSpawned: number;
}

export function createSpawnDirectorState(): SpawnDirectorState {
  return {
    elapsedSeconds: 0,
    cooldownRemainingSeconds: 0,
    waveIndex: 0,
    spawnCursor: 0,
    totalSpawned: 0
  };
}

export function computeDirectorTargetActiveCount(
  elapsedSeconds: number,
  modifiers: ProgressionModifiers = DEFAULT_PROGRESSION_MODIFIERS,
  directorConfig: SpawnDirectorConfig = DEFAULT_SPAWN_DIRECTOR_CONFIG,
  poolConfig: PoolConfig = DEFAULT_POOL_CONFIG
): number {
  const threatBonus = Math.max(0, (modifiers.threatLevel - 1) * 3);
  const timeBonus = Math.min(14, Math.floor(Math.max(0, elapsedSeconds) / 15) * 2);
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

  if (directorState.cooldownRemainingSeconds > 0) {
    directorState.cooldownRemainingSeconds = Math.max(
      0,
      directorState.cooldownRemainingSeconds - safeDt
    );
    return 0;
  }

  const targetActive = computeDirectorTargetActiveCount(
    directorState.elapsedSeconds,
    modifiers,
    directorConfig,
    poolConfig
  );
  const currentActive = waveState.enemyPool.getActiveCount();
  if (currentActive >= targetActive) {
    return 0;
  }

  const needed = Math.min(
    directorConfig.burstSize + Math.floor(Math.max(0, modifiers.threatLevel - 1) * 0.5),
    targetActive - currentActive
  );

  let spawned = 0;
  for (let i = 0; i < needed; i++) {
    const angle = directorState.spawnCursor * 2.399963229728653;
    const progress = ((directorState.spawnCursor % 5) / 4) * 0.75 + 0.15;
    const pos = computeRingSpawnPosition(focusWorld, angle, arenaConfig, progress);
    const arch = pickSpawnArchetype(directorState.spawnCursor, modifiers);
    const entity = spawnEnemy(waveState, arch, pos, arenaConfig, enemyConfig);
    directorState.spawnCursor += 1;
    if (!entity) {
      break;
    }
    spawned += 1;
    directorState.totalSpawned += 1;
  }

  if (spawned > 0) {
    directorState.waveIndex += 1;
    directorState.cooldownRemainingSeconds = computeDirectorSpawnInterval(
      directorState.elapsedSeconds,
      modifiers,
      directorConfig
    );
  }
  return spawned;
}
