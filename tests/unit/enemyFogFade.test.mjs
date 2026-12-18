import test from 'node:test';
import assert from 'node:assert/strict';
import { computeFogEntityAlpha, EnemyRenderer } from '../../.test-build/src/render/EnemyRenderer.js';
import { createArenaConfig } from '../../.test-build/src/config/arenaConfig.js';
import { createEnemyConfig } from '../../.test-build/src/config/enemyConfig.js';

test('computeFogEntityAlpha uses deterministic smoothstep across compact FoW band', () => {
  const focusWorld = { x: 16, y: 16 };
  const sightRadiusTiles = 8;

  const inside = computeFogEntityAlpha({ x: 24, y: 16 }, { focusWorld, sightRadiusTiles });
  const mid = computeFogEntityAlpha({ x: 24.75, y: 16 }, { focusWorld, sightRadiusTiles });
  const outside = computeFogEntityAlpha({ x: 29.6, y: 16 }, { focusWorld, sightRadiusTiles });

  assert.equal(inside, 1);
  assert.ok(mid < 1 && mid > 0, `expected mid fade in (0, 1), got ${mid}`);
  assert.equal(outside, 0);
});

test('EnemyRenderer draws dark FoW tint overlay in transition band without blinking', () => {
  const fillCalls = [];
  const renderer = new EnemyRenderer(
    {
      clear() {},
      lineStyle() {},
      fillStyle(color, alpha) { fillCalls.push([color, alpha]); },
      fillCircle() {},
      strokeCircle() {},
      fillPoints() {},
      strokePoints() {}
    },
    createArenaConfig({ cols: 64, rows: 32 }),
    createEnemyConfig()
  );

  renderer.render(
    [{ active: true, archetype: 'runner', worldPos: { x: 24.75, y: 16 } }],
    [],
    { focusWorld: { x: 16, y: 16 }, sightRadiusTiles: 8 }
  );

  assert.ok(
    fillCalls.some(([color, alpha]) => color === 0x050811 && typeof alpha === 'number' && alpha > 0),
    `expected dark FoW tint fill call, got ${JSON.stringify(fillCalls)}`
  );
});
