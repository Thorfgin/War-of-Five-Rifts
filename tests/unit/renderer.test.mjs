import test from 'node:test';
import assert from 'node:assert/strict';
import { createArenaConfig } from '../../.test-build/src/config/arenaConfig.js';
import {
  IsoArenaRenderer,
  computeViewportTileBounds,
  isWithinCircularSight,
  computeCircularFogMetrics,
  computeTileFogAlpha
} from '../../.test-build/src/render/IsoArenaRenderer.js';
import { computeRingSpawnPosition } from '../../.test-build/src/scenes/ArenaScene.js';
import { createGameBootstrapConfig, toPhaserConfig } from '../../.test-build/src/config/gameConfig.js';

function createMockGraphics() {
  let clears = 0;
  let fills = 0;
  let strokes = 0;
  let ellipses = 0;
  return {
    getCounts: () => ({ clears, fills, strokes, ellipses }),
    clear: () => { clears += 1; },
    lineStyle: () => {},
    fillStyle: () => {},
    fillPoints: () => { fills += 1; },
    strokePoints: () => { strokes += 1; },
    strokeEllipse: () => { ellipses += 1; },
    fillEllipse: () => { ellipses += 1; },
    setDepth: () => {}
  };
}

test('ATC-02-03: IsoArenaRenderer initializes and reuses graphics cleanly', () => {
  const cfg = createArenaConfig({
    cols: 8,
    rows: 4,
    maxViewCols: 8,
    maxViewRows: 4,
    cullMarginTiles: 0,
    sightRadiusTiles: 20,
    circularFogOfWar: false
  });
  const mock = createMockGraphics();
  const renderer = new IsoArenaRenderer(mock, cfg);

  assert.equal(renderer.isInitialized(), false);
  renderer.renderArena({ x: 4, y: 2 });
  assert.equal(renderer.isInitialized(), true);
  assert.equal(renderer.getRenderCount(), 1);
  assert.equal(mock.getCounts().fills, 32);

  renderer.renderArena({ x: 4, y: 2 });
  assert.equal(renderer.getRenderCount(), 2);
  assert.equal(mock.getCounts().clears, 2);
});

test('ATC-02-04: Bootstrap config preserves pixelArt: true and roundPixels: true', () => {
  const boot = createGameBootstrapConfig();
  assert.equal(boot.pixelArt, true);
  assert.equal(boot.roundPixels, true);
  assert.equal(boot.arena.cols, 128);
  assert.equal(boot.arena.rows, 128);
  assert.equal(boot.arena.maxViewCols, 32);
  assert.equal(boot.arena.maxViewRows, 32);

  const phaserCfg = toPhaserConfig([], boot);
  assert.equal(phaserCfg.pixelArt, true);
  assert.equal(phaserCfg.roundPixels, true);
});

test('ATC-02B-01: 128x128 arena enforces max 32x32 view and viewport-culling', () => {
  const cfg = createArenaConfig({
    cols: 128,
    rows: 128,
    maxViewCols: 64,
    maxViewRows: 64,
    cullMarginTiles: 2,
    sightRadiusTiles: 25,
    circularFogOfWar: false
  });
  assert.equal(cfg.maxViewCols, 32);
  assert.equal(cfg.maxViewRows, 32);

  const cull = computeViewportTileBounds({ x: 64, y: 64 }, cfg);
  assert.equal(cull.renderedCols, 36);
  assert.equal(cull.renderedRows, 36);

  const mock = createMockGraphics();
  const renderer = new IsoArenaRenderer(mock, cfg);
  renderer.renderArena({ x: 64, y: 64 });
  assert.equal(renderer.getLastTileCount(), 36 * 36);
  assert.ok(renderer.getLastTileCount() < 128 * 128);
});

test('ATC-02B2-01: Circular fog-of-war metrics and radial alpha falloff', () => {
  const cfg = createArenaConfig({ sightRadiusTiles: 15, tileWidth: 32, tileHeight: 16, circularFogOfWar: true });
  const fog = computeCircularFogMetrics({ x: 64, y: 64 }, cfg);
  assert.equal(fog.ellipseWidthPx, 15 * 32);
  assert.equal(fog.ellipseHeightPx, 15 * 16);
  assert.equal(fog.outerEllipseWidthPx, 17 * 32);
  assert.equal(fog.outerEllipseHeightPx, 17 * 16);
  assert.equal(isWithinCircularSight(64, 64, { x: 64, y: 64 }, 15), true);
  assert.equal(isWithinCircularSight(100, 100, { x: 64, y: 64 }, 15), false);

  const nearAlpha = computeTileFogAlpha(64, 64, { x: 64, y: 64 }, 15, true);
  const farAlpha = computeTileFogAlpha(80, 64, { x: 64, y: 64 }, 15, true);
  assert.equal(nearAlpha, 1);
  assert.ok(farAlpha < nearAlpha && farAlpha >= 0.2);

  const mock = createMockGraphics();
  const renderer = new IsoArenaRenderer(mock, cfg);
  renderer.renderArena({ x: 64, y: 64 });
  assert.equal(mock.getCounts().ellipses, 2);
});

test('ATC-02C-01: Fog states track visible, explored, and unexplored tiles', () => {
  const cfg = createArenaConfig({ sightRadiusTiles: 10, circularFogOfWar: true });
  const mock = createMockGraphics();
  const renderer = new IsoArenaRenderer(mock, cfg);

  assert.equal(renderer.getTileFogState(64, 64, { x: 64, y: 64 }), 'unexplored');
  renderer.renderArena({ x: 64, y: 64 });
  assert.equal(renderer.getTileFogState(64, 64, { x: 64, y: 64 }), 'visible');
  assert.ok(renderer.getExploredCount() > 0);

  // Move focus away; previously seen tile at (64, 64) becomes 'explored'
  renderer.renderArena({ x: 90, y: 90 });
  assert.equal(renderer.getTileFogState(64, 64, { x: 90, y: 90 }), 'explored');
  assert.equal(renderer.getTileFogState(20, 20, { x: 90, y: 90 }), 'unexplored');
});

test('ATC-02C2-01: Ring spawn places enemies between R and R + spawnBufferTiles', () => {
  const cfg = createArenaConfig({ sightRadiusTiles: 15, spawnBufferTiles: 4, cols: 128, rows: 128 });
  const focus = { x: 64, y: 64 };
  const pMin = computeRingSpawnPosition(focus, 0, cfg, 0);
  const pMax = computeRingSpawnPosition(focus, 0, cfg, 1);

  const dMin = Math.hypot(pMin.x - focus.x, pMin.y - focus.y);
  const dMax = Math.hypot(pMax.x - focus.x, pMax.y - focus.y);
  assert.ok(Math.abs(dMin - 15) < 1e-6);
  assert.ok(Math.abs(dMax - 19) < 1e-6);
});
