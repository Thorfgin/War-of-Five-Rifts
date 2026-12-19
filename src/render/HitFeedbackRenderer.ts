import { ArenaConfig } from '../config/arenaConfig.js';
import {
  DamagePopupState,
  formatHitFeedbackText,
  GroundSplashState,
  HitFeedbackKind
} from '../gameplay/hitFeedbackSystem.js';
import { worldToScreen } from '../math/isometry.js';

export interface HitFeedbackGraphicsLike {
  clear(): void;
  lineStyle(width: number, color: number, alpha?: number): void;
  strokeCircle(x: number, y: number, radius: number): void;
}

export interface HitFeedbackTextLike {
  setText(text: string): void;
  setPosition(x: number, y: number): void;
  setVisible(visible: boolean): void;
  setColor?(color: string): void;
  setAlpha?(alpha: number): void;
  setDepth?(depth: number): void;
}

export interface HitFeedbackSceneLike {
  add: {
    graphics(): HitFeedbackGraphicsLike;
    text?(
      x: number,
      y: number,
      text: string,
      style?: Record<string, unknown>
    ): HitFeedbackTextLike;
  };
}

export function resolveHitFeedbackColorHex(kind: HitFeedbackKind): string {
  if (kind === 'heal') return '#22c55e';
  if (kind === 'shield_reload' || kind === 'projectile_absorbed') return '#38bdf8';
  return '#ef4444';
}

export function resolveHitFeedbackColorRgb(kind: HitFeedbackKind): number {
  if (kind === 'heal') return 0x22c55e;
  if (kind === 'shield_reload' || kind === 'projectile_absorbed') return 0x38bdf8;
  return 0xef4444;
}

export class HitFeedbackRenderer {
  private readonly graphics: HitFeedbackGraphicsLike;
  private readonly popupTexts: HitFeedbackTextLike[] = [];

  public constructor(
    private readonly scene: HitFeedbackSceneLike,
    private readonly arenaConfig: ArenaConfig,
    maxPopups = 32
  ) {
    this.graphics = scene.add.graphics();
    if (typeof scene.add.text === 'function') {
      const count = Math.max(1, Math.min(64, maxPopups));
      for (let i = 0; i < count; i += 1) {
        const t = scene.add.text(0, 0, '', {
          fontSize: '12px',
          color: '#ef4444',
          stroke: '#0f172a',
          strokeThickness: 3
        });
        t.setVisible(false);
        t.setDepth?.(45);
        this.popupTexts.push(t);
      }
    }
  }

  public render(
    splashes: ReadonlyArray<GroundSplashState>,
    popups: ReadonlyArray<DamagePopupState>
  ): void {
    this.graphics.clear();

    for (let i = 0; i < splashes.length; i += 1) {
      const s = splashes[i];
      if (!s || !s.active || s.maxLifeSeconds <= 0) continue;
      const ratio = Math.max(0, Math.min(1, s.remainingLifeSeconds / s.maxLifeSeconds));
      const screen = worldToScreen(s.worldPos, this.arenaConfig);
      const color = typeof s.colorRgb === 'number' ? s.colorRgb : resolveHitFeedbackColorRgb(s.kind);
      const sx = Math.round(screen.x);
      const sy = Math.round(screen.y);
      const radiusPx = Math.max(4, (1.45 - ratio * 0.85) * s.radius * 24);
      const lineWidth = s.isKill ? 3.5 : 2;
      this.graphics.lineStyle(lineWidth, color, Math.min(1, ratio * 0.95));
      this.graphics.strokeCircle(sx, sy, radiusPx);
      if (s.isKill) {
        const innerRadiusPx = Math.max(3, radiusPx * 0.55);
        this.graphics.lineStyle(2, color, ratio * 0.65);
        this.graphics.strokeCircle(sx, sy, innerRadiusPx);
      }
    }

    let textIdx = 0;
    for (let i = 0; i < popups.length; i += 1) {
      const p = popups[i];
      if (!p || !p.active || p.maxLifeSeconds <= 0) continue;
      const label = this.popupTexts[textIdx];
      if (!label) break;
      textIdx += 1;
      const ratio = Math.max(0, Math.min(1, p.remainingLifeSeconds / p.maxLifeSeconds));
      const screen = worldToScreen(p.worldPos, this.arenaConfig);
      label.setText(formatHitFeedbackText(p.amount, p.kind));
      label.setColor?.(resolveHitFeedbackColorHex(p.kind));
      label.setPosition(Math.round(screen.x), Math.round(screen.y - 12));
      label.setAlpha?.(ratio);
      label.setVisible(true);
    }

    for (let i = textIdx; i < this.popupTexts.length; i += 1) {
      this.popupTexts[i].setVisible(false);
    }
  }

  public destroy(): void {
    this.graphics.clear();
    for (let i = 0; i < this.popupTexts.length; i += 1) {
      this.popupTexts[i].setVisible(false);
    }
  }
}
