import { WorldPoint } from '../types/core.js';

export interface RiftShardConfig {
  readonly magnetRadiusTiles: number;
  readonly pickupRadiusTiles: number;
  readonly pullSpeedTilesPerSec: number;
  readonly dropGraceSeconds: number;
  readonly maxActiveShards: number;
  readonly shardLifetimeSeconds: number;
}

export const DEFAULT_RIFT_SHARD_CONFIG: RiftShardConfig = {
  magnetRadiusTiles: 2.2,
  pickupRadiusTiles: 1.0,
  pullSpeedTilesPerSec: 9.5,
  dropGraceSeconds: 0.22,
  maxActiveShards: 256,
  shardLifetimeSeconds: 60
};

export interface RiftShardEntity {
  id: number;
  active: boolean;
  position: WorldPoint;
  value: number;
  ageSeconds: number;
  magnetized: boolean;
}

export interface RiftShardSystemState {
  shards: RiftShardEntity[];
  collectedShards: number;
  nextId: number;
}

export function createRiftShardSystemState(): RiftShardSystemState {
  return {
    shards: [],
    collectedShards: 0,
    nextId: 1
  };
}

export function resetRiftShardSystemState(state: RiftShardSystemState): void {
  state.shards.length = 0;
  state.collectedShards = 0;
  state.nextId = 1;
}

export function spawnRiftShard(
  state: RiftShardSystemState,
  worldPos: WorldPoint,
  value = 1,
  config: RiftShardConfig = DEFAULT_RIFT_SHARD_CONFIG
): RiftShardEntity {
  const safeValue = Math.max(1, Math.floor(value));
  let slot = state.shards.find((s) => !s.active);
  if (!slot) {
    if (state.shards.length >= config.maxActiveShards) {
      slot = state.shards[0];
    } else {
      slot = {
        id: state.nextId++,
        active: false,
        position: { x: 0, y: 0 },
        value: 1,
        ageSeconds: 0,
        magnetized: false
      };
      state.shards.push(slot);
    }
  }
  slot.id = state.nextId++;
  slot.active = true;
  slot.position.x = worldPos.x;
  slot.position.y = worldPos.y;
  slot.value = safeValue;
  slot.ageSeconds = 0;
  slot.magnetized = false;
  return slot;
}

export function updateRiftShards(
  state: RiftShardSystemState,
  playerPos: WorldPoint,
  dtSeconds: number,
  config: RiftShardConfig = DEFAULT_RIFT_SHARD_CONFIG
): number {
  const dt = Math.max(0, dtSeconds);
  const magnetR = Math.max(0.25, config.magnetRadiusTiles);
  const pickupR = Math.max(0.2, Math.min(magnetR, config.pickupRadiusTiles));
  const pullSpeed = Math.max(1, config.pullSpeedTilesPerSec);
  const grace = Math.max(0, config.dropGraceSeconds);
  let pickedThisStep = 0;

  for (let i = 0; i < state.shards.length; i += 1) {
    const shard = state.shards[i];
    if (!shard || !shard.active) continue;

    shard.ageSeconds += dt;
    if (shard.ageSeconds >= config.shardLifetimeSeconds) {
      shard.active = false;
      shard.magnetized = false;
      continue;
    }

    const dx = playerPos.x - shard.position.x;
    const dy = playerPos.y - shard.position.y;
    const dist = Math.hypot(dx, dy);

    if (shard.ageSeconds >= grace && dist <= pickupR) {
      shard.active = false;
      shard.magnetized = false;
      state.collectedShards += shard.value;
      pickedThisStep += shard.value;
      continue;
    }

    if (shard.ageSeconds >= grace && (dist <= magnetR || shard.magnetized)) {
      shard.magnetized = true;
      const boost = 1 + Math.max(0, (magnetR - dist) / magnetR) * 0.85;
      const step = Math.min(dist, pullSpeed * boost * dt);
      if (dist > 1e-5) {
        shard.position.x += (dx / dist) * step;
        shard.position.y += (dy / dist) * step;
      }
    }
  }

  return pickedThisStep;
}
