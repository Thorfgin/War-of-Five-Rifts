import { ArenaConfig } from '../config/arenaConfig.js';
import { WorldPoint } from '../types/core.js';
import {
  computeMinimapPoints,
  computeOffscreenArrowIndicators
} from '../gameplay/offscreenNavigation.js';

export interface IndicatorGraphicsLike {
  clear(): void;
  fillStyle(color: number, alpha?: number): void;
  fillRect(x: number, y: number, w: number, h: number): void;
  fillCircle(x: number, y: number, radius: number): void;
  lineStyle(width: number, color: number, alpha?: number): void;
  strokeRect(x: number, y: number, w: number, h: number): void;
  fillTriangle(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number): void;
  setScrollFactor?(x: number, y?: number): void;
  setDepth?(depth: number): void;
}

export interface IndicatorSceneLike {
  scale?: { width: number; height: number };
  add: {
    graphics(): IndicatorGraphicsLike;
  };
}

export class OffscreenIndicatorRenderer {
  private readonly graphics: IndicatorGraphicsLike;

  public constructor(
    private readonly scene: IndicatorSceneLike,
    private readonly arenaConfig: ArenaConfig
  ) {
    this.graphics = scene.add.graphics();
    this.graphics.setScrollFactor?.(0, 0);
    this.graphics.setDepth?.(55);
  }

  public render(
    enemies: ReadonlyArray<{ active: boolean; worldPos: WorldPoint }>,
    playerPos: WorldPoint
  ): void {
    this.graphics.clear();
    const width = this.scene.scale?.width ?? 1280;
    const height = this.scene.scale?.height ?? 720;

    // Direction arrows for enemies outside sightRadius but within cull distance
    const arrows = computeOffscreenArrowIndicators(
      enemies,
      playerPos,
      width,
      height,
      this.arenaConfig
    );
    this.graphics.fillStyle(0xf97316, 0.85);
    for (let i = 0; i < arrows.length; i += 1) {
      const a = arrows[i];
      const perpX = -a.dirY * 6;
      const perpY = a.dirX * 6;
      const tipX = a.screenX + a.dirX * 10;
      const tipY = a.screenY + a.dirY * 10;
      this.graphics.fillTriangle(
        tipX,
        tipY,
        a.screenX - a.dirX * 5 + perpX,
        a.screenY - a.dirY * 5 + perpY,
        a.screenX - a.dirX * 5 - perpX,
        a.screenY - a.dirY * 5 - perpY
      );
    }

    // Compact 128x128 minimap box in top-right corner
    const mapSize = 112;
    const margin = 14;
    const mapX = Math.max(margin, width - mapSize - margin);
    const mapY = margin;
    this.graphics.fillStyle(0x0f172a, 0.78);
    this.graphics.fillRect(mapX, mapY, mapSize, mapSize);
    this.graphics.lineStyle(1.5, 0x38bdf8, 0.85);
    this.graphics.strokeRect(mapX, mapY, mapSize, mapSize);

    const pts = computeMinimapPoints(enemies, this.arenaConfig);
    this.graphics.fillStyle(0xef4444, 0.9);
    for (let i = 0; i < pts.length; i += 1) {
      const px = mapX + pts[i].normX * mapSize;
      const py = mapY + pts[i].normY * mapSize;
      this.graphics.fillCircle(px, py, 2.2);
    }

    const cols = Math.max(1, this.arenaConfig.cols);
    const rows = Math.max(1, this.arenaConfig.rows);
    const playerX = mapX + Math.max(0, Math.min(1, playerPos.x / cols)) * mapSize;
    const playerY = mapY + Math.max(0, Math.min(1, playerPos.y / rows)) * mapSize;
    this.graphics.fillStyle(0x38bdf8, 1);
    this.graphics.fillCircle(playerX, playerY, 3.2);
  }

  public destroy(): void {
    this.graphics.clear();
  }
}
