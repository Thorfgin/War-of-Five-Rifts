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

export interface TileCullBounds {
  minGx: number;
  maxGx: number;
  minGy: number;
  maxGy: number;
  renderedCols: number;
  renderedRows: number;
}

export function computeViewportTileBounds(
  focusWorld: { x: number; y: number },
  config: ArenaConfig = DEFAULT_ARENA_CONFIG
): TileCullBounds {
  const viewCols = Math.min(32, Math.max(1, config.maxViewCols));
  const viewRows = Math.min(32, Math.max(1, config.maxViewRows));
  const margin = Math.max(0, config.cullMarginTiles);

  const halfCols = Math.floor(viewCols / 2);
  const halfRows = Math.floor(viewRows / 2);

  const centerGx = Math.floor(focusWorld.x);
  const centerGy = Math.floor(focusWorld.y);

  let startGx = centerGx - halfCols;
  let endGx = startGx + viewCols;

  if (startGx < 0) {
    endGx = Math.min(config.cols, endGx + Math.abs(startGx));
    startGx = 0;
  }
  if (endGx > config.cols) {
    startGx = Math.max(0, startGx - (endGx - config.cols));
    endGx = config.cols;
  }

  let startGy = centerGy - halfRows;
  let endGy = startGy + viewRows;

  if (startGy < 0) {
    endGy = Math.min(config.rows, endGy + Math.abs(startGy));
    startGy = 0;
  }
  if (endGy > config.rows) {
    startGy = Math.max(0, startGy - (endGy - config.rows));
    endGy = config.rows;
  }

  const minGx = Math.max(0, startGx - margin);
  const maxGx = Math.min(config.cols, endGx + margin);
  const minGy = Math.max(0, startGy - margin);
  const maxGy = Math.min(config.rows, endGy + margin);

  return {
    minGx,
    maxGx,
    minGy,
    maxGy,
    renderedCols: Math.max(0, maxGx - minGx),
    renderedRows: Math.max(0, maxGy - minGy)
  };
}

export class IsoArenaRenderer {
  private readonly config: ArenaConfig;
  private readonly graphics: GraphicsLike;
  private initialized = false;
  private renderCount = 0;
  private lastTileCount = 0;
  private lastFocusWorld: { x: number; y: number };

  constructor(graphics: GraphicsLike, config: ArenaConfig = DEFAULT_ARENA_CONFIG) {
    this.graphics = graphics;
    this.config = config;
    this.lastFocusWorld = { x: config.cols * 0.5, y: config.rows * 0.5 };
  }

  public isInitialized(): boolean {
    return this.initialized;
  }

  public getRenderCount(): number {
    return this.renderCount;
  }

  public getLastTileCount(): number {
    return this.lastTileCount;
  }

  public renderArena(focusWorld: { x: number; y: number } = this.lastFocusWorld): void {
    this.lastFocusWorld = { x: focusWorld.x, y: focusWorld.y };
    this.graphics.clear();
    if (typeof this.graphics.setDepth === 'function') {
      this.graphics.setDepth(0);
    }

    const { floorColor, altTileColor, gridLineColor, borderColor, cols, rows } = this.config;
    const bounds = computeViewportTileBounds(this.lastFocusWorld, this.config);
    let drawnTiles = 0;

    for (let gx = bounds.minGx; gx < bounds.maxGx; gx++) {
      for (let gy = bounds.minGy; gy < bounds.maxGy; gy++) {
        const top = worldToScreen({ x: gx, y: gy }, this.config);
        const right = worldToScreen({ x: gx + 1, y: gy }, this.config);
        const bottom = worldToScreen({ x: gx + 1, y: gy + 1 }, this.config);
        const left = worldToScreen({ x: gx, y: gy + 1 }, this.config);

        const isAlt = (gx + gy) % 2 === 1;
        this.graphics.fillStyle(isAlt ? altTileColor : floorColor, 1);
        this.graphics.fillPoints([top, right, bottom, left], true);

        this.graphics.lineStyle(1, gridLineColor, 0.35);
        this.graphics.strokePoints([top, right, bottom, left], true);
        drawnTiles += 1;
      }
    }

    const outerTop = worldToScreen({ x: 0, y: 0 }, this.config);
    const outerRight = worldToScreen({ x: cols, y: 0 }, this.config);
    const outerBottom = worldToScreen({ x: cols, y: rows }, this.config);
    const outerLeft = worldToScreen({ x: 0, y: rows }, this.config);

    this.graphics.lineStyle(2, borderColor, 0.9);
    this.graphics.strokePoints([outerTop, outerRight, outerBottom, outerLeft], true);

    this.lastTileCount = drawnTiles;
    this.initialized = true;
    this.renderCount += 1;
  }
}
