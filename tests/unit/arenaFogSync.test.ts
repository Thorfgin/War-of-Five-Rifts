import assert from 'node:assert/strict';
import { computeFogEntityAlpha } from '../../src/render/EnemyRenderer.js';
import { filterEntitiesForFogVisibility } from '../../src/gameplay/fogVisibility.js';

// 1. Entities inside sight radius have full alpha
const insideAlpha = computeFogEntityAlpha(
  { x: 1, y: 1 },
  { focusWorld: { x: 0, y: 0 }, sightRadiusTiles: 6, circular: true }
);
assert.equal(insideAlpha, 1);

// 2. Entities far outside sight ellipse fade to 0
const outsideAlpha = computeFogEntityAlpha(
  { x: 14, y: 14 },
  { focusWorld: { x: 0, y: 0 }, sightRadiusTiles: 6, circular: true }
);
assert.equal(outsideAlpha, 0);

// 3. Filter keeps 2.5-tile margin for smooth fade-out
const filtered = filterEntitiesForFogVisibility(
  [
    { active: true, position: { x: 7, y: 7 } },
    { active: true, position: { x: 30, y: 30 } }
  ],
  { x: 0, y: 0 },
  6,
  true
);
assert.equal(filtered.length, 1);
