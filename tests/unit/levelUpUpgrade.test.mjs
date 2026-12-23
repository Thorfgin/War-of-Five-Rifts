import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyUpgradeChoice,
  createLevelUpState,
  LEVEL_UP_OPTIONS,
  resetLevelUpState,
  formatUpgradeHistorySummary,
  getDamageBonusPercent,
  getMoveSpeedBonusPercent,
  syncLevelUpTrigger
} from '../../.test-build/src/gameplay/levelUpUpgrade.js';

test('ATC-T-10B-01: 3 upgrade options apply exact damage, move speed, and heal 100%', () => {
  assert.equal(LEVEL_UP_OPTIONS.length, 3);
  const state = createLevelUpState();
  assert.equal(syncLevelUpTrigger(state, 1), false);
  assert.equal(syncLevelUpTrigger(state, 2), true);

  const hpAfterDmg = applyUpgradeChoice(state, 'damage_10', 60, 100);
  assert.equal(hpAfterDmg, 60);
  assert.ok(Math.abs(state.modifiers.damageMultiplier - 1.1) < 1e-6);
  assert.equal(state.pendingChoice, false);

  assert.equal(syncLevelUpTrigger(state, 3), true);
  applyUpgradeChoice(state, 'move_speed_10', 60, 100);
  assert.ok(Math.abs(state.modifiers.moveSpeedMultiplier - 1.1) < 1e-6);

  assert.equal(syncLevelUpTrigger(state, 4), true);
  const healedHp = applyUpgradeChoice(state, 'heal_100', 35, 100);
  assert.equal(healedHp, 100);

  resetLevelUpState(state);
  assert.equal(state.modifiers.damageMultiplier, 1);
  assert.equal(state.modifiers.moveSpeedMultiplier, 1);
  assert.equal(state.pendingChoice, false);
});

test('ATC-T-10B-02: tracks cumulative bonus % and historical upgrade log cleanly', () => {
  const state = createLevelUpState();
  applyUpgradeChoice(state, 'damage_10', 100, 120, 2, 12);
  applyUpgradeChoice(state, 'damage_10', 100, 120, 3, 25);
  assert.ok(Math.abs(getDamageBonusPercent(state) - 21) < 0.2);
  assert.equal(state.history.length, 2);
  assert.ok(formatUpgradeHistorySummary(state).includes('L3: +10% DMG'));

  const healed = applyUpgradeChoice(state, 'heal_100', 40, 120, 4, 38);
  assert.equal(healed, 120);

  resetLevelUpState(state);
  assert.equal(state.history.length, 0);
  assert.equal(getMoveSpeedBonusPercent(state), 0);
});
