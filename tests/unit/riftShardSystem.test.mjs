import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createRiftShardSystemState,
  DEFAULT_RIFT_SHARD_CONFIG,
  resetRiftShardSystemState,
  spawnRiftShard,
  updateRiftShards
} from '../../.test-build/src/gameplay/riftShardSystem.js';

test('T-10 (REQ-04): drops physical shard on kill, pulls within magnet radius, and collects on pickup', () => {
  const state = createRiftShardSystemState();
  const cfg = { ...DEFAULT_RIFT_SHARD_CONFIG, magnetRadiusTiles: 6, pickupRadiusTiles: 1.2, dropGraceSeconds: 0 };

  spawnRiftShard(state, { x: 24, y: 20 }, 1, cfg);
  assert.equal(state.collectedShards, 0);

  // Player at (20, 20) -> distance 4 (inside magnet radius 6)
  updateRiftShards(state, { x: 20, y: 20 }, 0.2, cfg);
  assert.ok(state.shards[0].magnetized);
  assert.ok(state.shards[0].position.x < 24);

  // Move player right next to shard to collect
  updateRiftShards(state, { x: state.shards[0].position.x, y: state.shards[0].position.y }, 0.1, cfg);
  assert.equal(state.collectedShards, 1);

  resetRiftShardSystemState(state);
  assert.equal(state.collectedShards, 0);
  assert.equal(state.shards.length, 0);
});
