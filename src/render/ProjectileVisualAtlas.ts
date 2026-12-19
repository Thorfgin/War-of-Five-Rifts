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
  fillCircle?(x: number, y: number, radius: number): void;
  strokeCircle?(x: number, y: number, radius: number): void;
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
  config: ProjectileVisualConfig = DEFAULT_PROJECTILE_VISUAL_CONFIG,
  radiusScale = 1,
  angleRad?: number,
  elongateFactor = 1
): void {
  const combinedAlpha = Math.max(0, Math.min(1, fogAlpha * lifeAlpha));
  if (combinedAlpha <= 0.02) {
    return;
  }

  const descriptor = getProjectileFrameDescriptor(kind, config);
  const p = descriptor.palette;
  const safeScale = Number.isFinite(radiusScale) && radiusScale > 0 ? radiusScale : 1;
  const glowR = p.glowRadiusPx * safeScale;
  const r = p.coreRadiusPx * safeScale;
  const snapX = config.pixelArt ? Math.round(screenX) : screenX;
  const snapY = config.pixelArt ? Math.round(screenY) : screenY;

  // Outer pixel-art glow halo
  graphics.fillStyle(p.glowColor, p.glowAlpha * combinedAlpha);
  if (typeof graphics.fillCircle === 'function') {
    graphics.fillCircle(snapX, snapY, glowR);
  } else if (typeof graphics.fillPoints === 'function') {
    graphics.fillPoints(
      [
        { x: snapX, y: snapY - glowR },
        { x: snapX + glowR, y: snapY },
        { x: snapX, y: snapY + glowR },
        { x: snapX - glowR, y: snapY }
      ],
      true
    );
  }

  const stretch =
    typeof elongateFactor === 'number' && Number.isFinite(elongateFactor) && elongateFactor > 1
      ? elongateFactor
      : 1;
  const hasAngle = typeof angleRad === 'number' && Number.isFinite(angleRad);
  const cosA = hasAngle ? Math.cos(angleRad) : 1;
  const sinA = hasAngle ? Math.sin(angleRad) : 0;
  const halfLen = r * 1.2 * stretch;
  const halfWid = r * 0.75;

  const rotatePt = (lx: number, ly: number) => ({
    x: snapX + lx * cosA - ly * sinA,
    y: snapY + lx * sinA + ly * cosA
  });

  const diamond = hasAngle && stretch > 1
    ? [
        rotatePt(halfLen, 0),
        rotatePt(0, halfWid),
        rotatePt(-halfLen, 0),
        rotatePt(0, -halfWid)
      ]
    : [
        { x: snapX, y: snapY - r * 1.2 },
        { x: snapX + r * 1.2, y: snapY },
        { x: snapX, y: snapY + r * 1.2 },
        { x: snapX - r * 1.2, y: snapY }
      ];

  // High-contrast diamond/core sprite marker
  graphics.fillStyle(p.coreColor, p.coreAlpha * combinedAlpha);
  if (typeof graphics.fillPoints === 'function') {
    graphics.fillPoints(diamond, true);
  } else if (typeof graphics.fillCircle === 'function') {
    graphics.fillCircle(snapX, snapY, r);
  }

  // Faction-distinct outline for immediate own-vs-enemy readability
  graphics.lineStyle(1.25, p.outlineColor, p.outlineAlpha * combinedAlpha);
  if (typeof graphics.strokePoints === 'function') {
    graphics.strokePoints(diamond, true);
  } else if (typeof graphics.strokeCircle === 'function') {
    graphics.strokeCircle(snapX, snapY, r);
  }
}
