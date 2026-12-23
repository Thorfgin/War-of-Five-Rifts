import test from 'node:test';
import assert from 'node:assert/strict';
import { createArenaConfig } from '../../.test-build/src/config/arenaConfig.js';
import {
  worldToIso,
  isoToWorld,
  worldToScreen,
  screenToWorld,
  clampWorldToArena,
  getArenaScreenBounds
} from '../../.test-build/src/math/isometry.js';

test('ATC-T-02-01: 2:1 isometric projection and inverse roundtrip', () => {
  const cfg = createArenaConfig({ cols: 64, rows: 32, tileWidth: 32, tileHeight: 16, originX: 0, originY: 120 });
  const isoStepX = worldToIso({ x: 1, y: 0 }, cfg);
  assert.equal(isoStepX.isoX, 16);
  assert.equal(isoStepX.isoY, 8);
  assert.equal(isoStepX.isoX / isoStepX.isoY, 2);

  const sampleWorld = { x: 18.5, y: 11.25 };
  const screenPt = worldToScreen(sampleWorld, cfg);
  const roundtripWorld = screenToWorld(screenPt, cfg);
  assert.ok(Math.abs(roundtripWorld.x - sampleWorld.x) < 0.05);
  assert.ok(Math.abs(roundtripWorld.y - sampleWorld.y) < 0.05);

  const isoPt = worldToIso(sampleWorld, cfg);
  const backWorld = isoToWorld(isoPt, cfg);
  assert.ok(Math.abs(backWorld.x - sampleWorld.x) < 1e-9);
  assert.ok(Math.abs(backWorld.y - sampleWorld.y) < 1e-9);
});

test('ATC-T-02-02: arena boundary clamping and screen bounds', () => {
  const cfg = createArenaConfig({ cols: 64, rows: 32 });
  assert.deepEqual(clampWorldToArena({ x: -10, y: 5 }, cfg), { x: 0, y: 5 });
  assert.deepEqual(clampWorldToArena({ x: 20, y: -3 }, cfg), { x: 20, y: 0 });
  assert.deepEqual(clampWorldToArena({ x: 999, y: 5 }, cfg), { x: 63.999, y: 5 });

  const bounds = getArenaScreenBounds(cfg);
  assert.ok(bounds.width > 0 && bounds.height > 0);
});
