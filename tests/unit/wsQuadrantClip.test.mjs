import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeIsoEllipseRadiiFromArena,
  createPrimaryWeaponState,
  isOutsidePlayerCircle,
  scaleIsoEllipseRadii,
  stepPrimaryWeapon,
  stepProjectiles
} from '../../.test-build/src/gameplay/primaryWeapon.js';
import { DEFAULT_ARENA_CONFIG } from '../../.test-build/src/config/arenaConfig.js';
import { DEFAULT_MOVEMENT_CONFIG } from '../../.test-build/src/config/movementConfig.js';
import { DEFAULT_WEAPON_CONFIG } from '../../.test-build/src/config/weaponConfig.js';

test('ATC-06B-WS-01: pure W/S movement with opposite-quadrant aim recycles projectiles cleanly', () => {
  const weaponCfg = {
    ...DEFAULT_WEAPON_CONFIG,
    rangeMode: 'circle_clip',
    fireCooldownSeconds: 0.02,
    projectileSpeedWorldPerSec: 36
  };
  const state = createPrimaryWeaponState(weaponCfg);
  const sightRadius = 15;
  const baseEllipse = computeIsoEllipseRadiiFromArena(sightRadius, DEFAULT_ARENA_CONFIG);
  const clipEllipse = scaleIsoEllipseRadii(baseEllipse, 1.045);

  // Case A: muis 9-12u (dx < 0, dy < 0), speler beweegt S (y stijgt)
  let player = { x: 64, y: 64 };
  for (let i = 0; i < 20; i++) {
    player = { x: player.x, y: player.y + 0.4 };
    const aim = { x: player.x - 10, y: player.y - 10 };
    stepPrimaryWeapon(state, player, aim, true, 0.02, weaponCfg, DEFAULT_MOVEMENT_CONFIG, sightRadius);
    stepProjectiles(state.pool, 0.05, DEFAULT_ARENA_CONFIG, DEFAULT_MOVEMENT_CONFIG, {
      rangeMode: 'circle_clip',
      playerWorld: player,
      circleRadiusTiles: sightRadius,
      isoEllipseRadiusTiles: baseEllipse,
      clipMarginFactor: 1.045
    });
    for (const p of state.pool.getAllItems()) {
      if (!p.active) continue;
      assert.equal(
        isOutsidePlayerCircle(p.worldPos, player, sightRadius * 1.045, clipEllipse),
        false
      );
    }
  }

  // Case B: muis 3-6u (dx > 0, dy > 0), speler beweegt W (y daalt)
  for (let i = 0; i < 20; i++) {
    player = { x: player.x, y: player.y - 0.4 };
    const aim = { x: player.x + 10, y: player.y + 10 };
    stepPrimaryWeapon(state, player, aim, true, 0.02, weaponCfg, DEFAULT_MOVEMENT_CONFIG, sightRadius);
    stepProjectiles(state.pool, 0.05, DEFAULT_ARENA_CONFIG, DEFAULT_MOVEMENT_CONFIG, {
      rangeMode: 'circle_clip',
      playerWorld: player,
      circleRadiusTiles: sightRadius,
      isoEllipseRadiusTiles: baseEllipse,
      clipMarginFactor: 1.045
    });
    for (const p of state.pool.getAllItems()) {
      if (!p.active) continue;
      assert.equal(
        isOutsidePlayerCircle(p.worldPos, player, sightRadius * 1.045, clipEllipse),
        false
      );
    }
  }
});
