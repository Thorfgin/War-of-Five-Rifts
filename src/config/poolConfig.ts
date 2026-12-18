export interface PoolConfig {
  readonly playerProjectileCapacity: number;
  readonly enemyCapacity: number;
  readonly enemyProjectileCapacity: number;
  readonly warnUtilizationRatio: number;
}

export const DEFAULT_POOL_CONFIG: PoolConfig = {
  playerProjectileCapacity: 256,
  enemyCapacity: 64,
  enemyProjectileCapacity: 512,
  warnUtilizationRatio: 0.9
};

export function createPoolConfig(overrides?: Partial<PoolConfig>): PoolConfig {
  return {
    ...DEFAULT_POOL_CONFIG,
    ...(overrides ?? {})
  };
}
