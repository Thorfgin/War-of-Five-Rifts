import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createHitFeedbackSystemState,
  formatHitFeedbackText,
  resetHitFeedbackState,
  spawnHitFeedback,
  stepHitFeedback
} from '../../.test-build/src/gameplay/hitFeedbackSystem.js';
import {
  resolveHitFeedbackColorHex,
  resolveHitFeedbackColorRgb
} from '../../.test-build/src/render/HitFeedbackRenderer.js';

test('ATC-T-09-06: formats damage (-x), heal (+x), shield reload (+x) and colors accurately', () => {
  assert.equal(formatHitFeedbackText(15, 'enemy_damage'), '-15');
  assert.equal(formatHitFeedbackText(12, 'player_damage'), '-12');
  assert.equal(formatHitFeedbackText(20, 'heal'), '+20');
  assert.equal(formatHitFeedbackText(10, 'shield_reload'), '+10');

  assert.equal(resolveHitFeedbackColorHex('enemy_damage'), '#ef4444');
  assert.equal(resolveHitFeedbackColorHex('player_damage'), '#ef4444');
  assert.equal(resolveHitFeedbackColorHex('heal'), '#22c55e');
  assert.equal(resolveHitFeedbackColorHex('shield_reload'), '#38bdf8');
  assert.equal(resolveHitFeedbackColorRgb('heal'), 0x22c55e);
  assert.equal(resolveHitFeedbackColorRgb('shield_reload'), 0x38bdf8);
});

test('ATC-T-09-07: spawns pooled popup and splash at target worldPos, decays to pool, and resets cleanly', () => {
  const state = createHitFeedbackSystemState({
    popupPoolCapacity: 2,
    splashPoolCapacity: 2,
    popupLifetimeSeconds: 0.4,
    splashLifetimeSeconds: 0.2
  });

  const enemyPos = { x: 24, y: 18 };
  const r1 = spawnHitFeedback(state, enemyPos, 18.4, 'enemy_damage');
  assert.equal(r1.popupSpawned, true);
  assert.equal(r1.splashSpawned, true);
  assert.equal(state.popupPool.getActiveCount(), 1);
  assert.equal(state.splashPool.getActiveCount(), 1);

  const popup = state.popupPool.getAllItems().find((p) => p.active);
  assert.equal(popup?.amount, 18);
  assert.equal(popup?.worldPos.x, 24);
  assert.equal(popup?.worldPos.y, 18);

  // Heal/shield popups do not spawn ground-plane damage splash
  const rHeal = spawnHitFeedback(state, { x: 10, y: 10 }, 15, 'heal');
  assert.equal(rHeal.popupSpawned, true);
  assert.equal(rHeal.splashSpawned, false);

  // Step past lifetime -> recycled
  for (let i = 0; i < 12; i += 1) {
    stepHitFeedback(state, 0.05);
  }
  assert.equal(state.popupPool.getActiveCount(), 0);
  assert.equal(state.splashPool.getActiveCount(), 0);

  // Reset clears active items
  spawnHitFeedback(state, { x: 5, y: 5 }, 25, 'player_damage');
  resetHitFeedbackState(state);
  assert.equal(state.popupPool.getActiveCount(), 0);
  assert.equal(state.splashPool.getActiveCount(), 0);
});

test('ATC-T-09-08: supports dynamic splash color override and kill-splash radius', () => {
  const state = createHitFeedbackSystemState({
    popupPoolCapacity: 4,
    splashPoolCapacity: 4,
    popupLifetimeSeconds: 0.4,
    splashLifetimeSeconds: 0.3
  });
  const res = spawnHitFeedback(state, { x: 15, y: 20 }, 30, 'enemy_damage', undefined, 0xf97316);
  assert.equal(res.splashSpawned, true);
  const splash = state.splashPool.getAllItems().find((s) => s.active);
  assert.equal(splash?.colorRgb, 0xf97316);
});

test('ATC-T-09-09: kill-splash uses larger radius, longer lifetime, and isKill flag', () => {
  const state = createHitFeedbackSystemState({
    popupPoolCapacity: 4,
    splashPoolCapacity: 4,
    popupLifetimeSeconds: 0.4,
    splashLifetimeSeconds: 0.35
  });
  const res = spawnHitFeedback(
    state,
    { x: 12, y: 14 },
    25,
    'enemy_damage',
    undefined,
    0xf97316,
    { radius: 0.88, lifetimeSeconds: 0.58, isKill: true }
  );
  assert.equal(res.splashSpawned, true);
  const splash = state.splashPool.getAllItems().find((s) => s.active);
  assert.equal(splash?.isKill, true);
  assert.equal(splash?.radius, 0.88);
  assert.equal(splash?.maxLifeSeconds, 0.58);
});
