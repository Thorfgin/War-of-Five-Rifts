import test from 'node:test';
import assert from 'node:assert/strict';
import { buildHudModel, formatRunTimer } from '../../.test-build/src/ui/hudModel.js';

test('ATC-T-10C-01: builds normalized HUD view model with HP/XP ratios and timer', () => {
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

test('ATC-T-10C-02: exposes waveCountdownLabel for top-right wave counter', () => {
  const model = buildHudModel({
    hp: 100,
    maxHp: 100,
    xp: 0,
    xpToNext: 100,
    level: 1,
    riftShards: 0,
    faction: 'Human',
    kills: 0,
    wave: 2,
    waveCountdownSeconds: 6.4,
    elapsedSeconds: 5,
    activeEnemies: 3,
    gameOver: false
  });
  assert.equal(model.waveCountdownSeconds, 7);
  assert.equal(model.waveCountdownLabel, 'NEXT WAVE 7s');
});
