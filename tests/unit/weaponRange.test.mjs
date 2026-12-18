import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeEffectiveWeaponRangeTiles,
  createWeaponConfig,
  DEFAULT_WEAPON_CONFIG
} from '../../.test-build/src/config/weaponConfig.js';
import {
  createPrimaryWeaponState,
  isOutsidePlayerCircle,
  stepPrimaryWeapon,
  stepProjectiles
} from '../../.test-build/src/gameplay/primaryWeapon.js';
import { DEFAULT_ARENA_CONFIG } from '../../.test-build/src/config/arenaConfig.js';
import { DEFAULT_MOVEMENT_CONFIG } from '../../.test-build/src/config/movementConfig.js';

test('ATC-06B-01: computeEffectiveWeaponRangeTiles aligns with sight radius and applies % bonus', () => {
  const baseCfg = createWeaponConfig({ baseRangeTiles: 12, rangeBonusPct: 0 });
  assert.equal(computeEffectiveWeaponRangeTiles(baseCfg, 12), 12);

  const buffedCfg = createWeaponConfig({ baseRangeTiles: 12, rangeBonusPct: 0.5 });
  assert.equal(computeEffectiveWeaponRangeTiles(buffedCfg, 12), 18);
});

test('ATC-06B-02: Projectiles recycle at maxRangeTiles when no circle bounds are passed', () => {
  const cfg = createWeaponConfig({
    poolCapacity: 16,
    fireCooldownSeconds: 0.01,
    projectileSpeedWorldPerSec: 100,
    projectileLifetimeSeconds: 5,
    baseRangeTiles: 12,
    rangeBonusPct: 0
  });
  const state = createPrimaryWeaponState(cfg);
  const fired = stepPrimaryWeapon(
    state,
    { x: 32, y: 32 },
    { x: 42, y: 32 },
    true,
    0.016,
    cfg,
    DEFAULT_MOVEMENT_CONFIG,
    12
  );
  assert.equal(fired, true);
  assert.equal(state.pool.getActiveCount(), 1);

  const activeMid = stepProjectiles(state.pool, 0.05, DEFAULT_ARENA_CONFIG, {
    ...DEFAULT_MOVEMENT_CONFIG,
    maxDeltaSeconds: 0.25
  });
  assert.equal(activeMid, 1);

  const activeEnd = stepProjectiles(state.pool, 0.10, DEFAULT_ARENA_CONFIG, {
    ...DEFAULT_MOVEMENT_CONFIG,
    maxDeltaSeconds: 0.25
  });
  assert.equal(activeEnd, 0);
  assert.equal(state.pool.getActiveCount(), 0);
  assert.equal(DEFAULT_WEAPON_CONFIG.rangeBonusPct, 0);
});

test('ATC-06B-03: Isometric ellipse bounds recycle projectiles symmetrically in all directions', () => {
  const cfg = createWeaponConfig({
    poolCapacity: 16,
    fireCooldownSeconds: 0.01,
    projectileSpeedWorldPerSec: 10,
    projectileLifetimeSeconds: 5,
    baseRangeTiles: 20,
    rangeBonusPct: 0
  });

  const state = createPrimaryWeaponState(cfg);
  stepPrimaryWeapon(state, { x: 20, y: 20 }, { x: 30, y: 20 }, true, 0.016, cfg, DEFAULT_MOVEMENT_CONFIG, 12);

  // Inside 2:1 ellipse (rx=12, ry=6): x moves from 20 -> 25 (dx=5 < 12)
  stepProjectiles(state.pool, 0.5, DEFAULT_ARENA_CONFIG, { ...DEFAULT_MOVEMENT_CONFIG, maxDeltaSeconds: 2 }, {
    playerWorld: { x: 20, y: 20 },
    circleRadiusTiles: 12,
    isoEllipseRadiusTiles: { rx: 12, ry: 6 }
  });
  assert.equal(state.pool.getActiveCount(), 1);

  // Outside rx=12: x moves from 25 -> 34 (dx=14 >= 12) -> released
  stepProjectiles(state.pool, 0.9, DEFAULT_ARENA_CONFIG, { ...DEFAULT_MOVEMENT_CONFIG, maxDeltaSeconds: 2 }, {
    playerWorld: { x: 20, y: 20 },
    circleRadiusTiles: 12,
    isoEllipseRadiusTiles: { rx: 12, ry: 6 }
  });
  assert.equal(state.pool.getActiveCount(), 0);

  assert.equal(isOutsidePlayerCircle({ x: 32, y: 20 }, { x: 20, y: 20 }, 12, { rx: 12, ry: 6 }), true);
  assert.equal(isOutsidePlayerCircle({ x: 20, y: 25 }, { x: 20, y: 20 }, 12, { rx: 12, ry: 6 }), false);
});
