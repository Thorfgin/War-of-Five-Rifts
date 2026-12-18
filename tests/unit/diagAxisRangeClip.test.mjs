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

test('ATC-06B-DIAG-WA-SD-01: W+A <> S+D diagonal movement does not let projectiles escape FoW ellipse', () => {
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

  let player = { x: 64, y: 64 };
  // Move along W+A (decreasing x, increasing/decreasing iso axis) while firing toward S+D
  for (let step = 0; step < 25; step++) {
    player = { x: player.x - 0.35, y: player.y - 0.35 };
    const aimTarget = { x: player.x + 12, y: player.y + 12 };
    stepPrimaryWeapon(state, player, aimTarget, true, 0.02, weaponCfg, DEFAULT_MOVEMENT_CONFIG, sightRadius);
    stepProjectiles(state.pool, 0.05, DEFAULT_ARENA_CONFIG, DEFAULT_MOVEMENT_CONFIG, {
      rangeMode: 'circle_clip',
      playerWorld: player,
      circleRadiusTiles: sightRadius,
      isoEllipseRadiusTiles: baseEllipse,
      clipMarginFactor: 1.045
    });

    for (const p of state.pool.getAllItems()) {
      if (!p.active) continue;
      const distOrigin = Math.hypot(p.worldPos.x - p.originWorld.x, p.worldPos.y - p.originWorld.y);
      assert.ok(distOrigin <= p.maxRangeTiles + 1e-4, 'projectile exceeded maxRangeTiles from origin');
      assert.equal(
        isOutsidePlayerCircle(p.worldPos, player, sightRadius * 1.045, clipEllipse),
        false,
        'projectile escaped FoW ellipse during W+A <> S+D movement'
      );
    }
  }
});
