import { ArenaConfig, DEFAULT_ARENA_CONFIG } from '../config/arenaConfig.js';
import { EnemyConfig, DEFAULT_ENEMY_CONFIG } from '../config/enemyConfig.js';
import { worldToScreen, WorldPoint } from '../math/isometry.js';

export interface GroundHitboxLike {
  x?: number;
  y?: number;
  cx?: number;
  cy?: number;
  radiusX?: number;
  radiusY?: number;
  radius?: number;
}

export interface EnemyRenderItem {
  active?: boolean;
  archetype?: 'runner' | 'skirmisher' | string;
  kind?: string;
  type?: string;
  position?: WorldPoint;
  worldPos?: WorldPoint;
  x?: number;
  y?: number;
  groundHitbox?: GroundHitboxLike;
  radius?: number;
  hp?: number;
  maxHp?: number;
  flashTimer?: number;
}

export interface EnemyProjectileRenderItem {
  active?: boolean;
  position?: WorldPoint;
  worldPos?: WorldPoint;
  prevPosition?: WorldPoint;
  x?: number;
  y?: number;
  radius?: number;
}

export interface EnemyGraphicsLike {
  clear(): void;
  lineStyle(width: number, color: number, alpha?: number): void;
  fillStyle(color: number, alpha?: number): void;
  fillCircle(x: number, y: number, radius: number): void;
  strokeCircle(x: number, y: number, radius: number): void;
  fillRect?(x: number, y: number, width: number, height: number): void;
  fillPoints?(points: Array<{ x: number; y: number }>, close?: boolean): void;
  strokePoints?(points: Array<{ x: number; y: number }>, close?: boolean): void;
  setDepth?(depth: number): void;
  setVisible?(visible: boolean): void;
  setAlpha?(alpha: number): void;
}

export interface FogRenderContext {
  focusWorld: WorldPoint;
  exploredTiles?: ReadonlySet<number> | null;
  circular?: boolean;
}

export function resolveEnemyWorldPos(item: EnemyRenderItem): WorldPoint {
  if (item.worldPos && typeof item.worldPos.x === 'number' && typeof item.worldPos.y === 'number') {
    return item.worldPos;
  }
  if (item.position && typeof item.position.x === 'number' && typeof item.position.y === 'number') {
    return item.position;
  }
  if (item.groundHitbox) {
    const gx = item.groundHitbox.cx ?? item.groundHitbox.x;
    const gy = item.groundHitbox.cy ?? item.groundHitbox.y;
    if (typeof gx === 'number' && typeof gy === 'number') {
      return { x: gx, y: gy };
    }
  }
  if (typeof item.x === 'number' && typeof item.y === 'number') {
    return { x: item.x, y: item.y };
  }
  return { x: 0, y: 0 };
}

export function resolveProjectileWorldPos(proj: EnemyProjectileRenderItem): WorldPoint {
  if (proj.worldPos && typeof proj.worldPos.x === 'number' && typeof proj.worldPos.y === 'number') {
    return proj.worldPos;
  }
  if (proj.position && typeof proj.position.x === 'number' && typeof proj.position.y === 'number') {
    return proj.position;
  }
  return {
    x: proj.x ?? 0,
    y: proj.y ?? 0
  };
}

export function resolveEnemyArchetype(enemy: EnemyRenderItem): string {
  return String(enemy.archetype ?? enemy.kind ?? enemy.type ?? 'runner').toLowerCase();
}

export class EnemyRenderer {
  private readonly graphics: EnemyGraphicsLike;
  private readonly arenaConfig: ArenaConfig;
  private readonly enemyConfig: EnemyConfig;

  constructor(
    graphics: EnemyGraphicsLike,
    arenaConfig: ArenaConfig = DEFAULT_ARENA_CONFIG,
    enemyConfig: EnemyConfig = DEFAULT_ENEMY_CONFIG
  ) {
    this.graphics = graphics;
    this.arenaConfig = arenaConfig;
    this.enemyConfig = enemyConfig;
  }

  public render(
    enemies: ReadonlyArray<EnemyRenderItem>,
    projectiles: ReadonlyArray<EnemyProjectileRenderItem> = [],
    _fogContext?: FogRenderContext
  ): void {
    void this.enemyConfig;
    this.graphics.clear();

    if (typeof this.graphics.setVisible === 'function') {
      this.graphics.setVisible(true);
    }
    if (typeof this.graphics.setAlpha === 'function') {
      this.graphics.setAlpha(1);
    }

    const activeEnemies = enemies.filter((e) => e && e.active !== false);
    const halfW = this.arenaConfig.tileWidth * 0.5;
    const halfH = this.arenaConfig.tileHeight * 0.5;

    for (const enemy of activeEnemies) {
      const pos = resolveEnemyWorldPos(enemy);
      const screen = worldToScreen(pos, this.arenaConfig);
      const arch = resolveEnemyArchetype(enemy);
      const isRunner = arch === 'runner';
      const isFlashing = (enemy.flashTimer ?? 0) > 0;

      const rTiles =
        enemy.radius ??
        enemy.groundHitbox?.radiusX ??
        enemy.groundHitbox?.radius ??
        0.65;
      const rx = Math.max(10, rTiles * halfW);
      const ry = Math.max(5, rTiles * halfH);

      const fillColor = isFlashing ? 0xffffff : isRunner ? 0xff1e7a : 0xff7700;
      const accentColor = isRunner ? 0xff85c0 : 0xffb74d;

      if (typeof this.graphics.fillPoints === 'function') {
        this.graphics.fillStyle(fillColor, 0.35);
        this.graphics.fillPoints(
          [
            { x: screen.x, y: screen.y - ry },
            { x: screen.x + rx, y: screen.y },
            { x: screen.x, y: screen.y + ry },
            { x: screen.x - rx, y: screen.y }
          ],
          true
        );
      }

      if (typeof this.graphics.strokePoints === 'function') {
        this.graphics.lineStyle(2, accentColor, 1);
        this.graphics.strokePoints(
          [
            { x: screen.x, y: screen.y - ry },
            { x: screen.x + rx, y: screen.y },
            { x: screen.x, y: screen.y + ry },
            { x: screen.x - rx, y: screen.y }
          ],
          true
        );
      }

      this.graphics.fillStyle(fillColor, 1);
      this.graphics.fillCircle(screen.x, screen.y - 8, 11);

      this.graphics.lineStyle(2.5, 0xffffff, 1);
      this.graphics.strokeCircle(screen.x, screen.y - 8, 11);

      this.graphics.lineStyle(1.5, accentColor, 0.95);
      this.graphics.strokeCircle(screen.x, screen.y - 8, 15);

      if (typeof enemy.hp === 'number' && typeof enemy.maxHp === 'number' && enemy.maxHp > 0) {
        const ratio = Math.max(0, Math.min(1, enemy.hp / enemy.maxHp));
        const barW = 26;
        const barH = 4;
        const bx = screen.x - barW * 0.5;
        const by = screen.y - 28;
        if (typeof this.graphics.fillRect === 'function') {
          this.graphics.fillStyle(0x050811, 0.95);
          this.graphics.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
          this.graphics.fillStyle(fillColor, 1);
          this.graphics.fillRect(bx, by, barW * ratio, barH);
        }
      }
    }

    for (const proj of projectiles) {
      if (!proj || proj.active === false) continue;
      const pos = resolveProjectileWorldPos(proj);
      const screen = worldToScreen(pos, this.arenaConfig);
      const pr = Math.max(4, (proj.radius ?? 0.25) * halfW * 0.5);
      this.graphics.fillStyle(0xfacc15, 1);
      this.graphics.fillCircle(screen.x, screen.y - 4, pr);
      this.graphics.lineStyle(1.5, 0xff1e7a, 1);
      this.graphics.strokeCircle(screen.x, screen.y - 4, pr);
    }
  }
}
