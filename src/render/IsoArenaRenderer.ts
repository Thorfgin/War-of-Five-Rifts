import { ArenaConfig, DEFAULT_ARENA_CONFIG } from '../config/arenaConfig.js';
import { worldToScreen } from '../math/isometry.js';

export interface GraphicsLike {
  clear(): void;
  lineStyle(width: number, color: number, alpha?: number): void;
  fillStyle(color: number, alpha?: number): void;
  fillPoints(points: Array<{ x: number; y: number }>, close?: boolean): void;
  strokePoints(points: Array<{ x: number; y: number }>, close?: boolean): void;
  strokeEllipse?(x: number, y: number, width: number, height: number): void;
  fillEllipse?(x: number, y: number, width: number, height: number): void;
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

export interface CircularFogMetrics {
  centerScreen: { x: number; y: number };
  radiusTiles: number;
  ellipseWidthPx: number;
  ellipseHeightPx: number;
  outerEllipseWidthPx: number;
  outerEllipseHeightPx: number;
}

export function isWithinCircularSight(
  tileX: number,
  tileY: number,
  focusWorld: { x: number; y: number },
  radiusTiles: number,
  paddingTiles = 0
): boolean {
  const cx = tileX + 0.5 - focusWorld.x;
  const cy = tileY + 0.5 - focusWorld.y;
  const maxR = radiusTiles + paddingTiles;
  return cx * cx + cy * cy <= maxR * maxR;
}

export function computeCircularFogMetrics(
  focusWorld: { x: number; y: number },
  config: ArenaConfig = DEFAULT_ARENA_CONFIG
): CircularFogMetrics {
  const centerScreen = worldToScreen(focusWorld, config);
  const radiusTiles = Math.max(2, config.sightRadiusTiles);
  // In 2:1 isometric projection:
  // dx in world -> dx * (tileWidth / 2) in screen X
  // dy in world -> dy * (tileHeight / 2) in screen Y
  // A world circle of radius R projects to a screen ellipse with semi-axes:
  // rx = R * (tileWidth / 2), ry = R * (tileHeight / 2)
  const rx = radiusTiles * (config.tileWidth * 0.5);
  const ry = radiusTiles * (config.tileHeight * 0.5);
  const outerPad = 1.5;
  const outerRx = (radiusTiles + outerPad) * (config.tileWidth * 0.5);
  const outerRy = (radiusTiles + outerPad) * (config.tileHeight * 0.5);

  return {
    centerScreen,
    radiusTiles,
    ellipseWidthPx: rx * 2,
    ellipseHeightPx: ry * 2,
    outerEllipseWidthPx: outerRx * 2,
    outerEllipseHeightPx: outerRy * 2
  };
}

export function computeViewportTileBounds(
  focusWorld: { x: number; y: number },
  config: ArenaConfig = DEFAULT_ARENA_CONFIG
): TileCullBounds {
  const viewCols = Math.min(32, Math.max(1, config.maxViewCols));
  const viewRows = Math.min(32, Math.max(1, config.maxViewRows));
  const margin = Math.max(0, config.cullMarginTiles);

  const halfCols = Math.ceil(viewCols / 2);
  const halfRows = Math.ceil(viewRows / 2);

  const centerGx = Math.round(focusWorld.x);
  const centerGy = Math.round(focusWorld.y);

  const minGx = Math.max(0, centerGx - halfCols - margin);
  const maxGx = Math.min(config.cols, centerGx + halfCols + margin);
  const minGy = Math.max(0, centerGy - halfRows - margin);
  const maxGy = Math.min(config.rows, centerGy + halfRows + margin);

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

    const {
      floorColor,
      altTileColor,
      gridLineColor,
      borderColor,
      fogEdgeColor,
      cols,
      rows,
      sightRadiusTiles,
      circularFogOfWar
    } = this.config;

    const bounds = computeViewportTileBounds(this.lastFocusWorld, this.config);
    let drawnTiles = 0;

    for (let gx = bounds.minGx; gx < bounds.maxGx; gx++) {
      for (let gy = bounds.minGy; gy < bounds.maxGy; gy++) {
        if (circularFogOfWar && !isWithinCircularSight(gx, gy, this.lastFocusWorld, sightRadiusTiles, 2.5)) {
          continue;
        }

        const top = worldToScreen({ x: gx, y: gy }, this.config);
        const right = worldToScreen({ x: gx + 1, y: gy }, this.config);
        const bottom = worldToScreen({ x: gx + 1, y: gy + 1 }, this.config);
        const left = worldToScreen({ x: gx, y: gy + 1 }, this.config);

        const dx = gx + 0.5 - this.lastFocusWorld.x;
        const dy = gy + 0.5 - this.lastFocusWorld.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const falloff = circularFogOfWar
          ? Math.max(0.22, Math.min(1, 1.15 - Math.max(0, dist - sightRadiusTiles * 0.65) / (sightRadiusTiles * 0.55)))
          : 1;

        const isAlt = (gx + gy) % 2 === 1;
        this.graphics.fillStyle(isAlt ? altTileColor : floorColor, falloff);
        this.graphics.fillPoints([top, right, bottom, left], true);

        this.graphics.lineStyle(1, gridLineColor, 0.35 * falloff);
        this.graphics.strokePoints([top, right, bottom, left], true);
        drawnTiles += 1;
      }
    }

    if (circularFogOfWar) {
      const fog = computeCircularFogMetrics(this.lastFocusWorld, this.config);
      this.graphics.lineStyle(2, fogEdgeColor, 0.75);
      if (typeof this.graphics.strokeEllipse === 'function') {
        this.graphics.strokeEllipse(
          fog.centerScreen.x,
          fog.centerScreen.y,
          fog.ellipseWidthPx,
          fog.ellipseHeightPx
        );
      } else {
        this.graphics.strokePoints([
          { x: fog.centerScreen.x - fog.ellipseWidthPx * 0.5, y: fog.centerScreen.y },
          { x: fog.centerScreen.x, y: fog.centerScreen.y - fog.ellipseHeightPx * 0.5 },
          { x: fog.centerScreen.x + fog.ellipseWidthPx * 0.5, y: fog.centerScreen.y },
          { x: fog.centerScreen.x, y: fog.centerScreen.y + fog.ellipseHeightPx * 0.5 }
        ], true);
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
