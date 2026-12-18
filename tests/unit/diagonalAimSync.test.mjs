import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeStableAimTargetWorld,
  resolvePointerWorldFromCamera
} from '../../.test-build/src/gameplay/aimMath.js';
import { DEFAULT_ARENA_CONFIG } from '../../.test-build/src/config/arenaConfig.js';

test('ATC-AIM-DIAG-01: resolvePointerWorldFromCamera uses getWorldPoint after camera scroll', () => {
  const cam = {
    scrollX: 200,
    scrollY: 100,
    zoom: 1,
    getWorldPoint(x, y) {
      return { x: x + this.scrollX, y: y + this.scrollY };
    }
  };
  const worldA = resolvePointerWorldFromCamera({ x: 50, y: 25 }, cam, DEFAULT_ARENA_CONFIG);
  cam.scrollX = -150;
  cam.scrollY = 400;
  const worldB = resolvePointerWorldFromCamera({ x: 50, y: 25 }, cam, DEFAULT_ARENA_CONFIG);

  assert.notDeepEqual(worldA, worldB);
});

test('ATC-AIM-DIAG-02: computeStableAimTargetWorld preserves fallback direction when cursor coincides with player', () => {
  const target = computeStableAimTargetWorld({ x: 32, y: 16 }, { x: 32, y: 16 }, { x: 0.707, y: 0.707 });
  assert.ok(Math.abs(target.x - 32.707) < 1e-3);
  assert.ok(Math.abs(target.y - 16.707) < 1e-3);
});
