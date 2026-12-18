import { ArenaConfig, DEFAULT_ARENA_CONFIG } from '../config/arenaConfig.js';
import { EnemyConfig, DEFAULT_ENEMY_CONFIG } from '../config/enemyConfig.js';
import { worldToScreen, WorldPoint } from '../math/isometry.js';
import { computeLifetimeFadeAlpha } from './ProjectileVisualAtlas.js';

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
  remainingLifeSeconds?: number;
  maxLifeSeconds?: number;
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
  sightRadiusTiles?: number;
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

function computeFogEntityAlpha(pos: WorldPoint, fogContext?: FogRenderContext): number {
  if (!fogContext || typeof fogContext.sightRadiusTiles !== 'number') {
    return 1;
  }
  const dx = pos.x - fogContext.focusWorld.x;
  const dy = pos.y - fogContext.focusWorld.y;
  const dist = Math.hypot(dx, dy);
  const inner = fogContext.sightRadiusTiles;
  const outer = inner + 2.0;
  if (dist <= inner) {
    return 1;
  }
  if (dist >= outer) {
    return 0;
  }
  const t = (outer - dist) / (outer - inner);
  return t * t * (3 - 2 * t);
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
    fogContext?: FogRenderContext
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
      const alpha = computeFogEntityAlpha(pos, fogContext);
      if (alpha <= 0.02) continue;

      const screen = worldToScreen(pos, this.arenaConfig);
      const arch = resolveEnemyArchetype(enemy);
      const isRunner = arch === 'runner';
      const isFlashing = (enemy.flashTimer ?? 0) > 0;

      const rTiles =
        enemy.radius ??
        enemy.groundHitbox?.radiusX ??
        enemy.groundHitbox?.radius ??
        0.5;
      const rx = Math.max(8, rTiles * halfW * 0.9);
      const ry = Math.max(4, rTiles * halfH * 0.9);

      const baseColor = isRunner ? 0xa855f7 : 0xef4444;
      const accentColor = isRunner ? 0xc084fc : 0xf97316;
      const fillColor = isFlashing ? 0xffffff : baseColor;

      if (typeof this.graphics.fillPoints === 'function') {
        this.graphics.fillStyle(baseColor, 0.25 * alpha);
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
        this.graphics.lineStyle(1.5, accentColor, 0.95 * alpha);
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

      const markerHalfW = 5.5;
      const markerHalfH = 7;
      const markerY = screen.y - 7;

      if (typeof this.graphics.fillPoints === 'function') {
        this.graphics.fillStyle(fillColor, alpha);
        this.graphics.fillPoints(
          [
            { x: screen.x, y: markerY - markerHalfH },
            { x: screen.x + markerHalfW, y: markerY },
            { x: screen.x, y: markerY + markerHalfH },
            { x: screen.x - markerHalfW, y: markerY }
          ],
          true
        );
      } else {
        this.graphics.fillStyle(fillColor, alpha);
        this.graphics.fillCircle(screen.x, markerY, 5);
      }

      if (typeof this.graphics.strokePoints === 'function') {
        this.graphics.lineStyle(1.2, isFlashing ? 0xffffff : 0xf8fafc, 0.9 * alpha);
        this.graphics.strokePoints(
          [
            { x: screen.x, y: markerY - markerHalfH },
            { x: screen.x + markerHalfW, y: markerY },
            { x: screen.x, y: markerY + markerHalfH },
            { x: screen.x - markerHalfW, y: markerY }
          ],
          true
        );
      }

      if (
        typeof enemy.hp === 'number' &&
        typeof enemy.maxHp === 'number' &&
        enemy.maxHp > 0 &&
        enemy.hp < enemy.maxHp
      ) {
        const ratio = Math.max(0, Math.min(1, enemy.hp / enemy.maxHp));
        const barW = 18;
        const barH = 2.5;
        const bx = screen.x - barW * 0.5;
        const by = markerY - markerHalfH - 5;
        if (typeof this.graphics.fillRect === 'function') {
          this.graphics.fillStyle(0x050811, 0.9 * alpha);
          this.graphics.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
          this.graphics.fillStyle(fillColor, alpha);
          this.graphics.fillRect(bx, by, barW * ratio, barH);
        }
      }
    }

    for (const proj of projectiles) {
      if (!proj || proj.active === false) continue;
      const pos = resolveProjectileWorldPos(proj);
      const alpha = computeFogEntityAlpha(pos, fogContext);
      if (alpha <= 0.02) continue;

      const screen = worldToScreen(pos, this.arenaConfig);
      const lifeFade =
        typeof proj.remainingLifeSeconds === 'number' &&
        typeof proj.maxLifeSeconds === 'number' &&
        proj.maxLifeSeconds > 0
          ? computeLifetimeFadeAlpha(proj.remainingLifeSeconds, proj.maxLifeSeconds)
          : 1;
      const projAlpha = alpha * lifeFade;
      const pr = 3.5 * (0.65 + 0.35 * lifeFade);
      const py = screen.y - 4;

      if (typeof this.graphics.fillPoints === 'function') {
        this.graphics.fillStyle(0xef4444, projAlpha);
        this.graphics.fillPoints(
          [
            { x: screen.x, y: py - pr },
            { x: screen.x + pr, y: py },
            { x: screen.x, y: py + pr },
            { x: screen.x - pr, y: py }
          ],
          true
        );
      } else {
        this.graphics.fillStyle(0xef4444, projAlpha);
        this.graphics.fillCircle(screen.x, py, pr);
      }

      if (typeof this.graphics.strokePoints === 'function') {
        this.graphics.lineStyle(1.1, 0xfacc15, 0.95 * projAlpha);
        this.graphics.strokePoints(
          [
            { x: screen.x, y: py - pr },
            { x: screen.x + pr, y: py },
            { x: screen.x, y: py + pr },
            { x: screen.x - pr, y: py }
          ],
          true
        );
      }
    }
  }
}
