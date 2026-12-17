import { ArenaConfig, DEFAULT_ARENA_CONFIG } from '../config/arenaConfig.js';
import { worldToScreen } from '../math/isometry.js';

export interface GraphicsLike {
  clear(): void;
  lineStyle(width: number, color: number, alpha?: number): void;
  fillStyle(color: number, alpha?: number): void;
  fillPoints(points: Array<{ x: number; y: number }>, close?: boolean): void;
  strokePoints(points: Array<{ x: number; y: number }>, close?: boolean): void;
  setDepth?(depth: number): void;
}

export class IsoArenaRenderer {
  private readonly config: ArenaConfig;
  private readonly graphics: GraphicsLike;
  private initialized = false;
  private renderCount = 0;

  constructor(graphics: GraphicsLike, config: ArenaConfig = DEFAULT_ARENA_CONFIG) {
    this.graphics = graphics;
    this.config = config;
  }

  public isInitialized(): boolean {
    return this.initialized;
  }

  public getRenderCount(): number {
    return this.renderCount;
  }

  public renderArena(): void {
    this.graphics.clear();
    if (typeof this.graphics.setDepth === 'function') {
      this.graphics.setDepth(0);
    }

    const { cols, rows, floorColor, altTileColor, gridLineColor, borderColor } = this.config;

    for (let gx = 0; gx < cols; gx++) {
      for (let gy = 0; gy < rows; gy++) {
        const top = worldToScreen({ x: gx, y: gy }, this.config);
        const right = worldToScreen({ x: gx + 1, y: gy }, this.config);
        const bottom = worldToScreen({ x: gx + 1, y: gy + 1 }, this.config);
        const left = worldToScreen({ x: gx, y: gy + 1 }, this.config);

        const isAlt = (gx + gy) % 2 === 1;
        this.graphics.fillStyle(isAlt ? altTileColor : floorColor, 1);
        this.graphics.fillPoints([top, right, bottom, left], true);

        this.graphics.lineStyle(1, gridLineColor, 0.35);
        this.graphics.strokePoints([top, right, bottom, left], true);
      }
    }

    const outerTop = worldToScreen({ x: 0, y: 0 }, this.config);
    const outerRight = worldToScreen({ x: cols, y: 0 }, this.config);
    const outerBottom = worldToScreen({ x: cols, y: rows }, this.config);
    const outerLeft = worldToScreen({ x: 0, y: rows }, this.config);

    this.graphics.lineStyle(2, borderColor, 0.9);
    this.graphics.strokePoints([outerTop, outerRight, outerBottom, outerLeft], true);

    this.initialized = true;
    this.renderCount += 1;
  }
}
