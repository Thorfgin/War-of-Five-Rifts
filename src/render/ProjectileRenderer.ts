import { ArenaConfig, DEFAULT_ARENA_CONFIG } from '../config/arenaConfig.js';
import { DEFAULT_WEAPON_CONFIG, WeaponConfig } from '../config/weaponConfig.js';
import { ProjectileState } from '../gameplay/primaryWeapon.js';
import { worldToScreen } from '../math/isometry.js';
import { GraphicsLike } from './IsoArenaRenderer.js';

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

      const pt = worldToScreen(p.worldPos, this.arenaConfig);
      const bolt = [
        { x: pt.x, y: pt.y - 6 },
        { x: pt.x + 5, y: pt.y - 3 },
        { x: pt.x, y: pt.y },
        { x: pt.x - 5, y: pt.y - 3 }
      ];

      this.graphics.fillStyle(this.weaponConfig.projectileColor, 0.95);
      this.graphics.fillPoints(bolt, true);
      this.graphics.lineStyle(1, this.weaponConfig.projectileCoreColor, 1);
      this.graphics.strokePoints(bolt, true);
    }
  }
}
