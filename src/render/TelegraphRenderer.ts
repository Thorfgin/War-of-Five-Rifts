import { ArenaConfig } from '../config/arenaConfig.js';
import { worldToScreen } from '../math/isometry.js';
import { AttackTelegraph } from '../gameplay/attackTelegraph.js';

export interface TelegraphGraphicsLike {
  clear(): void;
  lineStyle(width: number, color: number, alpha?: number): void;
  beginPath(): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  strokePath(): void;
  strokeCircle(x: number, y: number, radius: number): void;
  setDepth?(depth: number): void;
}

export interface TelegraphSceneLike {
  add: {
    graphics(): TelegraphGraphicsLike;
  };
}

export class TelegraphRenderer {
  private readonly graphics: TelegraphGraphicsLike;

  public constructor(
    scene: TelegraphSceneLike,
    private readonly arenaConfig: ArenaConfig
  ) {
    this.graphics = scene.add.graphics();
    this.graphics.setDepth?.(11);
  }

  public render(telegraphs: ReadonlyArray<AttackTelegraph>): void {
    this.graphics.clear();
    for (let i = 0; i < telegraphs.length; i += 1) {
      const t = telegraphs[i];
      const start = worldToScreen(t.origin, this.arenaConfig);
      const end = worldToScreen(t.target, this.arenaConfig);
      const alpha = 0.25 + t.progress * 0.55;
      this.graphics.lineStyle(1.5, t.isRadial ? 0xf97316 : 0xfacc15, alpha);
      this.graphics.beginPath();
      this.graphics.moveTo(start.x, start.y);
      this.graphics.lineTo(end.x, end.y);
      this.graphics.strokePath();
      this.graphics.strokeCircle(start.x, start.y, 10 + t.progress * 14);
    }
  }

  public destroy(): void {
    this.graphics.clear();
  }
}
