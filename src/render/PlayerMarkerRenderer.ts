import { ArenaConfig, DEFAULT_ARENA_CONFIG } from '../config/arenaConfig.js';
import { DEFAULT_MOVEMENT_CONFIG, MovementConfig } from '../config/movementConfig.js';
import { MovementState } from '../gameplay/isometricMovement.js';
import { worldToScreen } from '../math/isometry.js';
import { GraphicsLike } from './IsoArenaRenderer.js';

export class PlayerMarkerRenderer {
  private readonly graphics: GraphicsLike;
  private readonly arenaConfig: ArenaConfig;
  private readonly movementConfig: MovementConfig;

  constructor(
    graphics: GraphicsLike,
    arenaConfig: ArenaConfig = DEFAULT_ARENA_CONFIG,
    movementConfig: MovementConfig = DEFAULT_MOVEMENT_CONFIG
  ) {
    this.graphics = graphics;
    this.arenaConfig = arenaConfig;
    this.movementConfig = movementConfig;
  }

  public render(state: MovementState): void {
    this.graphics.clear();
    if (typeof this.graphics.setDepth === 'function') {
      this.graphics.setDepth(5);
    }

    const footScreen = worldToScreen(state.position, this.arenaConfig);
    const halfW = this.arenaConfig.tileWidth * 0.5;
    const halfH = this.arenaConfig.tileHeight * 0.5;

    const rx = Math.max(4, Math.round(state.groundHitbox.radiusX * halfW * 1.4));
    const ry = Math.max(2, Math.round(state.groundHitbox.radiusY * halfH * 1.4));

    const ellipsePoints: Array<{ x: number; y: number }> = [];
    const segments = 12;
    for (let i = 0; i < segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      ellipsePoints.push({
        x: Math.round(footScreen.x + Math.cos(angle) * rx),
        y: Math.round(footScreen.y + Math.sin(angle) * ry)
      });
    }

    this.graphics.fillStyle(this.movementConfig.hitboxColor, 0.35);
    this.graphics.fillPoints(ellipsePoints, true);
    this.graphics.lineStyle(1, this.movementConfig.hitboxColor, 0.9);
    this.graphics.strokePoints(ellipsePoints, true);

    const bodyTop = footScreen.y - 14;
    const bodyBottom = footScreen.y - 2;
    const bodyHalfW = 5;
    const diamond = [
      { x: footScreen.x, y: bodyTop },
      { x: footScreen.x + bodyHalfW, y: Math.round((bodyTop + bodyBottom) * 0.5) },
      { x: footScreen.x, y: bodyBottom },
      { x: footScreen.x - bodyHalfW, y: Math.round((bodyTop + bodyBottom) * 0.5) }
    ];

    this.graphics.fillStyle(this.movementConfig.playerColor, 0.95);
    this.graphics.fillPoints(diamond, true);
    this.graphics.lineStyle(1, 0xe2e8f0, 1);
    this.graphics.strokePoints(diamond, true);
  }
}
