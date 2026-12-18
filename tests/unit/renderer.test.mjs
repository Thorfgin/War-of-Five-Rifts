import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const nodeRequire = createRequire(import.meta.url);
const Module = nodeRequire('node:module');
const originalLoad = Module._load;
Module._load = function patchedLoad(request, parent, isMain) {
  if (request === 'phaser3spectorjs') {
    return {};
  }
  return originalLoad.call(this, request, parent, isMain);
};

function createMockCanvasContext2D() {
  return {
    fillStyle: '#000000',
    strokeStyle: '#000000',
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    fillRect() {},
    clearRect() {},
    strokeRect() {},
    drawImage() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    arc() {},
    fill() {},
    stroke() {},
    getImageData(_x, _y, w, h) {
      const width = Math.max(1, w | 0);
      const height = Math.max(1, h | 0);
      return {
        width,
        height,
        data: new Uint8ClampedArray(width * height * 4)
      };
    },
    putImageData() {},
    createImageData(w, h) {
      const width = Math.max(1, w | 0);
      const height = Math.max(1, h | 0);
      return {
        width,
        height,
        data: new Uint8ClampedArray(width * height * 4)
      };
    },
    measureText(text) {
      return { width: String(text ?? '').length * 8 };
    }
  };
}

class MockHTMLCanvasElement {
  constructor() {
    this.width = 300;
    this.height = 150;
    this.style = {};
    this._ctx2d = createMockCanvasContext2D();
  }
  getContext(type) {
    if (type === '2d') {
      return this._ctx2d;
    }
    return null;
  }
  toDataURL() {
    return 'data:image/png;base64,';
  }
  addEventListener() {}
  removeEventListener() {}
}

class MockImage {
  constructor() {
    this.width = 1;
    this.height = 1;
    this.naturalWidth = 1;
    this.naturalHeight = 1;
    this.complete = true;
    this._src = '';
    this.onload = null;
    this.onerror = null;
  }
  get src() {
    return this._src;
  }
  set src(value) {
    this._src = value;
    if (typeof this.onload === 'function') {
      queueMicrotask(() => {
        if (typeof this.onload === 'function') {
          this.onload();
        }
      });
    }
  }
  addEventListener(event, cb) {
    if (event === 'load') this.onload = cb;
    if (event === 'error') this.onerror = cb;
  }
  removeEventListener() {}
}

if (typeof globalThis.HTMLCanvasElement === 'undefined') {
  globalThis.HTMLCanvasElement = MockHTMLCanvasElement;
}

if (typeof globalThis.Image === 'undefined') {
  globalThis.Image = MockImage;
}

if (typeof globalThis.document === 'undefined') {
  globalThis.document = {
    documentElement: { style: {} },
    body: { style: {} },
    createElement(tag) {
      if (tag === 'canvas') {
        return new MockHTMLCanvasElement();
      }
      return {
        style: {},
        getContext() {
          return null;
        },
        addEventListener() {},
        removeEventListener() {}
      };
    },
    addEventListener() {},
    removeEventListener() {}
  };
} else {
  if (!globalThis.document.documentElement) {
    globalThis.document.documentElement = { style: {} };
  }
  if (!globalThis.document.body) {
    globalThis.document.body = { style: {} };
  }
}

if (typeof globalThis.navigator === 'undefined') {
  globalThis.navigator = {
    userAgent: 'Node.js',
    maxTouchPoints: 0
  };
} else if (typeof globalThis.navigator.maxTouchPoints !== 'number') {
  globalThis.navigator.maxTouchPoints = 0;
}

if (typeof globalThis.window === 'undefined') {
  globalThis.window = {
    cordova: undefined,
    navigator: globalThis.navigator,
    document: globalThis.document,
    Image: globalThis.Image,
    HTMLCanvasElement: globalThis.HTMLCanvasElement,
    addEventListener() {},
    removeEventListener() {}
  };
}

const { createArenaConfig } = await import('../../.test-build/src/config/arenaConfig.js');
const {
  IsoArenaRenderer,
  computeCircularFogMetrics,
  computeTileFogAlpha,
  isWithinCircularSight
} = await import('../../.test-build/src/render/IsoArenaRenderer.js');
const { evaluateEntityFogVisibility, LAYER_DEPTH } = await import('../../.test-build/src/gameplay/fogVisibility.js');
const { ArenaScene } = await import('../../.test-build/src/scenes/ArenaScene.js');

function createMockGraphics() {
  const counts = { clear: 0, ellipses: 0, fillPoints: 0, strokePoints: 0 };
  return {
    clear() { counts.clear += 1; },
    lineStyle() {},
    fillStyle() {},
    fillPoints() { counts.fillPoints += 1; },
    strokePoints() { counts.strokePoints += 1; },
    strokeEllipse() { counts.ellipses += 1; },
    fillEllipse() { counts.ellipses += 1; },
    setDepth() {},
    getCounts() { return counts; }
  };
}

test('ATC-02B2-01: Circular fog-of-war metrics and radial alpha falloff', () => {
  const cfg = createArenaConfig({ sightRadiusTiles: 15, tileWidth: 32, tileHeight: 16, circularFogOfWar: true });
  const fog = computeCircularFogMetrics({ x: 64, y: 64 }, cfg);
  assert.equal(fog.ellipseWidthPx, 15 * 32);
  assert.equal(fog.ellipseHeightPx, 15 * 16);
  assert.equal(isWithinCircularSight(64, 64, { x: 64, y: 64 }, 15), true);
  assert.equal(isWithinCircularSight(100, 100, { x: 64, y: 64 }, 15), false);

  const nearAlpha = computeTileFogAlpha(64, 64, { x: 64, y: 64 }, 15, true);
  const farAlpha = computeTileFogAlpha(80, 64, { x: 64, y: 64 }, 15, true);
  assert.equal(nearAlpha, 1);
  assert.ok(farAlpha < nearAlpha && farAlpha >= 0.2);

  const mock = createMockGraphics();
  const renderer = new IsoArenaRenderer(mock, cfg);
  renderer.renderArena({ x: 64, y: 64 });
  assert.equal(mock.getCounts().ellipses, 1);
});

test('ATC-02C-01: Fog states track visible, explored, and unexplored tiles', () => {
  const cfg = createArenaConfig({ sightRadiusTiles: 10, circularFogOfWar: true });
  const mock = createMockGraphics();
  const renderer = new IsoArenaRenderer(mock, cfg);

  assert.equal(renderer.getTileFogState(64, 64, { x: 64, y: 64 }), 'unexplored');
  renderer.renderArena({ x: 64, y: 64 });
  assert.equal(renderer.getTileFogState(64, 64, { x: 64, y: 64 }), 'visible');
  assert.ok(renderer.getExploredCount() > 0);

  renderer.renderArena({ x: 80, y: 64 });
  assert.equal(renderer.getTileFogState(64, 64, { x: 80, y: 64 }), 'explored');
  assert.equal(renderer.getTileFogState(10, 10, { x: 80, y: 64 }), 'unexplored');
});

test('ATC-02C2-01: Entity fog visibility hides out-of-sight enemies and orders z-axis depth', () => {
  const cfg = createArenaConfig({ sightRadiusTiles: 10, circularFogOfWar: true });
  const mock = createMockGraphics();
  const renderer = new IsoArenaRenderer(mock, cfg);
  renderer.renderArena({ x: 64, y: 64 });

  const insideEnemy = renderer.getEntityVisibility({ x: 66, y: 64 }, { x: 64, y: 64 });
  assert.equal(insideEnemy.visible, true);
  assert.equal(insideEnemy.alpha, 1);
  assert.ok(insideEnemy.depth > LAYER_DEPTH.FOG_OVERLAY);

  const outsideEnemy = renderer.getEntityVisibility({ x: 90, y: 64 }, { x: 64, y: 64 });
  assert.equal(outsideEnemy.visible, false);
  assert.equal(outsideEnemy.alpha, 0);

  const explored = new Set();
  const directCheck = evaluateEntityFogVisibility({ x: 90, y: 64 }, { x: 64, y: 64 }, explored, cfg, true);
  assert.equal(directCheck.visible, false);
});

test('ATC-02C2-02: ArenaScene wires fog overlay depth, hides out-of-sight enemies, and orders z-depth', () => {
  const cfg = createArenaConfig({ sightRadiusTiles: 10, circularFogOfWar: true });
  const createdGraphics = [];
  const mockScene = {
    add: {
      graphics() {
        const g = {
          ...createMockGraphics(),
          depth: 0,
          setDepth(d) { g.depth = d; }
        };
        createdGraphics.push(g);
        return g;
      }
    }
  };

  const enemyInsideVisual = { visible: true, alpha: 1, depth: 0 };
  const enemyOutsideVisual = { visible: true, alpha: 1, depth: 0 };
  const playerVisual = { visible: true, alpha: 1, depth: 0 };

  const arena = new ArenaScene(mockScene, cfg, { x: 64, y: 64 });
  arena.setEntities(
    [
      { id: 'e_in', position: { x: 66, y: 64 }, active: true },
      { id: 'e_out', position: { x: 92, y: 64 }, active: true }
    ],
    [],
    {
      e_in: enemyInsideVisual,
      e_out: enemyOutsideVisual
    }
  );

  const result = arena.updateFrame({ x: 64, y: 64 }, playerVisual, mockScene);
  const fogGraphics = createdGraphics[1] ?? createdGraphics[0];
  assert.ok(fogGraphics, 'Expected ArenaScene to create at least one graphics layer');
  assert.equal(fogGraphics.depth, LAYER_DEPTH.FOG_OVERLAY);
  assert.equal(enemyInsideVisual.visible, true);
  assert.equal(enemyInsideVisual.alpha, 1);
  assert.ok(enemyInsideVisual.depth > LAYER_DEPTH.FOG_OVERLAY);

  assert.equal(enemyOutsideVisual.visible, false);
  assert.equal(enemyOutsideVisual.alpha, 0);
  assert.equal(result.enemyVisibilities[0].visible, true);
  assert.equal(result.enemyVisibilities[1].visible, false);
});
