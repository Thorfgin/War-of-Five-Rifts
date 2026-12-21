import { WorldPoint } from '../types/core.js';

export interface TelegraphEnemyLike {
  readonly active: boolean;
  readonly archetype: string;
  readonly worldPos: WorldPoint;
  readonly attackCooldownRemainingSeconds: number;
}

export interface AttackTelegraph {
  readonly origin: WorldPoint;
  readonly target: WorldPoint;
  readonly progress: number;
  readonly isRadial: boolean;
}

export function computeAttackTelegraphs(
  enemies: ReadonlyArray<TelegraphEnemyLike>,
  playerWorld: WorldPoint,
  maxCooldownSeconds = 1.6,
  telegraphWindowSeconds = 0.55,
  maxTelegraphs = 24
): AttackTelegraph[] {
  const safeMaxCd = Math.max(0.1, maxCooldownSeconds);
  const safeWindow = Math.max(0.05, telegraphWindowSeconds);
  const out: AttackTelegraph[] = [];

  for (let i = 0; i < enemies.length; i += 1) {
    if (out.length >= maxTelegraphs) break;
    const e = enemies[i];
    if (!e || !e.active) continue;
    const cd = Math.max(0, e.attackCooldownRemainingSeconds);
    if (cd <= 0 || cd > safeWindow) continue;
    const progress = Math.max(0, Math.min(1, 1 - cd / Math.min(safeMaxCd, safeWindow)));
    out.push({
      origin: { x: e.worldPos.x, y: e.worldPos.y },
      target: { x: playerWorld.x, y: playerWorld.y },
      progress,
      isRadial: e.archetype === 'skirmisher'
    });
  }
  return out;
}
