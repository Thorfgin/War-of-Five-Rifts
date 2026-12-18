export type RangeMode = 'world_range' | 'circle_clip';

export interface WeaponConfig {
  readonly poolCapacity: number;
  readonly fireCooldownSeconds: number;
  readonly projectileSpeedWorldPerSec: number;
  readonly projectileLifetimeSeconds: number;
  readonly projectileRadiusX: number;
  readonly projectileRadiusY: number;
  readonly projectileColor: number;
  readonly projectileCoreColor: number;
  readonly baseRangeTiles: number;
  readonly rangeBonusPct: number;
  readonly rangeMode: RangeMode;
}

export const DEFAULT_WEAPON_CONFIG: WeaponConfig = {
  poolCapacity: 256,
  fireCooldownSeconds: 0.16,
  projectileSpeedWorldPerSec: 18,
  projectileLifetimeSeconds: 1.4,
  projectileRadiusX: 0.25,
  projectileRadiusY: 0.25,
  projectileColor: 0xf97316,
  projectileCoreColor: 0xfef08a,
  baseRangeTiles: 12,
  rangeBonusPct: 0,
  rangeMode: 'circle_clip'
};

export function createWeaponConfig(overrides?: Partial<WeaponConfig>): WeaponConfig {
  const merged = {
    ...DEFAULT_WEAPON_CONFIG,
    ...(overrides ?? {})
  };
  return {
    ...merged,
    baseRangeTiles: Math.max(0.5, merged.baseRangeTiles),
    rangeBonusPct: Math.max(-0.9, merged.rangeBonusPct),
    rangeMode: merged.rangeMode === 'world_range' ? 'world_range' : 'circle_clip'
  };
}

export function computeEffectiveWeaponRangeTiles(
  weaponConfig: WeaponConfig = DEFAULT_WEAPON_CONFIG,
  sightRadiusTiles?: number
): number {
  const base =
    typeof weaponConfig.baseRangeTiles === 'number' && weaponConfig.baseRangeTiles > 0
      ? weaponConfig.baseRangeTiles
      : typeof sightRadiusTiles === 'number' && sightRadiusTiles > 0
        ? sightRadiusTiles
        : DEFAULT_WEAPON_CONFIG.baseRangeTiles;
  const bonusPct =
    typeof weaponConfig.rangeBonusPct === 'number'
      ? Math.max(-0.9, weaponConfig.rangeBonusPct)
      : 0;
  return Math.max(0.5, base * (1 + bonusPct));
}
