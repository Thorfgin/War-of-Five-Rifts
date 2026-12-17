import { ArenaConfig, DEFAULT_ARENA_CONFIG } from '../config/arenaConfig.js';
import { DEFAULT_ENEMY_CONFIG, EnemyConfig } from '../config/enemyConfig.js';
import { EnemyProjectileState, EnemyState } from '../gameplay/enemySystem.js';
import { worldToScreen } from '../math/isometry.js';
import { GraphicsLike } from './IsoArenaRenderer.js';

export class EnemyRenderer {
  private readonly graphics: GraphicsLike;
  private readonly arenaConfig: ArenaConfig;
  private readonly enemyConfig: EnemyConfig;

  constructor(
    graphics: GraphicsLike,
    arenaConfig: ArenaConfig = DEFAULT_ARENA_CONFIG,
    enemyConfig: EnemyConfig = DEFAULT_ENEMY_CONFIG
  ) {
    this.graphics = graphics;
    this.arenaConfig = arenaConfig;
    this.enemyConfig = enemyConfig;
  }

  public render(
    enemies: readonly EnemyState[],
    enemyProjectiles: readonly EnemyProjectileState[]
  ): void {
    this.graphics.clear();
    if (typeof this.graphics.setDepth === 'function') {
      this.graphics.setDepth(5);
    }

    const halfW = this.arenaConfig.tileWidth * 0.5;
    const halfH = this.arenaConfig.tileHeight * 0.5;

    for (let i = 0; i < enemies.length; i++) {
      const enemy = enemies[i];
      if (!enemy.active) {
        continue;
      }

      const footScreen = worldToScreen(enemy.worldPos, this.arenaConfig);
      const rx = Math.max(4, Math.round(enemy.groundHitbox.radiusX * halfW * 1.4));
      const ry = Math.max(2, Math.round(enemy.groundHitbox.radiusY * halfH * 1.4));

      const ellipsePoints: Array<{ x: number; y: number }> = [];
      const segments = 10;
      for (let s = 0; s < segments; s++) {
        const angle = (s / segments) * Math.PI * 2;
        ellipsePoints.push({
          x: Math.round(footScreen.x + Math.cos(angle) * rx),
          y: Math.round(footScreen.y + Math.sin(angle) * ry)
        });
      }

      const color =
        enemy.archetype === 'skirmisher'
          ? this.enemyConfig.skirmisherColor
          : this.enemyConfig.runnerColor;

      this.graphics.fillStyle(color, 0.25);
      this.graphics.fillPoints(ellipsePoints, true);
      this.graphics.lineStyle(1, color, 0.85);
      this.graphics.strokePoints(ellipsePoints, true);

      const body = [
        { x: footScreen.x, y: footScreen.y - 13 },
        { x: footScreen.x + 5, y: footScreen.y - 7 },
        { x: footScreen.x, y: footScreen.y - 2 },
        { x: footScreen.x - 5, y: footScreen.y - 7 }
      ];
      this.graphics.fillStyle(color, 0.95);
      this.graphics.fillPoints(body, true);
      this.graphics.lineStyle(1, 0xf8fafc, 0.9);
      this.graphics.strokePoints(body, true);
    }

    for (let i = 0; i < enemyProjectiles.length; i++) {
      const shot = enemyProjectiles[i];
      if (!shot.active) {
        continue;
      }
      const pt = worldToScreen(shot.worldPos, this.arenaConfig);
      const diamond = [
        { x: pt.x, y: pt.y - 7 },
        { x: pt.x + 4, y: pt.y - 3 },
        { x: pt.x, y: pt.y + 1 },
        { x: pt.x - 4, y: pt.y - 3 }
      ];
      this.graphics.fillStyle(this.enemyConfig.enemyProjectileColor, 0.95);
      this.graphics.fillPoints(diamond, true);
      this.graphics.lineStyle(1, 0xfde047, 1);
      this.graphics.strokePoints(diamond, true);
    }
  }
}
