import test from 'node:test';
import assert from 'node:assert/strict';
import { computeFogEntityAlpha, EnemyRenderer } from '../../.test-build/src/render/EnemyRenderer.js';
import { createArenaConfig } from '../../.test-build/src/config/arenaConfig.js';
import { createEnemyConfig } from '../../.test-build/src/config/enemyConfig.js';

test('computeFogEntityAlpha distinguishes shallow vs deep FoW edge enemies', () => {
  const focusWorld = { x: 16, y: 16 };
  const sightRadiusTiles = 8;

  const inside = computeFogEntityAlpha({ x: 24, y: 16 }, { focusWorld, sightRadiusTiles });
  const shallowEdge = computeFogEntityAlpha({ x: 24.8, y: 16 }, { focusWorld, sightRadiusTiles });
  const deepEdge = computeFogEntityAlpha({ x: 26.2, y: 16 }, { focusWorld, sightRadiusTiles });
  const outside = computeFogEntityAlpha({ x: 27.0, y: 16 }, { focusWorld, sightRadiusTiles });

  assert.equal(inside, 1);
  assert.ok(shallowEdge < 1 && shallowEdge > deepEdge, `expected shallowEdge > deepEdge, got ${shallowEdge} vs ${deepEdge}`);
  assert.ok(deepEdge > 0, `expected deepEdge > 0, got ${deepEdge}`);
  assert.equal(outside, 0);
});

test('EnemyRenderer darkens deeper FoW enemy more strongly than shallow FoW enemy', () => {
  const calls = [];
  const renderer = new EnemyRenderer(
    {
      clear() {},
      lineStyle() {},
      fillStyle(color, alpha) { calls.push([color, alpha]); },
      fillCircle() {},
      strokeCircle() {},
      fillPoints() {},
      strokePoints() {}
    },
    createArenaConfig({ cols: 64, rows: 32 }),
    createEnemyConfig()
  );

  renderer.render(
    [
      { active: true, archetype: 'skirmisher', worldPos: { x: 24.8, y: 16 } },
      { active: true, archetype: 'skirmisher', worldPos: { x: 26.2, y: 16 } }
    ],
    [],
    { focusWorld: { x: 16, y: 16 }, sightRadiusTiles: 8 }
  );

  const darkFills = calls.filter(([color]) => color === 0x050811).map(([, alpha]) => alpha);
  assert.ok(darkFills.length >= 2, `expected dark FoW fills for both enemies, got ${JSON.stringify(darkFills)}`);
  assert.ok(darkFills[darkFills.length - 1] > darkFills[0], `expected deeper enemy to have stronger darkness, got ${JSON.stringify(darkFills)}`);
});
