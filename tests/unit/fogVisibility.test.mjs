import test from 'node:test';
import assert from 'node:assert/strict';
import { filterEntitiesForFogVisibility } from '../../.test-build/src/gameplay/fogVisibility.js';

test('ATC-FOG-VIS-01: filters out enemies and enemy shots outside circular FoW', () => {
  const focus = { x: 32, y: 16 };
  const entities = [
    { active: true, position: { x: 34, y: 16 } }, // inside
    { active: true, position: { x: 64, y: 47 } }, // far outside (screenshot bug)
    { active: false, position: { x: 32, y: 16 } }, // inactive
    { active: true, worldPos: { x: 33, y: 17 } }, // inside via worldPos
    { active: true, worldPos: { x: 10, y: 5 } } // outside via worldPos
  ];

  const visible = filterEntitiesForFogVisibility(entities, focus, 8, true);
  assert.equal(visible.length, 2);
});
