export type EnemyArchetype = 'runner' | 'skirmisher';

export interface EnemyConfig {
  enemyPoolCapacity: number;
  enemyProjectilePoolCapacity: number;
  runnerSpeedWorldPerSec: number;
  runnerMaxHp: number;
  runnerRadiusX: number;
  runnerRadiusY: number;
  skirmisherSpeedWorldPerSec: number;
  skirmisherMaxHp: number;
  skirmisherRadiusX: number;
  skirmisherRadiusY: number;
  skirmisherAttackCooldownSeconds: number;
  skirmisherAttackRangeWorld: number;
  radialProjectileCount: number;
  radialSpreadRadians: number;
  enemyProjectileSpeedWorldPerSec: number;
  enemyProjectileLifetimeSeconds: number;
  enemyProjectileRadiusX: number;
  enemyProjectileRadiusY: number;
  playerHitInvulnSeconds: number;
  runnerColor: number;
  skirmisherColor: number;
  enemyProjectileColor: number;
}

export const DEFAULT_ENEMY_CONFIG: EnemyConfig = {
  enemyPoolCapacity: 64,
  enemyProjectilePoolCapacity: 256,
  runnerSpeedWorldPerSec: 4.4,
  runnerMaxHp: 30,
  runnerRadiusX: 0.48,
  runnerRadiusY: 0.36,
  skirmisherSpeedWorldPerSec: 2.2,
  skirmisherMaxHp: 45,
  skirmisherRadiusX: 0.56,
  skirmisherRadiusY: 0.42,
  skirmisherAttackCooldownSeconds: 1.35,
  skirmisherAttackRangeWorld: 11.5,
  radialProjectileCount: 6,
  radialSpreadRadians: Math.PI * 2,
  enemyProjectileSpeedWorldPerSec: 9.5,
  enemyProjectileLifetimeSeconds: 2.2,
  enemyProjectileRadiusX: 0.2,
  enemyProjectileRadiusY: 0.15,
  playerHitInvulnSeconds: 0.75,
  runnerColor: 0xef4444,
  skirmisherColor: 0xa855f7,
  enemyProjectileColor: 0xdc2626
};

export function createEnemyConfig(overrides: Partial<EnemyConfig> = {}): EnemyConfig {
  return {
    ...DEFAULT_ENEMY_CONFIG,
    ...overrides
  };
}
