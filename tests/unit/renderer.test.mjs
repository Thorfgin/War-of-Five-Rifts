import test from 'node:test';
import assert from 'node:assert/strict';
import { createArenaConfig } from '../../.test-build/src/config/arenaConfig.js';
import {
  IsoArenaRenderer,
  computeViewportTileBounds,
  isWithinCircularSight,
  computeCircularFogMetrics
} from '../../.test-build/src/render/IsoArenaRenderer.js';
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

test('ATC-02A1-01: 128x128 arena enforces max 32x32 view and circular sight radius', () => {
  const cfg = createArenaConfig({
    cols: 128,
    rows: 128,
    maxViewCols: 64,
    maxViewRows: 64,
    cullMarginTiles: 6,
    sightRadiusTiles: 14,
    circularFogOfWar: true
  });
  assert.equal(cfg.maxViewCols, 32);
  assert.equal(cfg.maxViewRows, 32);

  assert.equal(isWithinCircularSight(64, 64, { x: 64, y: 64 }, 14), true);
  assert.equal(isWithinCircularSight(95, 95, { x: 64, y: 64 }, 14), false);

  const cull = computeViewportTileBounds({ x: 64, y: 64 }, cfg);
  assert.ok(cull.renderedCols > 32);

  const mock = createMockGraphics();
  const renderer = new IsoArenaRenderer(mock, cfg);
  renderer.renderArena({ x: 64, y: 64 });
  assert.ok(renderer.getLastTileCount() < 128 * 128);
});

test('ATC-02A2-01: Circular fog-of-war metrics match 2:1 isometric aspect ratio', () => {
  const cfg = createArenaConfig({ sightRadiusTiles: 15, tileWidth: 32, tileHeight: 16 });
  const fog = computeCircularFogMetrics({ x: 64, y: 64 }, cfg);
  assert.equal(fog.ellipseWidthPx, 15 * 32);
  assert.equal(fog.ellipseHeightPx, 15 * 16);
  assert.equal(fog.ellipseWidthPx / fog.ellipseHeightPx, 2);

  const mock = createMockGraphics();
  const renderer = new IsoArenaRenderer(mock, cfg);
  renderer.renderArena({ x: 64, y: 64 });
  assert.equal(mock.getCounts().ellipses, 1);
});
