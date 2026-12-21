import { ArenaConfig } from '../config/arenaConfig.js';
import { worldToScreen } from '../math/isometry.js';
import { RiftShardEntity } from '../gameplay/riftShardSystem.js';

export interface ShardGraphicsLike {
  clear(): void;
  fillStyle(color: number, alpha?: number): void;
  fillPoints(points: ReadonlyArray<{ x: number; y: number }>, closePath?: boolean): void;
  fillCircle(x: number, y: number, radius: number): void;
  lineStyle(width: number, color: number, alpha?: number): void;
  beginPath?(): void;
  moveTo?(x: number, y: number): void;
  lineTo?(x: number, y: number): void;
  strokePath?(): void;
  strokeCircle(x: number, y: number, radius: number): void;
  setDepth?(depth: number): void;
}

export interface ShardSceneLike {
  add: {
    graphics(): ShardGraphicsLike;
  };
}

export class RiftShardRenderer {
  private readonly graphics: ShardGraphicsLike;

  public constructor(
    scene: ShardSceneLike,
    private readonly arenaConfig: ArenaConfig
  ) {
    this.graphics = scene.add.graphics();
    this.graphics.setDepth?.(18);
  }

  public render(
    shards: ReadonlyArray<RiftShardEntity>,
    playerPos?: { x: number; y: number },
    magnetRadiusTiles = 2.2
  ): void {
    const g = this.graphics;
    g.clear();

    // Isometric ground-plane magnet indicator matching exact magnetRadiusTiles
    if (playerPos && typeof g.beginPath === 'function' && typeof g.moveTo === 'function' && typeof g.lineTo === 'function' && typeof g.strokePath === 'function') {
      const segments = 24;
      const r = Math.max(0.25, magnetRadiusTiles);
      g.lineStyle(1, 0x38bdf8, 0.25);
      g.beginPath();
      for (let s = 0; s <= segments; s += 1) {
        const angle = (s / segments) * Math.PI * 2;
        const pt = worldToScreen(
          {
            x: playerPos.x + Math.cos(angle) * r,
            y: playerPos.y + Math.sin(angle) * r
          },
          this.arenaConfig
        );
        if (s === 0) g.moveTo(pt.x, pt.y);
        else g.lineTo(pt.x, pt.y);
      }
      g.strokePath();
    }

    for (let i = 0; i < shards.length; i += 1) {
      const shard = shards[i];
      if (!shard || !shard.active) continue;
      const pos = worldToScreen(shard.position, this.arenaConfig);
      const bob = Math.sin(shard.ageSeconds * 6) * 0.8;
      const rx = 1.75;
      const ry = 2.4;

      // Compact ground shadow
      g.fillStyle(0x020617, 0.5);
      g.fillCircle(pos.x, pos.y + 1.2, 1.3);

      // Subtle outer cyan halo
      g.fillStyle(shard.magnetized ? 0xbae6fd : 0x38bdf8, 0.35);
      g.fillCircle(pos.x, pos.y - 1 + bob * 0.35, rx + 1.0);

      // Crisp mini-gem diamond (~25% of previous size)
      g.fillStyle(shard.magnetized ? 0xf0f9ff : 0x7dd3fc, 0.98);
      g.fillPoints(
        [
          { x: pos.x, y: pos.y - 1 - ry + bob * 0.35 },
          { x: pos.x + rx, y: pos.y - 1 + bob * 0.35 },
          { x: pos.x, y: pos.y - 1 + ry + bob * 0.35 },
          { x: pos.x - rx, y: pos.y - 1 + bob * 0.35 }
        ],
        true
      );
    }
  }

  public destroy(): void {
    this.graphics.clear();
  }
}
