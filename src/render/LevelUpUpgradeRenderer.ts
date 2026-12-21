import { LEVEL_UP_OPTIONS, UpgradeOptionId } from '../gameplay/levelUpUpgrade.js';

export interface UpgradeGraphicsLike {
  clear(): void;
  fillStyle(color: number, alpha?: number): void;
  fillRect(x: number, y: number, w: number, h: number): void;
  lineStyle(width: number, color: number, alpha?: number): void;
  strokeRect(x: number, y: number, w: number, h: number): void;
  setScrollFactor?(x: number, y?: number): void;
  setDepth?(depth: number): void;
}

export interface UpgradeTextLike {
  setText(value: string): void;
  setPosition?(x: number, y: number): void;
  setOrigin?(x: number, y?: number): void;
  setVisible?(visible: boolean): void;
  setScrollFactor?(x: number, y?: number): void;
  setDepth?(depth: number): void;
}

export interface UpgradeSceneLike {
  scale?: { width: number; height: number };
  cameras?: { main?: { width?: number; height?: number } };
  add: {
    graphics(): UpgradeGraphicsLike;
    text(
      x: number,
      y: number,
      text: string,
      style?: Record<string, unknown>
    ): UpgradeTextLike;
  };
}

interface CardRect {
  readonly id: UpgradeOptionId;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export class LevelUpUpgradeRenderer {
  private readonly graphics: UpgradeGraphicsLike;
  private readonly headerText: UpgradeTextLike;
  private readonly cardTexts: UpgradeTextLike[];
  private cardRects: CardRect[] = [];
  private readonly historyText: UpgradeTextLike;
  private hoveredId: UpgradeOptionId | null = null;

  public constructor(private readonly scene: UpgradeSceneLike) {
    this.graphics = scene.add.graphics();
    this.graphics.setScrollFactor?.(0, 0);
    this.graphics.setDepth?.(120);

    this.headerText = scene.add.text(0, 0, '', {
      fontFamily: 'monospace',
      fontSize: '18px',
      color: '#f8fafc'
    });
    this.headerText.setOrigin?.(0.5, 0.5);
    this.headerText.setScrollFactor?.(0, 0);
    this.headerText.setDepth?.(121);
    this.headerText.setVisible?.(false);

    this.historyText = scene.add.text(0, 0, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#94a3b8',
      align: 'center'
    });
    this.historyText.setOrigin?.(0.5, 0.5);
    this.historyText.setScrollFactor?.(0, 0);
    this.historyText.setDepth?.(121);
    this.historyText.setVisible?.(false);

    this.cardTexts = LEVEL_UP_OPTIONS.map(() => {
      const t = scene.add.text(0, 0, '', {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#e2e8f0',
        align: 'center'
      });
      t.setOrigin?.(0.5, 0.5);
      t.setScrollFactor?.(0, 0);
      t.setDepth?.(121);
      t.setVisible?.(false);
      return t;
    });
  }

  private getViewportSize(): { width: number; height: number } {
    const camW = this.scene.cameras?.main?.width;
    const camH = this.scene.cameras?.main?.height;
    const scaleW = this.scene.scale?.width;
    const scaleH = this.scene.scale?.height;
    const width = Math.max(320, camW && camW > 0 ? camW : scaleW ?? 1280);
    const height = Math.max(240, camH && camH > 0 ? camH : scaleH ?? 720);
    return { width, height };
  }

  public render(
    visible: boolean,
    level: number,
    stats?: {
      readonly currentDamage: number;
      readonly damageBonusPct: number;
      readonly currentMoveSpeed: number;
      readonly moveSpeedBonusPct: number;
      readonly historySummary: string;
    }
  ): void {
    const g = this.graphics;
    g.clear();
    this.cardRects = [];

    if (!visible) {
      this.hoveredId = null;
      this.headerText.setVisible?.(false);
      this.historyText.setVisible?.(false);
      for (const t of this.cardTexts) t.setVisible?.(false);
      return;
    }

    const { width, height } = this.getViewportSize();

    g.fillStyle(0x020617, 0.82);
    g.fillRect(0, 0, width, height);

    const panelW = Math.min(720, Math.max(300, width - 48));
    const panelH = 236;
    const panelX = Math.round((width - panelW) * 0.5);
    const panelY = Math.round((height - panelH) * 0.5);

    g.fillStyle(0x0f172a, 0.97);
    g.fillRect(panelX, panelY, panelW, panelH);
    g.lineStyle(2, 0x38bdf8, 0.95);
    g.strokeRect(panelX, panelY, panelW, panelH);

    this.headerText.setPosition?.(width * 0.5, panelY + 34);
    this.headerText.setText(`LEVEL ${level} — CHOOSE AN UPGRADE (1 / 2 / 3 OR CLICK)`);
    this.headerText.setVisible?.(true);

    const gap = 16;
    const cardW = Math.floor((panelW - gap * 4) / 3);
    const cardH = 136;
    const cardY = panelY + 74;

    for (let i = 0; i < LEVEL_UP_OPTIONS.length; i += 1) {
      const opt = LEVEL_UP_OPTIONS[i];
      const cardX = panelX + gap + i * (cardW + gap);
      this.cardRects.push({ id: opt.id, x: cardX, y: cardY, w: cardW, h: cardH });

      const isHovered = this.hoveredId === opt.id;
      g.fillStyle(isHovered ? 0x334155 : 0x1e293b, 0.98);
      g.fillRect(cardX, cardY, cardW, cardH);
      g.lineStyle(isHovered ? 2.5 : 1.5, isHovered ? 0x38bdf8 : 0x7dd3fc, 0.95);
      g.strokeRect(cardX, cardY, cardW, cardH);

      const textObj = this.cardTexts[i];
      textObj.setPosition?.(cardX + cardW * 0.5, cardY + cardH * 0.5);
      textObj.setText(`[${i + 1}] ${opt.title}\n\n${opt.subtitle}`);
      textObj.setVisible?.(true);
    }
    this.historyText.setPosition?.(width * 0.5, panelY + panelH - 14);
    this.historyText.setText(stats ? `History: ${stats.historySummary}` : '');
    this.historyText.setVisible?.(Boolean(stats));
  }

  public setHover(screenX: number, screenY: number, visible: boolean, level: number): boolean {
    const nextHover = visible ? this.hitTest(screenX, screenY) : null;
    if (nextHover !== this.hoveredId) {
      this.hoveredId = nextHover;
      this.render(visible, level);
      return true;
    }
    return false;
  }

  public hitTest(screenX: number, screenY: number): UpgradeOptionId | null {
    for (let i = 0; i < this.cardRects.length; i += 1) {
      const r = this.cardRects[i];
      if (screenX >= r.x && screenX <= r.x + r.w && screenY >= r.y && screenY <= r.y + r.h) {
        return r.id;
      }
    }
    return null;
  }

  public destroy(): void {
    this.cardRects = [];
    this.hoveredId = null;
    this.graphics.clear();
  }
}
