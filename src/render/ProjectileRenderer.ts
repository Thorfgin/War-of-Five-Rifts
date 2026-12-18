import { ArenaConfig, DEFAULT_ARENA_CONFIG } from '../config/arenaConfig.js';
import { DEFAULT_WEAPON_CONFIG, WeaponConfig } from '../config/weaponConfig.js';
import { ProjectileState } from '../gameplay/primaryWeapon.js';
import { worldToScreen } from '../math/isometry.js';
import { GraphicsLike } from './IsoArenaRenderer.js';
import { computeLifetimeFadeAlpha } from './ProjectileVisualAtlas.js';

export class ProjectileRenderer {
  private readonly graphics: GraphicsLike;
  private readonly arenaConfig: ArenaConfig;
  private readonly weaponConfig: WeaponConfig;

  constructor(
    graphics: GraphicsLike,
    arenaConfig: ArenaConfig = DEFAULT_ARENA_CONFIG,
    weaponConfig: WeaponConfig = DEFAULT_WEAPON_CONFIG
  ) {
    this.graphics = graphics;
    this.arenaConfig = arenaConfig;
    this.weaponConfig = weaponConfig;
  }

  public render(projectiles: readonly ProjectileState[]): void {
    this.graphics.clear();
    if (typeof this.graphics.setDepth === 'function') {
      this.graphics.setDepth(6);
    }

    for (let i = 0; i < projectiles.length; i++) {
      const p = projectiles[i];
      if (!p.active) {
        continue;
      }

      const maxLife =
        typeof p.maxLifetimeSeconds === 'number' && p.maxLifetimeSeconds > 0
          ? p.maxLifetimeSeconds
          : this.weaponConfig.projectileLifetimeSeconds;
      const fadeAlpha = computeLifetimeFadeAlpha(p.remainingLifeSeconds, maxLife);
      const scale = 0.65 + 0.35 * fadeAlpha;

      const pt = worldToScreen(p.worldPos, this.arenaConfig);
      const bolt = [
        { x: pt.x, y: pt.y - 6 * scale },
        { x: pt.x + 5 * scale, y: pt.y - 3 * scale },
        { x: pt.x, y: pt.y },
        { x: pt.x - 5 * scale, y: pt.y - 3 * scale }
      ];

      this.graphics.fillStyle(this.weaponConfig.projectileColor, 0.95 * fadeAlpha);
      this.graphics.fillPoints(bolt, true);
      this.graphics.lineStyle(1, this.weaponConfig.projectileCoreColor, fadeAlpha);
      this.graphics.strokePoints(bolt, true);
    }
  }
}
