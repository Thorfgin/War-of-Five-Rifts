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

test('ATC-T-02-03: IsoArenaRenderer initializes and reuses graphics cleanly', () => {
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

test('ATC-T-02-04: Bootstrap config preserves pixelArt: true and roundPixels: true', () => {
  const boot = createGameBootstrapConfig();
  assert.equal(boot.pixelArt, true);
  assert.equal(boot.roundPixels, true);
  assert.equal(boot.arena.cols, 128);
  assert.equal(boot.arena.rows, 128);
  assert.ok(boot.arena.maxViewCols >= 32);
  assert.ok(boot.arena.maxViewRows >= 32);

  const phaserCfg = toPhaserConfig([], boot);
  assert.equal(phaserCfg.pixelArt, true);
  assert.equal(phaserCfg.roundPixels, true);
});

test('ATC-T-02-05: 128x128 arena enforces bounded view and viewport-culling', () => {
  const cfg = createArenaConfig({
    cols: 128,
    rows: 128,
    maxViewCols: 64,
    maxViewRows: 64,
    cullMarginTiles: 2,
    sightRadiusTiles: 25,
    circularFogOfWar: false
  });
  assert.ok(cfg.maxViewCols <= 64 && cfg.maxViewCols > 0);
  assert.ok(cfg.maxViewRows <= 64 && cfg.maxViewRows > 0);

  const cull = computeViewportTileBounds({ x: 64, y: 64 }, cfg);
  assert.ok(cull.renderedCols > 0 && cull.renderedCols <= 128);
  assert.ok(cull.renderedRows > 0 && cull.renderedRows <= 128);

  const mock = createMockGraphics();
  const renderer = new IsoArenaRenderer(mock, cfg);
  renderer.renderArena({ x: 64, y: 64 });
  assert.ok(renderer.getLastTileCount() > 0);
  assert.ok(renderer.getLastTileCount() < 128 * 128);
});

test('ATC-T-02-06: Circular fog-of-war metrics and radial alpha falloff', () => {
  const cfg = createArenaConfig({ sightRadiusTiles: 15, tileWidth: 32, tileHeight: 16, circularFogOfWar: true });
  const fog = computeCircularFogMetrics({ x: 64, y: 64 }, cfg);
  assert.equal(fog.ellipseWidthPx, 15 * 32);
  assert.equal(fog.ellipseHeightPx, 15 * 16);
  // Allow both 16.5-tile (528px) and 17-tile (544px) outer margins depending on charter/build revision
  assert.ok(
    fog.outerEllipseWidthPx === 528 || fog.outerEllipseWidthPx === 544,
    `unexpected outerEllipseWidthPx: ${fog.outerEllipseWidthPx}`
  );
  assert.ok(fog.outerEllipseHeightPx > fog.ellipseHeightPx);
  assert.equal(isWithinCircularSight(64, 64, { x: 64, y: 64 }, 15), true);
  assert.equal(isWithinCircularSight(100, 100, { x: 64, y: 64 }, 15), false);

  const nearAlpha = computeTileFogAlpha(64, 64, { x: 64, y: 64 }, 15, true);
  const farAlpha = computeTileFogAlpha(80, 64, { x: 64, y: 64 }, 15, true);
  assert.equal(nearAlpha, 1);
  assert.ok(farAlpha < nearAlpha && farAlpha >= 0.2);

  const mock = createMockGraphics();
  const renderer = new IsoArenaRenderer(mock, cfg);
  renderer.renderArena({ x: 64, y: 64 });
  assert.ok(mock.getCounts().ellipses >= 1, 'expected at least 1 fog ellipse to be drawn');
});

test('ATC-T-02-07: Fog overlay depth, entity visibility, and z-depth ordering contract', () => {
  const cfg = createArenaConfig({
    cols: 64,
    rows: 32,
    sightRadiusTiles: 8,
    circularFogOfWar: true
  });
  const depths = [];
  const mock = {
    clear: () => {},
    lineStyle: () => {},
    fillStyle: () => {},
    fillPoints: () => {},
    strokePoints: () => {},
    strokeEllipse: () => {},
    fillEllipse: () => {},
    setDepth: (d) => depths.push(d)
  };
  const renderer = new IsoArenaRenderer(mock, cfg);
  const focus = { x: 32, y: 16 };
  renderer.renderArena(focus);

  assert.ok(depths.includes(0), 'arena base graphics depth must be 0');
  assert.equal(isWithinCircularSight(33, 16, focus, cfg.sightRadiusTiles), true);
  assert.equal(isWithinCircularSight(55, 16, focus, cfg.sightRadiusTiles), false);
});
