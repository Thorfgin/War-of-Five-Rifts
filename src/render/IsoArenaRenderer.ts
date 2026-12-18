import { ArenaConfig, DEFAULT_ARENA_CONFIG } from '../config/arenaConfig.js';
import { worldToScreen } from '../math/isometry.js';

export type FogState = 'unexplored' | 'explored' | 'visible';

export interface GraphicsLike {
  clear(): void;
  lineStyle(width: number, color: number, alpha?: number): void;
  fillStyle(color: number, alpha?: number): void;
  fillPoints(points: Array<{ x: number; y: number }>, close?: boolean): void;
  strokePoints(points: Array<{ x: number; y: number }>, close?: boolean): void;
  fillCircle?(x: number, y: number, radius: number): void;
  strokeCircle?(x: number, y: number, radius: number): void;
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

export function computeTileFogAlpha(
  tileX: number,
  tileY: number,
  focusWorld: { x: number; y: number },
  sightRadiusTiles: number,
  circularFogOfWar: boolean
): number {
  if (!circularFogOfWar) {
    return 1;
  }
  const dx = tileX + 0.5 - focusWorld.x;
  const dy = tileY + 0.5 - focusWorld.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const innerRadius = sightRadiusTiles * 0.65;
  const outerRadius = sightRadiusTiles + 2.5;
  const minAlpha = 0.2;
  if (dist <= innerRadius) {
    return 1;
  }
  if (dist >= outerRadius) {
    return minAlpha;
  }
  const t = (dist - innerRadius) / (outerRadius - innerRadius);
  const smooth = t * t * (3 - 2 * t);
  return Math.max(minAlpha, Math.min(1, 1 - smooth * (1 - minAlpha)));
}

export class IsoArenaRenderer {
  private readonly config: ArenaConfig;
  private readonly graphics: GraphicsLike;
  private initialized = false;
  private renderCount = 0;
  private lastTileCount = 0;
  private lastFocusWorld: { x: number; y: number };
  private exploredTiles: Set<number> = new Set<number>();

  constructor(graphics: GraphicsLike, config: ArenaConfig = DEFAULT_ARENA_CONFIG) {
    this.graphics = graphics;
    this.config = config;
    this.lastFocusWorld = { x: config.cols * 0.5, y: config.rows * 0.5 };
  }

  public setTileExplored(tileX: number, tileY: number): boolean {
    if (tileX < 0 || tileX >= this.config.cols || tileY < 0 || tileY >= this.config.rows) {
      return false;
    }
    const key = tileY * this.config.cols + tileX;
    if (this.exploredTiles.has(key)) {
      return false;
    }
    this.exploredTiles.add(key);
    return true;
  }

  public hasTileExplored(tileX: number, tileY: number): boolean {
    const key = tileY * this.config.cols + tileX;
    return this.exploredTiles.has(key);
  }

  public getExploredTiles(): Set<number> {
    return this.exploredTiles;
  }

  public getFogOverlayDepth(): number {
    return 10;
  }

  public getEntityBaseDepth(worldX: number, worldY: number): number {
    return 20 + worldX + worldY;
  }

  public getEntityVisibility(
    entityWorldPos: { x: number; y: number },
    focusWorld: { x: number; y: number } = this.lastFocusWorld
  ): { fogState: FogState; visible: boolean; alpha: number; depth: number } {
    const tileX = Math.max(0, Math.min(this.config.cols - 1, Math.floor(entityWorldPos.x)));
    const tileY = Math.max(0, Math.min(this.config.rows - 1, Math.floor(entityWorldPos.y)));
    const key = tileY * this.config.cols + tileX;
    const depth = this.getEntityBaseDepth(entityWorldPos.x, entityWorldPos.y);

    if (!this.config.circularFogOfWar) {
      return { fogState: 'visible', visible: true, alpha: 1, depth };
    }

    const inSight =
      this.initialized &&
      isWithinCircularSight(tileX, tileY, focusWorld, this.config.sightRadiusTiles, 0);

    if (inSight) {
      return { fogState: 'visible', visible: true, alpha: 1, depth };
    }

    const fogState: FogState = this.exploredTiles.has(key) ? 'explored' : 'unexplored';
    return { fogState, visible: false, alpha: 0, depth };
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

  public getExploredCount(): number {
    return this.exploredTiles.size;
  }

  public getTileFogState(
    tileX: number,
    tileY: number,
    focusWorld: { x: number; y: number } = this.lastFocusWorld
  ): FogState {
    if (!this.config.circularFogOfWar) {
      return 'visible';
    }
    const key = tileY * this.config.cols + tileX;
    if (!this.initialized) {
      return this.exploredTiles.has(key) ? 'explored' : 'unexplored';
    }
    if (isWithinCircularSight(tileX, tileY, focusWorld, this.config.sightRadiusTiles, 0)) {
      return 'visible';
    }
    return this.exploredTiles.has(key) ? 'explored' : 'unexplored';
  }

  public markSightAreaExplored(
    focusWorld: { x: number; y: number },
    radiusTiles: number = this.config.sightRadiusTiles
  ): number {
    const rCeil = Math.ceil(radiusTiles);
    const minX = Math.max(0, Math.floor(focusWorld.x - rCeil));
    const maxX = Math.min(this.config.cols - 1, Math.ceil(focusWorld.x + rCeil));
    const minY = Math.max(0, Math.floor(focusWorld.y - rCeil));
    const maxY = Math.min(this.config.rows - 1, Math.ceil(focusWorld.y + rCeil));

    let newlyExplored = 0;
    for (let gx = minX; gx <= maxX; gx++) {
      for (let gy = minY; gy <= maxY; gy++) {
        if (isWithinCircularSight(gx, gy, focusWorld, radiusTiles, 0)) {
          const key = gy * this.config.cols + gx;
          if (!this.exploredTiles.has(key)) {
            this.exploredTiles.add(key);
            newlyExplored += 1;
          }
        }
      }
    }
    return newlyExplored;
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

    if (circularFogOfWar) {
      this.markSightAreaExplored(this.lastFocusWorld, sightRadiusTiles);
    }

    const bounds = computeViewportTileBounds(this.lastFocusWorld, this.config);
    let drawnTiles = 0;

    for (let gx = bounds.minGx; gx < bounds.maxGx; gx++) {
      for (let gy = bounds.minGy; gy < bounds.maxGy; gy++) {
        // Unified circular sight check: never render a second square/diamond tile system outside the circle
        if (circularFogOfWar && !isWithinCircularSight(gx, gy, this.lastFocusWorld, sightRadiusTiles, 1.5)) {
          continue;
        }

        const top = worldToScreen({ x: gx, y: gy }, this.config);
        const right = worldToScreen({ x: gx + 1, y: gy }, this.config);
        const bottom = worldToScreen({ x: gx + 1, y: gy + 1 }, this.config);
        const left = worldToScreen({ x: gx, y: gy + 1 }, this.config);

        const falloff = computeTileFogAlpha(
          gx,
          gy,
          this.lastFocusWorld,
          sightRadiusTiles,
          circularFogOfWar
        );
        if (falloff <= 0.01) {
          continue;
        }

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
      this.graphics.lineStyle(1.5, fogEdgeColor, 0.55);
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
