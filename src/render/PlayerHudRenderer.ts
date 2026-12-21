import { HudViewModel } from '../ui/hudModel.js';

export interface HudGraphicsLike {
  clear(): void;
  fillStyle(color: number, alpha?: number): void;
  fillRect(x: number, y: number, w: number, h: number): void;
  lineStyle(width: number, color: number, alpha?: number): void;
  strokeRect(x: number, y: number, w: number, h: number): void;
  setScrollFactor?(x: number, y?: number): void;
  setDepth?(depth: number): void;
}

export interface HudTextLike {
  setText(value: string): void;
  setPosition?(x: number, y: number): void;
  setOrigin?(x: number, y?: number): void;
  setVisible?(visible: boolean): void;
  setScrollFactor?(x: number, y?: number): void;
  setDepth?(depth: number): void;
}

export interface HudSceneLike {
  scale?: { width: number; height: number };
  add: {
    graphics(): HudGraphicsLike;
    text(
      x: number,
      y: number,
      text: string,
      style?: Record<string, unknown>
    ): HudTextLike;
  };
}

export class PlayerHudRenderer {
  private readonly panelGraphics: HudGraphicsLike;
  private readonly vitalsText: HudTextLike;
  private readonly progressionText: HudTextLike;
  private readonly telemetryText: HudTextLike;
  private readonly bannerText: HudTextLike;
  private readonly waveCountdownText: HudTextLike;
  private readonly dmgBadgeText: HudTextLike;
  private readonly spdBadgeText: HudTextLike;
  private readonly toastText: HudTextLike;

  public constructor(private readonly scene: HudSceneLike) {
    this.panelGraphics = scene.add.graphics();
    this.panelGraphics.setScrollFactor?.(0, 0);
    this.panelGraphics.setDepth?.(58);

    this.vitalsText = scene.add.text(0, 0, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#e2e8f0'
    });
    this.vitalsText.setScrollFactor?.(0, 0);
    this.vitalsText.setDepth?.(59);

    this.progressionText = scene.add.text(0, 0, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#7dd3fc'
    });
    this.progressionText.setScrollFactor?.(0, 0);
    this.progressionText.setDepth?.(59);

    this.telemetryText = scene.add.text(0, 0, '', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#cbd5e1'
    });
    this.telemetryText.setScrollFactor?.(0, 0);
    this.telemetryText.setDepth?.(59);

    this.bannerText = scene.add.text(0, 0, '', {
      fontFamily: 'monospace',
      fontSize: '15px',
      color: '#fecaca'
    });
    this.bannerText.setOrigin?.(0.5, 0.5);
    this.bannerText.setScrollFactor?.(0, 0);
    this.bannerText.setDepth?.(64);
    this.bannerText.setVisible?.(false);

    this.waveCountdownText = scene.add.text(0, 0, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#fde68a'
    });
    this.waveCountdownText.setScrollFactor?.(0, 0);
    this.waveCountdownText.setDepth?.(60);

    this.dmgBadgeText = scene.add.text(0, 0, '', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#fb923c'
    });
    this.dmgBadgeText.setScrollFactor?.(0, 0);
    this.dmgBadgeText.setDepth?.(60);

    this.spdBadgeText = scene.add.text(0, 0, '', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#38bdf8'
    });
    this.spdBadgeText.setScrollFactor?.(0, 0);
    this.spdBadgeText.setDepth?.(60);

    this.toastText = scene.add.text(0, 0, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#f8fafc'
    });
    this.toastText.setOrigin?.(0.5, 0.5);
    this.toastText.setScrollFactor?.(0, 0);
    this.toastText.setDepth?.(62);
    this.toastText.setVisible?.(false);
  }

  public render(model: HudViewModel): void {
    const width = Math.max(640, this.scene.scale?.width ?? 1280);
    const height = Math.max(480, this.scene.scale?.height ?? 720);

    // Compact bottom-center dock occupying roughly 1/3 of screen width
    const dockW = Math.max(420, Math.min(640, Math.round(width / 3)));
    const dockH = 74;
    const dockX = Math.round((width - dockW) * 0.5);
    const dockY = height - dockH - 14;

    const g = this.panelGraphics;
    g.clear();

    // Outer dock shell (GFX)
    g.fillStyle(0x0f172a, 0.92);
    g.fillRect(dockX, dockY, dockW, dockH);
    g.lineStyle(1.5, 0x38bdf8, 0.85);
    g.strokeRect(dockX, dockY, dockW, dockH);

    // Left accent strip (Human tactical blue)
    g.fillStyle(0x38bdf8, 1);
    g.fillRect(dockX, dockY, 4, dockH);

    // Internal cluster dividers
    const col1W = Math.round(dockW * 0.34);
    const col2W = Math.round(dockW * 0.34);
    const col1X = dockX + 10;
    const col2X = dockX + col1W + 8;
    const col3X = dockX + col1W + col2W + 12;

    g.lineStyle(1, 0x334155, 0.85);
    g.strokeRect(dockX + col1W + 2, dockY + 8, 1, dockH - 16);
    g.strokeRect(dockX + col1W + col2W + 4, dockY + 8, 1, dockH - 16);

    // Vitals HP bar
    const hpBarW = Math.max(90, col1W - 18);
    g.fillStyle(0x1e293b, 1);
    g.fillRect(col1X, dockY + 32, hpBarW, 10);
    g.fillStyle(model.hpRatio > 0.35 ? 0x22c55e : 0xef4444, 0.95);
    g.fillRect(col1X, dockY + 32, Math.round(hpBarW * model.hpRatio), 10);

    // Progression XP bar
    const xpBarW = Math.max(90, col2W - 18);
    g.fillStyle(0x1e293b, 1);
    g.fillRect(col2X, dockY + 32, xpBarW, 9);
    g.fillStyle(0x38bdf8, 0.95);
    g.fillRect(col2X, dockY + 32, Math.round(xpBarW * model.xpRatio), 9);

    // Telemetry state pip
    g.fillStyle(model.gameOver ? 0xef4444 : 0x22c55e, 1);
    g.fillRect(dockX + dockW - 14, dockY + 12, 7, 7);

    this.vitalsText.setPosition?.(col1X, dockY + 10);
    this.vitalsText.setText(`${model.factionLabel} · ${model.hpLabel}`);

    this.progressionText.setPosition?.(col2X, dockY + 10);
    this.progressionText.setText(`${model.levelLabel} · ${model.shardsLabel}`);
    const pillY = dockY + 50;
    g.fillStyle(0x271b12, 0.95);
    g.fillRect(col2X, pillY - 2, 74, 16);
    g.lineStyle(1, 0xfb923c, 0.85);
    g.strokeRect(col2X, pillY - 2, 74, 16);
    this.dmgBadgeText.setPosition?.(col2X + 6, pillY);
    this.dmgBadgeText.setText(model.dmgBadge);

    g.fillStyle(0x0c2438, 0.95);
    g.fillRect(col2X + 82, pillY - 2, 74, 16);
    g.lineStyle(1, 0x38bdf8, 0.85);
    g.strokeRect(col2X + 82, pillY - 2, 74, 16);
    this.spdBadgeText.setPosition?.(col2X + 88, pillY);
    this.spdBadgeText.setText(model.spdBadge);

    if (model.latestUpgradeToast) {
      const toastW = Math.min(340, Math.max(180, model.latestUpgradeToast.length * 7 + 24));
      const toastX = Math.round(dockX + (dockW - toastW) * 0.5);
      const toastY = dockY - 28;
      g.fillStyle(0x0f172a, 0.94);
      g.fillRect(toastX, toastY, toastW, 20);
      g.lineStyle(1, 0x38bdf8, 0.9);
      g.strokeRect(toastX, toastY, toastW, 20);
      this.toastText.setPosition?.(toastX + toastW * 0.5, toastY + 10);
      this.toastText.setText(model.latestUpgradeToast);
      this.toastText.setVisible?.(true);
    } else {
      this.toastText.setVisible?.(false);
    }

    this.telemetryText.setPosition?.(col3X, dockY + 12);
    this.telemetryText.setText(
      `${model.killsLabel}
${model.waveLabel} · ${model.timerLabel}
${model.enemiesLabel}`
    );

    // Wave countdown right under the top-right minimap
    const mmSize = 128;
    const mmMargin = 12;
    const wcW = mmSize;
    const wcH = 26;
    const wcX = width - mmMargin - wcW;
    const wcY = mmMargin + mmSize + 6;
    g.fillStyle(0x0f172a, 0.9);
    g.fillRect(wcX, wcY, wcW, wcH);
    g.lineStyle(1, 0xf59e0b, 0.85);
    g.strokeRect(wcX, wcY, wcW, wcH);
    this.waveCountdownText.setPosition?.(wcX + 10, wcY + 6);
    this.waveCountdownText.setText(model.waveCountdownLabel);

    // Centered game-over overlay
    if (model.gameOver) {
      const bw = Math.min(440, dockW);
      const bh = 54;
      const bx = Math.round((width - bw) * 0.5);
      const by = Math.round((height - bh) * 0.5);
      g.fillStyle(0x450a0a, 0.95);
      g.fillRect(bx, by, bw, bh);
      g.lineStyle(2, 0xf87171, 0.95);
      g.strokeRect(bx, by, bw, bh);

      this.bannerText.setPosition?.(width * 0.5, height * 0.5);
      this.bannerText.setText(model.statusBanner);
      this.bannerText.setVisible?.(true);
    } else {
      this.bannerText.setVisible?.(false);
    }
  }

  public destroy(): void {
    this.panelGraphics.clear();
  }
}
