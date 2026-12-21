export interface HudSnapshotInput {
  readonly hp: number;
  readonly maxHp: number;
  readonly xp: number;
  readonly xpToNext: number;
  readonly level: number;
  readonly riftShards: number;
  readonly faction: string;
  readonly kills: number;
  readonly wave: number;
  readonly elapsedSeconds: number;
  readonly activeEnemies: number;
  readonly gameOver: boolean;
}

export interface HudViewModel {
  readonly hpRatio: number;
  readonly xpRatio: number;
  readonly hpLabel: string;
  readonly xpLabel: string;
  readonly levelLabel: string;
  readonly shardsLabel: string;
  readonly factionLabel: string;
  readonly killsLabel: string;
  readonly waveLabel: string;
  readonly timerLabel: string;
  readonly enemiesLabel: string;
  readonly gameOver: boolean;
  readonly statusBanner: string;
}

export function formatRunTimer(elapsedSeconds: number): string {
  const total = Math.max(0, Math.floor(elapsedSeconds));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function buildHudModel(input: HudSnapshotInput): HudViewModel {
  const safeMaxHp = Math.max(1, input.maxHp);
  const safeHp = Math.max(0, Math.min(safeMaxHp, input.hp));
  const safeXpNext = Math.max(1, input.xpToNext);
  const safeXp = Math.max(0, Math.min(safeXpNext, input.xp));
  const level = Math.max(1, Math.floor(input.level));
  const gameOver = Boolean(input.gameOver);

  return {
    hpRatio: safeHp / safeMaxHp,
    xpRatio: safeXp / safeXpNext,
    hpLabel: `HP ${Math.ceil(safeHp)}/${Math.ceil(safeMaxHp)}`,
    xpLabel: `XP ${Math.floor(safeXp)}/${Math.floor(safeXpNext)}`,
    levelLabel: `LVL ${level}`,
    shardsLabel: `SHARDS ${Math.max(0, Math.floor(input.riftShards))}`,
    factionLabel: input.faction || 'Human',
    killsLabel: `KILLS ${Math.max(0, Math.floor(input.kills))}`,
    waveLabel: `WAVE ${Math.max(1, Math.floor(input.wave))}`,
    timerLabel: formatRunTimer(input.elapsedSeconds),
    enemiesLabel: `HOSTILES ${Math.max(0, Math.floor(input.activeEnemies))}`,
    gameOver,
    statusBanner: gameOver ? 'awww your dead  —  PRESS R TO RESTART' : 'ACTIVE RUN'
  };
}
