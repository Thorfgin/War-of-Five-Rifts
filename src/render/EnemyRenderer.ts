import { ArenaConfig, DEFAULT_ARENA_CONFIG } from '../config/arenaConfig.js';
import { EnemyConfig, DEFAULT_ENEMY_CONFIG } from '../config/enemyConfig.js';
import { computeEntityDepth, evaluateEntityFogVisibility, LAYER_DEPTH } from '../gameplay/fogVisibility.js';
import { worldToScreen, WorldPoint } from '../math/isometry.js';

export interface GroundHitboxLike {
  x?: number;
  y?: number;
  radiusX?: number;
  radiusY?: number;
  radius?: number;
}

export interface EnemyRenderItem {
  active: boolean;
  archetype?: 'runner' | 'skirmisher' | string;
  position?: WorldPoint;
  groundHitbox?: GroundHitboxLike;
  radius?: number;
  hp?: number;
  maxHp?: number;
  flashTimer?: number;
}

export interface EnemyProjectileRenderItem {
  active: boolean;
  position?: WorldPoint;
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

function resolveEnemyPosition(item: EnemyRenderItem): WorldPoint {
  if (item.position && typeof item.position.x === 'number' && typeof item.position.y === 'number') {
    return item.position;
  }
  return {
    x: item.groundHitbox?.x ?? 0,
    y: item.groundHitbox?.y ?? 0
  };
}

function resolveProjectilePosition(proj: EnemyProjectileRenderItem): WorldPoint {
  if (proj.position && typeof proj.position.x === 'number' && typeof proj.position.y === 'number') {
    return proj.position;
  }
  return {
    x: proj.x ?? 0,
    y: proj.y ?? 0
  };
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

    const circular = fogContext?.circular ?? this.arenaConfig.circularFogOfWar;
    const activeEnemies = enemies
      .filter((e) => {
        if (!e.active) return false;
        if (!fogContext) return true;
        const pos = resolveEnemyPosition(e);
        const vis = evaluateEntityFogVisibility(
          pos,
          fogContext.focusWorld,
          fogContext.exploredTiles,
          this.arenaConfig,
          circular
        );
        return vis.visible && vis.alpha > 0;
      })
      .sort((a, b) => {
        const posA = resolveEnemyPosition(a);
        const posB = resolveEnemyPosition(b);
        return computeEntityDepth(posA.x, posA.y) - computeEntityDepth(posB.x, posB.y);
      });

    const maxDepth = activeEnemies.reduce<number>((acc, e) => {
      const pos = resolveEnemyPosition(e);
      return Math.max(acc, computeEntityDepth(pos.x, pos.y));
    }, LAYER_DEPTH.ENTITY_BASE);

    if (typeof this.graphics.setDepth === 'function') {
      this.graphics.setDepth(maxDepth);
    }

    const halfW = this.arenaConfig.tileWidth * 0.5;
    const halfH = this.arenaConfig.tileHeight * 0.5;

    for (const enemy of activeEnemies) {
      const pos = resolveEnemyPosition(enemy);
      const screen = worldToScreen(pos, this.arenaConfig);
      const rTiles =
        enemy.radius ??
        enemy.groundHitbox?.radiusX ??
        enemy.groundHitbox?.radius ??
        0.45;
      const rx = Math.max(4, rTiles * halfW);
      const ry = Math.max(2, rTiles * halfH);

      const isFlashing = (enemy.flashTimer ?? 0) > 0;
      const isRunner = enemy.archetype === 'runner';
      const fillColor = isFlashing ? 0xffffff : isRunner ? 0xa855f7 : 0xec4899;
      const strokeColor = isRunner ? 0xe9d5ff : 0xfbcfe8;

      this.graphics.fillStyle(fillColor, 0.25);
      if (typeof this.graphics.fillPoints === 'function') {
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

      this.graphics.lineStyle(1.5, strokeColor, 0.85);
      if (typeof this.graphics.strokePoints === 'function') {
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

      const bodyHeight = isRunner ? 12 : 10;
      const bodyWidth = isRunner ? 7 : 8;
      this.graphics.fillStyle(fillColor, 1);
      if (typeof this.graphics.fillPoints === 'function') {
        this.graphics.fillPoints(
          [
            { x: screen.x, y: screen.y - bodyHeight - 4 },
            { x: screen.x + bodyWidth, y: screen.y - 4 },
            { x: screen.x, y: screen.y + 2 },
            { x: screen.x - bodyWidth, y: screen.y - 4 }
          ],
          true
        );
      } else {
        this.graphics.fillCircle(screen.x, screen.y - 6, Math.max(4, rx * 0.5));
      }
    }

    for (const proj of projectiles) {
      if (!proj.active) continue;
      const pos = resolveProjectilePosition(proj);
      if (fogContext) {
        const vis = evaluateEntityFogVisibility(
          pos,
          fogContext.focusWorld,
          fogContext.exploredTiles,
          this.arenaConfig,
          circular
        );
        if (!vis.visible || vis.alpha <= 0) continue;
      }

      const screen = worldToScreen(pos, this.arenaConfig);
      const pr = Math.max(3, (proj.radius ?? 0.2) * halfW * 0.45);
      this.graphics.fillStyle(0xfacc15, 0.95);
      this.graphics.fillCircle(screen.x, screen.y - 3, pr);
      this.graphics.lineStyle(1, 0xef4444, 0.9);
      this.graphics.strokeCircle(screen.x, screen.y - 3, pr);
    }
  }
}
