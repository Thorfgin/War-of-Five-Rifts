import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeEffectiveWeaponRangeTiles,
  createWeaponConfig
} from '../../.test-build/src/config/weaponConfig.js';
import {
  computeEllipseExitHitT,
  createPrimaryWeaponState,
  stepPrimaryWeapon,
  stepProjectiles
} from '../../.test-build/src/gameplay/primaryWeapon.js';
import { DEFAULT_ARENA_CONFIG } from '../../.test-build/src/config/arenaConfig.js';
import { DEFAULT_MOVEMENT_CONFIG } from '../../.test-build/src/config/movementConfig.js';

test('ATC-06B-R1: computeEllipseExitHitT computes exact t in [0,1] for 0 and 180 deg crossings', () => {
  const center = { x: 20, y: 20 };
  const radii = { rx: 10, ry: 5 };

  const tForward = computeEllipseExitHitT({ x: 25, y: 20 }, { x: 35, y: 20 }, center, radii);
  assert.ok(tForward !== null && Math.abs(tForward - 0.5) < 1e-6);

  const tReverse = computeEllipseExitHitT({ x: 15, y: 20 }, { x: 5, y: 20 }, center, radii);
  assert.ok(tReverse !== null && Math.abs(tReverse - 0.5) < 1e-6);
});

test('ATC-06B-R2: circle_clip clamps and recycles projectiles symmetrically on ellipse boundary', () => {
  const cfg = createWeaponConfig({
    poolCapacity: 16,
    fireCooldownSeconds: 0.01,
    projectileSpeedWorldPerSec: 20,
    projectileLifetimeSeconds: 5,
    baseRangeTiles: 10,
    rangeMode: 'circle_clip'
  });
  const state = createPrimaryWeaponState(cfg);
  stepPrimaryWeapon(state, { x: 20, y: 20 }, { x: 30, y: 20 }, true, 0.016, cfg, DEFAULT_MOVEMENT_CONFIG, 10);

  const active = stepProjectiles(
    state.pool,
    0.75,
    DEFAULT_ARENA_CONFIG,
    { ...DEFAULT_MOVEMENT_CONFIG, maxDeltaSeconds: 2 },
    {
      rangeMode: 'circle_clip',
      playerWorld: { x: 20, y: 20 },
      circleRadiusTiles: 10,
      isoEllipseRadiusTiles: { rx: 10, ry: 5 }
    }
  );
  assert.equal(active, 0);
  assert.equal(state.pool.getActiveCount(), 0);
});

test('ATC-06B-R3: world_range preserves fixed weapon range and % bonus scaling', () => {
  const cfg = createWeaponConfig({
    poolCapacity: 16,
    fireCooldownSeconds: 0.01,
    projectileSpeedWorldPerSec: 20,
    projectileLifetimeSeconds: 5,
    baseRangeTiles: 10,
    rangeBonusPct: 0.5,
    rangeMode: 'world_range'
  });
  assert.equal(computeEffectiveWeaponRangeTiles(cfg, 10), 15);

  const state = createPrimaryWeaponState(cfg);
  stepPrimaryWeapon(state, { x: 20, y: 20 }, { x: 30, y: 20 }, true, 0.016, cfg, DEFAULT_MOVEMENT_CONFIG, 10);

  assert.equal(
    stepProjectiles(state.pool, 0.5, DEFAULT_ARENA_CONFIG, { ...DEFAULT_MOVEMENT_CONFIG, maxDeltaSeconds: 2 }, {
      rangeMode: 'world_range',
      playerWorld: { x: 35, y: 20 }
    }),
    1
  );

  assert.equal(
    stepProjectiles(state.pool, 0.5, DEFAULT_ARENA_CONFIG, { ...DEFAULT_MOVEMENT_CONFIG, maxDeltaSeconds: 2 }, {
      rangeMode: 'world_range',
      playerWorld: { x: 35, y: 20 }
    }),
    0
  );
});

test('ATC-06B-R4: circle_clip also recycles projectiles crossing fogRadiusTiles', () => {
  const cfg = createWeaponConfig({
    poolCapacity: 16,
    fireCooldownSeconds: 0.01,
    projectileSpeedWorldPerSec: 20,
    projectileLifetimeSeconds: 5,
    baseRangeTiles: 20,
    rangeMode: 'circle_clip'
  });
  const state = createPrimaryWeaponState(cfg);
  stepPrimaryWeapon(state, { x: 20, y: 20 }, { x: 30, y: 20 }, true, 0.016, cfg, DEFAULT_MOVEMENT_CONFIG, 20);

  const active = stepProjectiles(
    state.pool,
    0.5,
    DEFAULT_ARENA_CONFIG,
    { ...DEFAULT_MOVEMENT_CONFIG, maxDeltaSeconds: 2 },
    {
      rangeMode: 'circle_clip',
      playerWorld: { x: 20, y: 20 },
      fogRadiusTiles: 8
    }
  );
  assert.equal(active, 0);
  assert.equal(state.pool.getActiveCount(), 0);
});
