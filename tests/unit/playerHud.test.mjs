import test from 'node:test';
import assert from 'node:assert/strict';
import { buildHudModel, formatRunTimer } from '../../.test-build/src/ui/hudModel.js';

test('T-10B (REQ-11): builds normalized HUD view model with HP/XP ratios and timer', () => {
  assert.equal(formatRunTimer(125), '02:05');
  const model = buildHudModel({
    hp: 75,
    maxHp: 100,
    xp: 40,
    xpToNext: 100,
    level: 2,
    riftShards: 12,
    faction: 'Human',
    kills: 9,
    wave: 3,
    elapsedSeconds: 125,
    activeEnemies: 5,
    gameOver: false
  });
  assert.equal(model.hpRatio, 0.75);
  assert.equal(model.xpRatio, 0.4);
  assert.equal(model.timerLabel, '02:05');
  assert.equal(model.factionLabel, 'Human');
  assert.equal(model.shardsLabel, 'SHARDS 12');
});
