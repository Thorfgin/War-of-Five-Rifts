import test from 'node:test';
import assert from 'node:assert/strict';
import { createArenaConfig } from '../../.test-build/src/config/arenaConfig.js';
import { createMovementConfig } from '../../.test-build/src/config/movementConfig.js';
import { createWeaponConfig } from '../../.test-build/src/config/weaponConfig.js';
import { screenToWorld, worldToScreen } from '../../.test-build/src/math/isometry.js';
import {
  computeAimVectorFromWorld,
  createPrimaryWeaponState,
  stepPrimaryWeapon,
  stepProjectiles
} from '../../.test-build/src/gameplay/primaryWeapon.js';

test('ATC-04-01: screenToWorld aim vector is unit-length and tracks pointer world position', () => {
  const arenaCfg = createArenaConfig({ cols: 64, rows: 32, tileWidth: 32, tileHeight: 16, originX: 0, originY: 120 });
  const origin = { x: 32, y: 16 };
  const targetScreen = worldToScreen({ x: 42, y: 26 }, arenaCfg);
  const targetWorld = screenToWorld(targetScreen, arenaCfg);
  const aim = computeAimVectorFromWorld(origin, targetWorld);

  const len = Math.hypot(aim.x, aim.y);
  assert.ok(Math.abs(len - 1) < 1e-9, `Expected unit length, got ${len}`);
  assert.ok(aim.x > 0 && aim.y > 0, `Expected positive aim vector towards (42, 26), got (${aim.x}, ${aim.y})`);

  const samePointAim = computeAimVectorFromWorld(origin, origin, { x: 0, y: -1 });
  assert.deepEqual(samePointAim, { x: 0, y: -1 });
});

test('ATC-04-02: primary weapon enforces fire cooldown with clamped delta', () => {
  const weaponCfg = createWeaponConfig({ fireCooldownSeconds: 0.2, poolCapacity: 16 });
  const moveCfg = createMovementConfig({ maxDeltaSeconds: 0.05 });
  const weapon = createPrimaryWeaponState(weaponCfg);

  const shot1 = stepPrimaryWeapon(weapon, { x: 10, y: 10 }, { x: 20, y: 10 }, true, 0.05, weaponCfg, moveCfg);
  assert.equal(shot1, true);
  assert.equal(weapon.pool.getActiveCount(), 1);

  // Too soon after first shot
  const shot2 = stepPrimaryWeapon(weapon, { x: 10, y: 10 }, { x: 20, y: 10 }, true, 0.05, weaponCfg, moveCfg);
  assert.equal(shot2, false);

  // Advance across remaining cooldown via clamped steps (4 * 0.05s = 0.20s)
  for (let i = 0; i < 4; i++) {
    stepPrimaryWeapon(weapon, { x: 10, y: 10 }, { x: 20, y: 10 }, false, 0.05, weaponCfg, moveCfg);
  }

  const shot3 = stepPrimaryWeapon(weapon, { x: 10, y: 10 }, { x: 20, y: 10 }, true, 0.05, weaponCfg, moveCfg);
  assert.equal(shot3, true);
  assert.equal(weapon.pool.getActiveCount(), 2);
});

test('ATC-04-03: ObjectPool reuses slots, respects capacity, and recycles expired/out-of-bounds projectiles', () => {
  const arenaCfg = createArenaConfig({ cols: 20, rows: 20 });
  const weaponCfg = createWeaponConfig({
    fireCooldownSeconds: 0,
    projectileSpeedWorldPerSec: 10,
    projectileLifetimeSeconds: 0.1,
    poolCapacity: 2
  });
  const moveCfg = createMovementConfig({ maxDeltaSeconds: 0.05 });
  const weapon = createPrimaryWeaponState(weaponCfg);

  assert.equal(weapon.pool.getCapacity(), 2);
  assert.equal(stepPrimaryWeapon(weapon, { x: 10, y: 10 }, { x: 15, y: 10 }, true, 0.05, weaponCfg, moveCfg), true);
  assert.equal(stepPrimaryWeapon(weapon, { x: 10, y: 10 }, { x: 15, y: 10 }, true, 0.05, weaponCfg, moveCfg), true);
  // Pool full -> returns false without exceeding capacity
  assert.equal(stepPrimaryWeapon(weapon, { x: 10, y: 10 }, { x: 15, y: 10 }, true, 0.05, weaponCfg, moveCfg), false);
  assert.equal(weapon.pool.getActiveCount(), 2);

  // Advance past lifetime (0.1s) so both projectiles recycle
  stepProjectiles(weapon.pool, 0.05, arenaCfg, moveCfg);
  stepProjectiles(weapon.pool, 0.05, arenaCfg, moveCfg);
  assert.equal(weapon.pool.getActiveCount(), 0);

  // Slot can be acquired again cleanly
  assert.equal(stepPrimaryWeapon(weapon, { x: 19.8, y: 10 }, { x: 25, y: 10 }, true, 0.05, weaponCfg, moveCfg), true);
  const remaining = stepProjectiles(weapon.pool, 0.05, arenaCfg, moveCfg);
  assert.equal(remaining, 0);
});
