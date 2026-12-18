import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeIsoSightEllipseExitT,
  createIsoSightEllipseSpec,
  isInsideIsoSightEllipse
} from '../../.test-build/src/gameplay/isoSightEllipse.js';
import { DEFAULT_ARENA_CONFIG } from '../../.test-build/src/config/arenaConfig.js';
import {
  createPrimaryWeaponState,
  stepPrimaryWeapon,
  stepProjectiles
} from '../../.test-build/src/gameplay/primaryWeapon.js';
import { DEFAULT_MOVEMENT_CONFIG } from '../../.test-build/src/config/movementConfig.js';
import { DEFAULT_WEAPON_CONFIG } from '../../.test-build/src/config/weaponConfig.js';

test('ATC-06B-ISO-INTERSECT-01: swept intersection clips exits and recycles outside projectiles', () => {
  const center = { x: 64, y: 64 };
  const spec = createIsoSightEllipseSpec(center, 15, DEFAULT_ARENA_CONFIG, 1.045);

  assert.equal(isInsideIsoSightEllipse(center, spec), true);
  const exitT = computeIsoSightEllipseExitT(center, { x: 120, y: 64 }, spec);
  assert.ok(exitT !== null && exitT > 0 && exitT <= 1);

  const weaponCfg = {
    ...DEFAULT_WEAPON_CONFIG,
    rangeMode: 'circle_clip',
    fireCooldownSeconds: 0.02,
    projectileSpeedWorldPerSec: 60
  };
  const state = createPrimaryWeaponState(weaponCfg);
  stepPrimaryWeapon(state, center, { x: 90, y: 90 }, true, 0.02, weaponCfg, DEFAULT_MOVEMENT_CONFIG, 15);
  for (let i = 0; i < 6; i++) {
    stepProjectiles(state.pool, 0.05, DEFAULT_ARENA_CONFIG, DEFAULT_MOVEMENT_CONFIG, {
      rangeMode: 'circle_clip',
      playerWorld: { x: 64, y: 74 },
      circleRadiusTiles: 15,
      clipMarginFactor: 1.045
    });
  }

  for (const p of state.pool.getAllItems()) {
    assert.equal(p.active, false, 'projectile crossing ellipse should be recycled');
  }
});
