import test from 'node:test';
import assert from 'node:assert/strict';
import { createArenaConfig } from '../../.test-build/src/config/arenaConfig.js';
import {
  clampSpawnWorldPos,
  computeCullDistanceTiles,
  computeMinimapPoints,
  computeOffscreenArrowIndicators,
  isOutsideCullDistance
} from '../../.test-build/src/gameplay/offscreenNavigation.js';

test('T-09C (REQ-14): computes cull distance and filters offscreen entities on 128x128', () => {
  const cfg = createArenaConfig({ cols: 128, rows: 128, sightRadiusTiles: 15, cullMarginTiles: 6 });
  assert.equal(computeCullDistanceTiles(cfg), 30);
  assert.equal(isOutsideCullDistance({ x: 74, y: 64 }, { x: 64, y: 64 }, cfg), false);
  assert.equal(isOutsideCullDistance({ x: 105, y: 64 }, { x: 64, y: 64 }, cfg), true);
});

test('T-09C (REQ-14): clamps spawn positions within 128x128 bounds and player buffer', () => {
  const cfg = createArenaConfig({ cols: 128, rows: 128, spawnBufferTiles: 6 });
  const clamped = clampSpawnWorldPos({ x: 65, y: 64 }, { x: 64, y: 64 }, cfg);
  assert.ok(Math.hypot(clamped.x - 64, clamped.y - 64) >= 6);
  const edge = clampSpawnWorldPos({ x: 500, y: -12 }, { x: 64, y: 64 }, cfg);
  assert.equal(edge.x, 127);
  assert.equal(edge.y, 0);
});

test('T-09C (REQ-14): computes direction arrows and normalized minimap points', () => {
  const cfg = createArenaConfig({ cols: 128, rows: 128, sightRadiusTiles: 15, cullMarginTiles: 6 });
  const enemies = [
    { active: true, worldPos: { x: 86, y: 64 } },
    { active: true, worldPos: { x: 66, y: 64 } },
    { active: false, worldPos: { x: 120, y: 120 } }
  ];
  const arrows = computeOffscreenArrowIndicators(enemies, { x: 64, y: 64 }, 1280, 720, cfg);
  assert.equal(arrows.length, 1);
  assert.equal(arrows[0].dirX, 1);

  const pts = computeMinimapPoints(enemies, cfg);
  assert.equal(pts.length, 2);
  assert.ok(pts[0].normX > 0.6 && pts[0].normX < 0.7);
});
