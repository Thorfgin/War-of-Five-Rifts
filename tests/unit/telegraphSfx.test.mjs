import test from 'node:test';
import assert from 'node:assert/strict';
import { computeAttackTelegraphs } from '../../.test-build/src/gameplay/attackTelegraph.js';
import { SfxController } from '../../.test-build/src/audio/sfxController.js';

test('T-11B (REQ-13): computes attack telegraphs within window and marks radial archetypes', () => {
  const enemies = [
    { active: true, archetype: 'skirmisher', worldPos: { x: 20, y: 20 }, attackCooldownRemainingSeconds: 0.2 },
    { active: true, archetype: 'runner', worldPos: { x: 30, y: 20 }, attackCooldownRemainingSeconds: 2.0 },
    { active: false, archetype: 'runner', worldPos: { x: 10, y: 10 }, attackCooldownRemainingSeconds: 0.1 }
  ];
  const telegraphs = computeAttackTelegraphs(enemies, { x: 16, y: 16 });
  assert.equal(telegraphs.length, 1);
  assert.equal(telegraphs[0].isRadial, true);
  assert.ok(telegraphs[0].progress > 0 && telegraphs[0].progress <= 1);
});

test('T-11B (REQ-13): SfxController safely supports mute and Node headless fallback', () => {
  const sfx = new SfxController();
  assert.equal(sfx.isMuted(), false);
  sfx.play('hit');
  sfx.setMuted(true);
  assert.equal(sfx.isMuted(), true);
  sfx.play('kill');
});
