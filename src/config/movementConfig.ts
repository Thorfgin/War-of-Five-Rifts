export interface MovementConfig {
  moveSpeedWorldPerSec: number;
  maxDeltaSeconds: number;
  groundHitboxRadiusX: number;
  groundHitboxRadiusY: number;
  playerColor: number;
  hitboxColor: number;
  showDebugCoords: boolean;
}

export const DEFAULT_MOVEMENT_CONFIG: MovementConfig = {
  moveSpeedWorldPerSec: 6.5,
  maxDeltaSeconds: 0.05,
  groundHitboxRadiusX: 0.32,
  groundHitboxRadiusY: 0.22,
  playerColor: 0x38bdf8,
  hitboxColor: 0xf97316,
  showDebugCoords: true
};

export function createMovementConfig(overrides: Partial<MovementConfig> = {}): MovementConfig {
  return {
    ...DEFAULT_MOVEMENT_CONFIG,
    ...overrides
  };
}
