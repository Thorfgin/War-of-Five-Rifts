import test from 'node:test';
import assert from 'node:assert/strict';
import { createArenaConfig } from '../../.test-build/src/config/arenaConfig.js';
import { IsoArenaRenderer } from '../../.test-build/src/render/IsoArenaRenderer.js';
import { filterEnemiesForFogRender } from '../../.test-build/src/gameplay/arenaSceneFogSync.js';

function createMockGraphics() {
  return {
    clear() {},
    lineStyle() {},
    fillStyle() {},
    fillPoints() {},
    strokePoints() {},
    fillEllipse() {},
    setDepth() {}
  };
}

test('ATC-02C2-03: enemies outside sight radius or in fog are excluded or faded by filterEnemiesForFogRender', () => {
  const cfg = createArenaConfig({
    cols: 64,
    rows: 32,
    sightRadiusTiles: 8,
    circularFogOfWar: true
  });
  const renderer = new IsoArenaRenderer(createMockGraphics(), cfg);
  const focus = { x: 32, y: 16 };
  renderer.renderArena(focus);

  const enemies = [
    { id: 'inside', active: true, worldPos: { x: 34, y: 16 }, archetype: 'runner' },
    { id: 'edge_8_5', active: true, worldPos: { x: 40.5, y: 16 }, archetype: 'skirmisher' },
    { id: 'edge_9_5', active: true, worldPos: { x: 41.5, y: 16 }, archetype: 'skirmisher' },
    { id: 'outside_void', active: true, worldPos: { x: 58, y: 16 }, archetype: 'runner' },
    { id: 'inactive', active: false, worldPos: { x: 33, y: 16 }, archetype: 'runner' }
  ];

  const filtered = filterEnemiesForFogRender(enemies, renderer, focus);
  const ids = filtered.map((f) => f.enemy.id);

  assert.ok(ids.includes('inside'), 'enemy inside sight radius must remain visible');
  assert.ok(!ids.includes('outside_void'), 'enemy outside Fog of War must never render above fog');
  assert.ok(!ids.includes('inactive'), 'inactive pooled enemy must not render');

  const insideItem = filtered.find((f) => f.enemy.id === 'inside');
  assert.equal(insideItem.alpha, 1);

  for (const edgeId of ['edge_8_5', 'edge_9_5']) {
    const edgeItem = filtered.find((f) => f.enemy.id === edgeId);
    if (edgeItem) {
      assert.ok(edgeItem.alpha <= 1, `${edgeId} alpha must not exceed 1`);
      assert.ok(edgeItem.alpha > 0.01, `${edgeId} alpha must be above cutoff threshold`);
    }
  }
});
