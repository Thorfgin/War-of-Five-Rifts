import test from 'node:test';
import assert from 'node:assert/strict';
import { computeFogEntityAlpha, EnemyRenderer } from '../../.test-build/src/render/EnemyRenderer.js';
import { createArenaConfig } from '../../.test-build/src/config/arenaConfig.js';
import { createEnemyConfig } from '../../.test-build/src/config/enemyConfig.js';

test('computeFogEntityAlpha fades monotonically across the fog edge without abrupt pop', () => {
  const focusWorld = { x: 16, y: 16 };
  const sightRadiusTiles = 8;

  const alphaInside = computeFogEntityAlpha({ x: 24, y: 16 }, { focusWorld, sightRadiusTiles });
  const alphaMid = computeFogEntityAlpha({ x: 25.5, y: 16 }, { focusWorld, sightRadiusTiles });
  const alphaEdge = computeFogEntityAlpha({ x: 26.75, y: 16 }, { focusWorld, sightRadiusTiles });
  const alphaOutside = computeFogEntityAlpha({ x: 27.5, y: 16 }, { focusWorld, sightRadiusTiles });

  assert.equal(alphaInside, 1);
  assert.ok(alphaMid < 0.75, `expected mid fade < 0.75, got ${alphaMid}`);
  assert.ok(alphaEdge < alphaMid && alphaEdge > 0.01, `expected smooth edge alpha, got ${alphaEdge}`);
  assert.equal(alphaOutside, 0);
});

test('EnemyRenderer respects 0.01 cull threshold during fog fade', () => {
  const alphas = [];
  const renderer = new EnemyRenderer(
    {
      clear() {},
      lineStyle() {},
      fillStyle(_c, a) { alphas.push(a); },
      fillCircle() {},
      strokeCircle() {},
      fillPoints() {},
      strokePoints() {}
    },
    createArenaConfig({ cols: 64, rows: 32 }),
    createEnemyConfig()
  );

  renderer.render(
    [{ active: true, archetype: 'runner', worldPos: { x: 25.5, y: 16 } }],
    [],
    { focusWorld: { x: 16, y: 16 }, sightRadiusTiles: 8 }
  );

  assert.ok(alphas.length > 0);
  assert.ok(alphas.some((a) => typeof a === 'number' && a < 0.75));
});
