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

test('ATC-06B-FAN-01: sweeping LMB aim in a half-circle keeps projectiles within sight ellipse and maxRangeTiles', () => {
  const weaponCfg = { ...DEFAULT_WEAPON_CONFIG, rangeMode: 'circle_clip', fireCooldownSeconds: 0.02, projectileSpeedWorldPerSec: 40 };
  const state = createPrimaryWeaponState(weaponCfg);
  const player = { x: 64, y: 64 };
  const sightRadius = 15;
  const baseEllipse = computeIsoEllipseRadiiFromArena(sightRadius, DEFAULT_ARENA_CONFIG);
  const clipEllipse = scaleIsoEllipseRadii(baseEllipse, 1.045);

  // Fire across a 180-degree sweep while playerWorld stays anchored
  for (let i = 0; i <= 18; i++) {
    const angle = (i / 18) * Math.PI;
    const target = { x: player.x + Math.cos(angle) * 20, y: player.y + Math.sin(angle) * 20 };
    stepPrimaryWeapon(state, player, target, true, 0.02, weaponCfg, DEFAULT_MOVEMENT_CONFIG, sightRadius);
    stepProjectiles(state.pool, 0.05, DEFAULT_ARENA_CONFIG, DEFAULT_MOVEMENT_CONFIG, {
      rangeMode: 'circle_clip',
      playerWorld: player,
      circleRadiusTiles: sightRadius,
      isoEllipseRadiusTiles: baseEllipse,
      clipMarginFactor: 1.045
    });

    for (const p of state.pool.getAllItems()) {
      if (!p.active) continue;
      assert.ok(p.traveledDistanceTiles <= p.maxRangeTiles + 1e-4, 'projectile exceeded maxRangeTiles');
      assert.equal(
        isOutsidePlayerCircle(p.worldPos, player, sightRadius * 1.045, clipEllipse),
        false,
        'projectile escaped FoW clip ellipse during sweep'
      );
    }
  }
});
