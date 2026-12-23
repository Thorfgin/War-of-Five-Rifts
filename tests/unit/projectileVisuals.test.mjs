import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PROJECTILE_VISUAL_CONFIG,
  resolveProjectilePalette
} from '../../.test-build/src/config/projectileVisualConfig.js';
import {
  computeLifetimeFadeAlpha,
  drawProjectileWithGlow,
  getProjectileFrameDescriptor
} from '../../.test-build/src/render/ProjectileVisualAtlas.js';

test('ATC-T-07-01: Projectile visual palettes distinguish player vs enemy factions with pixelArt enabled', () => {
  assert.equal(DEFAULT_PROJECTILE_VISUAL_CONFIG.pixelArt, true);
  const player = resolveProjectilePalette('player_human');
  const runner = resolveProjectilePalette('enemy_runner');
  const skirmisher = resolveProjectilePalette('enemy_skirmisher');

  assert.notEqual(player.outlineColor, skirmisher.outlineColor);
  assert.notEqual(player.glowColor, runner.glowColor);
  assert.ok(player.glowRadiusPx > player.coreRadiusPx);
});

test('ATC-T-07-02: Frame descriptors and lifetime fade alpha remain deterministic', () => {
  const desc = getProjectileFrameDescriptor('player_human');
  assert.equal(desc.frameName, 'proj_player_human_16x16');
  assert.equal(desc.anchorX, 0.5);
  assert.equal(desc.anchorY, 0.5);

  assert.equal(computeLifetimeFadeAlpha(1.0, 2.0), 1);
  assert.ok(computeLifetimeFadeAlpha(0.1, 2.0) < 1);
  assert.ok(computeLifetimeFadeAlpha(0.0, 2.0) >= 0.15);
});

test('ATC-T-07-03: drawProjectileWithGlow skips invisible entities and draws glow + core otherwise', () => {
  const calls = [];
  const mockGraphics = {
    fillStyle(color, alpha) {
      calls.push(['fillStyle', color, alpha]);
    },
    lineStyle(width, color, alpha) {
      calls.push(['lineStyle', width, color, alpha]);
    },
    fillCircle(x, y, radius) {
      calls.push(['fillCircle', x, y, radius]);
    },
    strokeCircle(x, y, radius) {
      calls.push(['strokeCircle', x, y, radius]);
    },
    fillPoints(points, close) {
      calls.push(['fillPoints', points.length, close]);
    },
    strokePoints(points, close) {
      calls.push(['strokePoints', points.length, close]);
    }
  };

  drawProjectileWithGlow(mockGraphics, 100.4, 200.6, 'player_human', 0, 1);
  assert.equal(calls.length, 0);

  drawProjectileWithGlow(mockGraphics, 100.4, 200.6, 'player_human', 1, 1);
  assert.ok(calls.some((c) => c[0] === 'fillCircle'));
  assert.ok(calls.some((c) => c[0] === 'fillPoints'));
  assert.ok(calls.some((c) => c[0] === 'strokePoints'));
});

test('ATC-T-07-04: ProjectileRenderer works with minimal GraphicsLike mock without fillCircle/strokeCircle', async () => {
  const { createArenaConfig } = await import('../../.test-build/src/config/arenaConfig.js');
  const { createWeaponConfig } = await import('../../.test-build/src/config/weaponConfig.js');
  const { ProjectileRenderer } = await import('../../.test-build/src/render/ProjectileRenderer.js');

  const arenaCfg = createArenaConfig({ cols: 64, rows: 32 });
  const weaponCfg = createWeaponConfig({ projectileLifetimeSeconds: 0.4 });
  const calls = [];
  const minimalGraphics = {
    clear() { calls.push('clear'); },
    lineStyle(width, color, alpha) { calls.push(['lineStyle', width, color, alpha]); },
    fillStyle(color, alpha) { calls.push(['fillStyle', color, alpha]); },
    fillPoints(points, close) { calls.push(['fillPoints', points.length, close]); },
    strokePoints(points, close) { calls.push(['strokePoints', points.length, close]); },
    setDepth(depth) { calls.push(['setDepth', depth]); }
  };

  const renderer = new ProjectileRenderer(minimalGraphics, arenaCfg, weaponCfg);
  renderer.render([
    {
      active: true,
      worldPos: { x: 24, y: 16 },
      remainingLifeSeconds: 0.35,
      maxLifetimeSeconds: 0.4
    }
  ]);

  assert.ok(calls.includes('clear'));
  assert.ok(calls.some((c) => Array.isArray(c) && c[0] === 'fillPoints'));
  assert.ok(calls.some((c) => Array.isArray(c) && c[0] === 'strokePoints'));
});
