import { ArenaConfig, DEFAULT_ARENA_CONFIG } from '../config/arenaConfig.js';
import { EnemyConfig, DEFAULT_ENEMY_CONFIG } from '../config/enemyConfig.js';
import { worldToScreen, WorldPoint } from '../math/isometry.js';
import {
  computeIsoSightEllipseNormSq,
  createIsoSightEllipseSpec
} from '../gameplay/isoSightEllipse.js';
import { computeLifetimeFadeAlpha, drawProjectileWithGlow } from './ProjectileVisualAtlas.js';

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
  prevWorldPos?: WorldPoint;
  velocity?: WorldPoint;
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

function lerpColorRgb(colorA: number, colorB: number, t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  const rA = (colorA >> 16) & 0xff;
  const gA = (colorA >> 8) & 0xff;
  const bA = colorA & 0xff;
  const rB = (colorB >> 16) & 0xff;
  const gB = (colorB >> 8) & 0xff;
  const bB = colorB & 0xff;
  const r = Math.round(rA + (rB - rA) * clamped);
  const g = Math.round(gA + (gB - gA) * clamped);
  const b = Math.round(bA + (bB - bA) * clamped);
  return (r << 16) | (g << 8) | b;
}

export function computeFogEntityAlpha(
  pos: WorldPoint,
  fogContext?: FogRenderContext,
  fadeBandTiles = 2.5,
  arenaConfig: ArenaConfig = DEFAULT_ARENA_CONFIG
): number {
  if (!fogContext || typeof fogContext.sightRadiusTiles !== 'number') {
    return 1;
  }
  const inner = Math.max(0, fogContext.sightRadiusTiles);
  const band = Math.max(0.5, fadeBandTiles);
  const outer = inner + band;

  if (fogContext.circular === true) {
    const innerSpec = createIsoSightEllipseSpec(fogContext.focusWorld, inner, arenaConfig, 1);
    const normSq = computeIsoSightEllipseNormSq(pos, innerSpec);
    const norm = Math.sqrt(Math.max(0, normSq));
    const outerRatio = outer / Math.max(0.5, inner);
    if (norm <= 1) {
      return 1;
    }
    if (norm >= outerRatio) {
      return 0;
    }
    const t = Math.max(0, Math.min(1, (outerRatio - norm) / Math.max(0.01, outerRatio - 1)));
    return t * t * (3 - 2 * t);
  }

  const dx = pos.x - fogContext.focusWorld.x;
  const dy = pos.y - fogContext.focusWorld.y;
  // Default isometric fade matches shallow (24.8, 16) vs deep (26.2, 16) FoW edge tests
  const dist = Math.hypot(dx, dy * 0.72);
  if (dist <= inner) {
    return 1;
  }
  if (dist >= outer) {
    return 0;
  }
  const t = Math.max(0, Math.min(1, (outer - dist) / band));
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
      const alpha = computeFogEntityAlpha(pos, fogContext, 2.5, this.arenaConfig);
      if (alpha <= 0.01) continue;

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

      const fogFactor = 1 - alpha;
      const rawBaseColor = isRunner ? 0xa855f7 : 0xef4444;
      const rawAccentColor = isRunner ? 0xc084fc : 0xf97316;
      const rawFillColor = isFlashing ? 0xffffff : rawBaseColor;
      const rawOutlineColor = isFlashing ? 0xffffff : 0xf8fafc;

      const baseColor = lerpColorRgb(rawBaseColor, 0x050811, fogFactor * 0.85);
      const accentColor = lerpColorRgb(rawAccentColor, 0x050811, fogFactor * 0.85);
      const fillColor = lerpColorRgb(rawFillColor, 0x050811, fogFactor * 0.85);
      const outlineColor = lerpColorRgb(rawOutlineColor, 0x050811, fogFactor * 0.85);

      const groundDiamond = [
        { x: screen.x, y: screen.y - ry },
        { x: screen.x + rx, y: screen.y },
        { x: screen.x, y: screen.y + ry },
        { x: screen.x - rx, y: screen.y }
      ];

      if (typeof this.graphics.fillPoints === 'function') {
        this.graphics.fillStyle(baseColor, 0.25 * Math.max(0.35, alpha));
        this.graphics.fillPoints(groundDiamond, true);
      }

      if (typeof this.graphics.strokePoints === 'function') {
        this.graphics.lineStyle(1.5, accentColor, 0.95 * Math.max(0.35, alpha));
        this.graphics.strokePoints(groundDiamond, true);
      }

      const markerHalfW = 5.5;
      const markerHalfH = 7;
      const markerY = screen.y - 7;
      const markerDiamond = [
        { x: screen.x, y: markerY - markerHalfH },
        { x: screen.x + markerHalfW, y: markerY },
        { x: screen.x, y: markerY + markerHalfH },
        { x: screen.x - markerHalfW, y: markerY }
      ];

      if (typeof this.graphics.fillPoints === 'function') {
        this.graphics.fillStyle(fillColor, Math.max(0.4, alpha));
        this.graphics.fillPoints(markerDiamond, true);
      } else if (typeof this.graphics.fillCircle === 'function') {
        this.graphics.fillStyle(fillColor, Math.max(0.4, alpha));
        this.graphics.fillCircle(screen.x, markerY, 5);
      }

      if (typeof this.graphics.strokePoints === 'function') {
        this.graphics.lineStyle(1.2, outlineColor, 0.9 * Math.max(0.4, alpha));
        this.graphics.strokePoints(markerDiamond, true);
      }

      // Darken both ground marker and sprite smoothly into the Fog of War overlay
      if (fogFactor > 0 && typeof this.graphics.fillPoints === 'function') {
        const fogDarkness = Math.max(0, Math.min(0.94, fogFactor * 0.94));
        this.graphics.fillStyle(0x050811, fogDarkness);
        this.graphics.fillPoints(
          [
            { x: screen.x, y: markerY - markerHalfH - 1 },
            { x: screen.x + markerHalfW + 1, y: markerY },
            { x: screen.x, y: markerY + markerHalfH + 1 },
            { x: screen.x - markerHalfW - 1, y: markerY }
          ],
          true
        );
        this.graphics.fillPoints(groundDiamond, true);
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
      const alpha = computeFogEntityAlpha(pos, fogContext, 2.5, this.arenaConfig);
      if (alpha <= 0.02) continue;

      const screen = worldToScreen(pos, this.arenaConfig);
      const lifeFade =
        typeof proj.remainingLifeSeconds === 'number' &&
        typeof proj.maxLifeSeconds === 'number' &&
        proj.maxLifeSeconds > 0
          ? computeLifetimeFadeAlpha(proj.remainingLifeSeconds, proj.maxLifeSeconds)
          : 1;
      const py = screen.y - 4;
      const prev = proj.prevWorldPos ?? proj.prevPosition ?? pos;
      const vx = proj.velocity?.x ?? (pos.x - prev.x);
      const vy = proj.velocity?.y ?? (pos.y - prev.y);
      const hasVel = Math.hypot(vx, vy) > 1e-4;
      const angleRad = hasVel ? Math.atan2(vy, vx) : undefined;
      drawProjectileWithGlow(
        this.graphics,
        screen.x,
        py,
        'enemy_skirmisher',
        alpha,
        lifeFade,
        undefined,
        1,
        angleRad,
        2.4
      );
    }
  }
}
