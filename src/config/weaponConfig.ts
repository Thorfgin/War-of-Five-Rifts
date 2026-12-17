export interface WeaponConfig {
  fireCooldownSeconds: number;
  projectileSpeedWorldPerSec: number;
  projectileLifetimeSeconds: number;
  projectileRadiusX: number;
  projectileRadiusY: number;
  poolCapacity: number;
  projectileColor: number;
  projectileCoreColor: number;
}

export const DEFAULT_WEAPON_CONFIG: WeaponConfig = {
  fireCooldownSeconds: 0.16,
  projectileSpeedWorldPerSec: 18.0,
  projectileLifetimeSeconds: 1.4,
  projectileRadiusX: 0.2,
  projectileRadiusY: 0.15,
  poolCapacity: 256,
  projectileColor: 0xf97316,
  projectileCoreColor: 0xfef08a
};

export function createWeaponConfig(overrides: Partial<WeaponConfig> = {}): WeaponConfig {
  return {
    ...DEFAULT_WEAPON_CONFIG,
    ...overrides
  };
}
