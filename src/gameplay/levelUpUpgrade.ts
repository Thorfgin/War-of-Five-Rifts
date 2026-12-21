export type UpgradeOptionId = 'damage_10' | 'move_speed_10' | 'heal_100';

export interface UpgradeOption {
  readonly id: UpgradeOptionId;
  readonly title: string;
  readonly subtitle: string;
}

export const LEVEL_UP_OPTIONS: ReadonlyArray<UpgradeOption> = [
  { id: 'damage_10', title: '+10% DAMAGE', subtitle: 'Cumulative x1.10' },
  { id: 'move_speed_10', title: '+10% MOVE SPEED', subtitle: 'Cumulative x1.10' },
  { id: 'heal_100', title: 'HEAL 100%', subtitle: 'Restore HP to max' }
];

export interface PlayerUpgradeModifiers {
  damageMultiplier: number;
  moveSpeedMultiplier: number;
}

export interface UpgradeHistoryEntry {
  readonly level: number;
  readonly optionId: UpgradeOptionId;
  readonly label: string;
  readonly appliedPercent: number;
  readonly resultingMultiplier: number;
  readonly timestampSec: number;
}

export interface LevelUpState {
  pendingChoice: boolean;
  highestOfferedLevel: number;
  appliedCount: number;
  modifiers: PlayerUpgradeModifiers;
  history: UpgradeHistoryEntry[];
}

export function createLevelUpState(): LevelUpState {
  return {
    pendingChoice: false,
    highestOfferedLevel: 1,
    appliedCount: 0,
    modifiers: {
      damageMultiplier: 1,
      moveSpeedMultiplier: 1
    },
    history: []
  };
}

export function resetLevelUpState(state: LevelUpState): void {
  state.pendingChoice = false;
  state.highestOfferedLevel = 1;
  state.appliedCount = 0;
  state.modifiers.damageMultiplier = 1;
  state.modifiers.moveSpeedMultiplier = 1;
  state.history.length = 0;
}

export function syncLevelUpTrigger(state: LevelUpState, currentLevel: number): boolean {
  const safeLevel = Math.max(1, Math.floor(currentLevel));
  if (!state.pendingChoice && safeLevel > state.highestOfferedLevel) {
    state.highestOfferedLevel = safeLevel;
    state.pendingChoice = true;
  }
  return state.pendingChoice;
}

export function getDamageBonusPercent(state: LevelUpState): number {
  return Math.round((state.modifiers.damageMultiplier - 1) * 1000) / 10;
}

export function getMoveSpeedBonusPercent(state: LevelUpState): number {
  return Math.round((state.modifiers.moveSpeedMultiplier - 1) * 1000) / 10;
}

export function applyUpgradeChoice(
  state: LevelUpState,
  optionId: UpgradeOptionId,
  currentHp: number,
  maxHp: number,
  level = state.highestOfferedLevel,
  timestampSec = 0
): number {
  const safeMaxHp = Math.max(1, maxHp);
  let nextHp = Math.max(0, Math.min(safeMaxHp, currentHp));
  let label = 'HEAL 100%';
  let appliedPercent = 0;
  let resultingMultiplier = 1;

  if (optionId === 'damage_10') {
    state.modifiers.damageMultiplier *= 1.1;
    appliedPercent = 10;
    resultingMultiplier = state.modifiers.damageMultiplier;
    label = '+10% DMG';
  } else if (optionId === 'move_speed_10') {
    state.modifiers.moveSpeedMultiplier *= 1.1;
    appliedPercent = 10;
    resultingMultiplier = state.modifiers.moveSpeedMultiplier;
    label = '+10% SPD';
  } else if (optionId === 'heal_100') {
    nextHp = safeMaxHp;
    appliedPercent = 100;
    resultingMultiplier = 1;
    label = 'HEAL 100%';
  }

  state.history.push({
    level: Math.max(1, Math.floor(level)),
    optionId,
    label,
    appliedPercent,
    resultingMultiplier,
    timestampSec: Math.max(0, timestampSec)
  });
  state.appliedCount += 1;
  state.pendingChoice = false;
  return nextHp;
}

export function formatUpgradeHistorySummary(state: LevelUpState, limit = 3): string {
  if (state.history.length === 0) return 'No upgrades yet';
  const slice = state.history.slice(-Math.max(1, limit));
  return slice
    .map((entry) => {
      if (entry.optionId === 'heal_100') return `L${entry.level}: HEAL`;
      const totalPct = Math.round((entry.resultingMultiplier - 1) * 1000) / 10;
      return `L${entry.level}: ${entry.label} (${totalPct >= 0 ? '+' : ''}${totalPct}%)`;
    })
    .join(' · ');
}
