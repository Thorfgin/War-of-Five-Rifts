import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createPrimaryWeaponState,
  stepPrimaryWeapon,
  stepProjectiles
} from '../../.test-build/src/gameplay/primaryWeapon.js';
import { DEFAULT_ARENA_CONFIG } from '../../.test-build/src/config/arenaConfig.js';
import { DEFAULT_MOVEMENT_CONFIG } from '../../.test-build/src/config/movementConfig.js';
import { DEFAULT_WEAPON_CONFIG } from '../../.test-build/src/config/weaponConfig.js';

test('ATC-06B-ISO-CLIP-01: projectiles never stay outside rotated 2:1 FoW ellipse in any direction', () => {
  const weaponCfg = {
    ...DEFAULT_WEAPON_CONFIG,
    rangeMode: 'circle_clip',
    fireCooldownSeconds: 0.02,
    projectileSpeedWorldPerSec: 40
  };
  const state = createPrimaryWeaponState(weaponCfg);
  const sightRadius = 15;
  const margin = 1.045;
  const ratio = DEFAULT_ARENA_CONFIG.tileWidth / DEFAULT_ARENA_CONFIG.tileHeight;
  const clipR = sightRadius * margin;

  for (let deg = 0; deg < 360; deg += 15) {
    const rad = (deg * Math.PI) / 180;
    const player = { x: 64, y: 64 };
    const aim = { x: player.x + Math.cos(rad) * 20, y: player.y + Math.sin(rad) * 20 };
    stepPrimaryWeapon(state, player, aim, true, 0.02, weaponCfg, DEFAULT_MOVEMENT_CONFIG, sightRadius);
    for (let s = 0; s < 12; s++) {
      stepProjectiles(state.pool, 0.05, DEFAULT_ARENA_CONFIG, DEFAULT_MOVEMENT_CONFIG, {
        rangeMode: 'circle_clip',
        playerWorld: player,
        circleRadiusTiles: sightRadius,
        clipMarginFactor: margin
      });
      for (const p of state.pool.getAllItems()) {
        if (!p.active) continue;
        const dx = p.worldPos.x - player.x;
        const dy = p.worldPos.y - player.y;
        const sx = (dx - dy) / ratio;
        const sy = dx + dy;
        const normSq = (sx * sx + sy * sy) / (clipR * clipR);
        assert.ok(normSq <= 1.05, `projectile outside iso FoW ellipse at ${deg} deg: normSq=${normSq}`);
      }
    }
  }
});
