import {
  DEFAULT_PROJECTILE_VISUAL_CONFIG,
  ProjectileFactionKind,
  ProjectileVisualConfig,
  ProjectileVisualPalette,
  resolveProjectilePalette
} from '../config/projectileVisualConfig.js';

export interface ProjectileFrameDescriptor {
  readonly frameName: string;
  readonly widthPx: number;
  readonly heightPx: number;
  readonly anchorX: number;
  readonly anchorY: number;
  readonly palette: ProjectileVisualPalette;
}

export interface ProjectileGraphicsTarget {
  clear?(): void;
  fillStyle(color: number, alpha?: number): void;
  lineStyle(width: number, color: number, alpha?: number): void;
  fillCircle(x: number, y: number, radius: number): void;
  strokeCircle(x: number, y: number, radius: number): void;
  fillPoints?(points: Array<{ x: number; y: number }>, close?: boolean): void;
  strokePoints?(points: Array<{ x: number; y: number }>, close?: boolean): void;
}

export function getProjectileFrameDescriptor(
  kind: ProjectileFactionKind,
  config: ProjectileVisualConfig = DEFAULT_PROJECTILE_VISUAL_CONFIG
): ProjectileFrameDescriptor {
  const palette = resolveProjectilePalette(kind, config);
  const sizePx = Math.max(12, Math.ceil(palette.glowRadiusPx * 2));
  return {
    frameName: `proj_${kind}_16x16`,
    widthPx: sizePx,
    heightPx: sizePx,
    anchorX: 0.5,
    anchorY: 0.5,
    palette
  };
}

export function computeLifetimeFadeAlpha(
  remainingLifeSeconds?: number,
  maxLifetimeSeconds?: number
): number {
  if (
    typeof remainingLifeSeconds !== 'number' ||
    typeof maxLifetimeSeconds !== 'number' ||
    maxLifetimeSeconds <= 0
  ) {
    return 1;
  }
  const ratio = Math.max(0, Math.min(1, remainingLifeSeconds / maxLifetimeSeconds));
  const fadeWindow = 0.25;
  if (ratio >= fadeWindow) {
    return 1;
  }
  return Math.max(0.15, ratio / fadeWindow);
}

export function drawProjectileWithGlow(
  graphics: ProjectileGraphicsTarget,
  screenX: number,
  screenY: number,
  kind: ProjectileFactionKind,
  fogAlpha = 1,
  lifeAlpha = 1,
  config: ProjectileVisualConfig = DEFAULT_PROJECTILE_VISUAL_CONFIG
): void {
  const combinedAlpha = Math.max(0, Math.min(1, fogAlpha * lifeAlpha));
  if (combinedAlpha <= 0.02) {
    return;
  }

  const descriptor = getProjectileFrameDescriptor(kind, config);
  const p = descriptor.palette;
  const snapX = config.pixelArt ? Math.round(screenX) : screenX;
  const snapY = config.pixelArt ? Math.round(screenY) : screenY;

  // Outer pixel-art glow halo
  graphics.fillStyle(p.glowColor, p.glowAlpha * combinedAlpha);
  graphics.fillCircle(snapX, snapY, p.glowRadiusPx);

  // High-contrast diamond/core sprite marker
  const r = p.coreRadiusPx;
  if (typeof graphics.fillPoints === 'function') {
    graphics.fillStyle(p.coreColor, p.coreAlpha * combinedAlpha);
    graphics.fillPoints(
      [
        { x: snapX, y: snapY - r * 1.2 },
        { x: snapX + r * 1.2, y: snapY },
        { x: snapX, y: snapY + r * 1.2 },
        { x: snapX - r * 1.2, y: snapY }
      ],
      true
    );
  } else {
    graphics.fillStyle(p.coreColor, p.coreAlpha * combinedAlpha);
    graphics.fillCircle(snapX, snapY, r);
  }

  // Faction-distinct outline for immediate own-vs-enemy readability
  if (typeof graphics.strokePoints === 'function') {
    graphics.lineStyle(1.25, p.outlineColor, p.outlineAlpha * combinedAlpha);
    graphics.strokePoints(
      [
        { x: snapX, y: snapY - r * 1.2 },
        { x: snapX + r * 1.2, y: snapY },
        { x: snapX, y: snapY + r * 1.2 },
        { x: snapX - r * 1.2, y: snapY }
      ],
      true
    );
  } else {
    graphics.lineStyle(1.25, p.outlineColor, p.outlineAlpha * combinedAlpha);
    graphics.strokeCircle(snapX, snapY, r);
  }
}
