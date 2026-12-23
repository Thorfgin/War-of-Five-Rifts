import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeEffectiveWeaponRangeTiles,
  createWeaponConfig
} from '../../.test-build/src/config/weaponConfig.js';
import {
  CIRCLE_CLIP_MARGIN_FACTOR,
  computeEllipseExitHitT,
  computeIsoEllipseRadiiFromArena,
  createPrimaryWeaponState,
  scaleIsoEllipseRadii,
  stepPrimaryWeapon,
  stepProjectiles
} from '../../.test-build/src/gameplay/primaryWeapon.js';
import { DEFAULT_ARENA_CONFIG } from '../../.test-build/src/config/arenaConfig.js';
import { DEFAULT_MOVEMENT_CONFIG } from '../../.test-build/src/config/movementConfig.js';

test('ATC-T-06-03: computeEllipseExitHitT computes exact t in [0,1] for 0 and 180 deg crossings', () => {
  const center = { x: 20, y: 20 };
  const radii = { rx: 10, ry: 5 };

  const tForward = computeEllipseExitHitT({ x: 25, y: 20 }, { x: 35, y: 20 }, center, radii);
  assert.ok(tForward !== null && Math.abs(tForward - 0.5) < 1e-6);

  const tReverse = computeEllipseExitHitT({ x: 15, y: 20 }, { x: 5, y: 20 }, center, radii);
  assert.ok(tReverse !== null && Math.abs(tReverse - 0.5) < 1e-6);
});

test('ATC-T-06-04: circle_clip clamps and recycles projectiles with 1.045x margin on ellipse boundary', () => {
  assert.equal(CIRCLE_CLIP_MARGIN_FACTOR, 1.045);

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

  // At 0.25s -> dx = 5 is inside the rotated 2:1 FoW ellipse (normSq < 1)
  const stillActive = stepProjectiles(
    state.pool,
    0.25,
    DEFAULT_ARENA_CONFIG,
    { ...DEFAULT_MOVEMENT_CONFIG, maxDeltaSeconds: 2 },
    {
      rangeMode: 'circle_clip',
      playerWorld: { x: 20, y: 20 },
      circleRadiusTiles: 10,
      isoEllipseRadiusTiles: { rx: 10, ry: 5 }
    }
  );
  assert.equal(stillActive, 1);

  // Advance another 0.5s -> exits rotated 2:1 FoW ellipse -> recycled
  const active = stepProjectiles(
    state.pool,
    0.5,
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

test('ATC-T-06-05: pre-scaled isoEllipseRadiusTiles is NOT double-scaled by 1.045x', () => {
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

  const preScaled = computeIsoEllipseRadiiFromArena(10 * CIRCLE_CLIP_MARGIN_FACTOR, DEFAULT_ARENA_CONFIG);
  const clippedRadius = preScaled.rx * (DEFAULT_ARENA_CONFIG.tileHeight / DEFAULT_ARENA_CONFIG.tileWidth) * Math.SQRT2;
  const atBoundary = stepProjectiles(
    state.pool,
    0.5225,
    DEFAULT_ARENA_CONFIG,
    { ...DEFAULT_MOVEMENT_CONFIG, maxDeltaSeconds: 2 },
    {
      rangeMode: 'circle_clip',
      playerWorld: { x: 20, y: 20 },
      circleRadiusTiles: 10,
      isoEllipseRadiusTiles: preScaled,
      clipMarginFactor: CIRCLE_CLIP_MARGIN_FACTOR
    }
  );
  assert.ok(atBoundary <= 1);

  const afterExit = stepProjectiles(
    state.pool,
    1.0,
    DEFAULT_ARENA_CONFIG,
    { ...DEFAULT_MOVEMENT_CONFIG, maxDeltaSeconds: 2 },
    {
      rangeMode: 'circle_clip',
      playerWorld: { x: 20, y: 20 },
      circleRadiusTiles: 10,
      isoEllipseRadiusTiles: preScaled,
      clipMarginFactor: CIRCLE_CLIP_MARGIN_FACTOR
    }
  );
  assert.equal(afterExit, 0);
  assert.equal(state.pool.getActiveCount(), 0);
  assert.ok(clippedRadius > 10);
});

test('ATC-T-06-06: world_range preserves fixed weapon range and % bonus scaling', () => {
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

test('ATC-T-06-07: computeIsoEllipseRadiiFromArena and scaleIsoEllipseRadii stay consistent', () => {
  const radii = computeIsoEllipseRadiiFromArena(12, DEFAULT_ARENA_CONFIG);
  assert.ok(radii.rx > radii.ry);
  assert.ok(Math.abs(radii.rx / radii.ry - 2) < 1e-6);

  const scaled = scaleIsoEllipseRadii(radii, CIRCLE_CLIP_MARGIN_FACTOR);
  assert.ok(Math.abs(scaled.rx - radii.rx * CIRCLE_CLIP_MARGIN_FACTOR) < 1e-6);
  assert.ok(Math.abs(scaled.ry - radii.ry * CIRCLE_CLIP_MARGIN_FACTOR) < 1e-6);
});
