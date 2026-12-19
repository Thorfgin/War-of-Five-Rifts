import { ArenaConfig } from '../config/arenaConfig.js';
import { Poolable, WorldPoint } from '../types/core.js';
import { ObjectPool } from './objectPool.js';

export type HitFeedbackKind =
  | 'enemy_damage'
  | 'player_damage'
  | 'heal'
  | 'shield_reload'
  | 'enemy_hit'
  | 'player_hit'
  | 'projectile_absorbed';

export interface HitFeedbackConfig {
  readonly popupPoolCapacity: number;
  readonly splashPoolCapacity: number;
  readonly popupLifetimeSeconds: number;
  readonly splashLifetimeSeconds: number;
  readonly popupRiseWorldPerSec: number;
  readonly maxDeltaSeconds: number;
}

export const DEFAULT_HIT_FEEDBACK_CONFIG: HitFeedbackConfig = {
  popupPoolCapacity: 64,
  splashPoolCapacity: 64,
  popupLifetimeSeconds: 0.65,
  splashLifetimeSeconds: 0.35,
  popupRiseWorldPerSec: 1.4,
  maxDeltaSeconds: 0.05
};

export interface DamagePopupState extends Poolable {
  active: boolean;
  worldPos: WorldPoint;
  amount: number;
  kind: HitFeedbackKind;
  remainingLifeSeconds: number;
  maxLifeSeconds: number;
  reset(): void;
}

export interface GroundSplashState extends Poolable {
  active: boolean;
  worldPos: WorldPoint;
  kind: HitFeedbackKind;
  colorRgb?: number;
  isKill?: boolean;
  remainingLifeSeconds: number;
  maxLifeSeconds: number;
  radius: number;
  reset(): void;
}

export interface HitFeedbackSystemState {
  readonly config: HitFeedbackConfig;
  readonly popupPool: ObjectPool<DamagePopupState>;
  readonly splashPool: ObjectPool<GroundSplashState>;
}

export function isDamageFeedbackKind(kind: HitFeedbackKind): boolean {
  return kind === 'enemy_damage' || kind === 'player_damage' || kind === 'enemy_hit' || kind === 'player_hit';
}

export function formatHitFeedbackText(amount: number, kind: HitFeedbackKind): string {
  const value = Math.max(1, Math.round(Number.isFinite(amount) ? amount : 0));
  if (kind === 'heal' || kind === 'shield_reload' || kind === 'projectile_absorbed') {
    return `+${value}`;
  }
  return `-${value}`;
}

function createPopupSlot(): DamagePopupState {
  return {
    active: false,
    worldPos: { x: 0, y: 0 },
    amount: 0,
    kind: 'enemy_damage',
    remainingLifeSeconds: 0,
    maxLifeSeconds: DEFAULT_HIT_FEEDBACK_CONFIG.popupLifetimeSeconds,
    reset() {
      this.active = false;
      this.worldPos.x = 0;
      this.worldPos.y = 0;
      this.amount = 0;
      this.kind = 'enemy_damage';
      this.remainingLifeSeconds = 0;
      this.maxLifeSeconds = DEFAULT_HIT_FEEDBACK_CONFIG.popupLifetimeSeconds;
    }
  };
}

function createSplashSlot(): GroundSplashState {
  return {
    active: false,
    worldPos: { x: 0, y: 0 },
    kind: 'enemy_damage',
    remainingLifeSeconds: 0,
    maxLifeSeconds: DEFAULT_HIT_FEEDBACK_CONFIG.splashLifetimeSeconds,
    radius: 0.45,
    reset() {
      this.active = false;
      this.worldPos.x = 0;
      this.worldPos.y = 0;
      this.kind = 'enemy_damage';
      this.colorRgb = undefined;
      this.isKill = false;
      this.remainingLifeSeconds = 0;
      this.maxLifeSeconds = DEFAULT_HIT_FEEDBACK_CONFIG.splashLifetimeSeconds;
      this.radius = 0.45;
    }
  };
}

export function createHitFeedbackSystemState(
  overrides: Partial<HitFeedbackConfig> = {}
): HitFeedbackSystemState {
  const config: HitFeedbackConfig = {
    ...DEFAULT_HIT_FEEDBACK_CONFIG,
    ...overrides
  };
  return {
    config,
    popupPool: new ObjectPool<DamagePopupState>(
      Math.max(1, Math.floor(config.popupPoolCapacity)),
      createPopupSlot
    ),
    splashPool: new ObjectPool<GroundSplashState>(
      Math.max(1, Math.floor(config.splashPoolCapacity)),
      createSplashSlot
    )
  };
}

export function spawnHitFeedback(
  state: HitFeedbackSystemState,
  worldPos: WorldPoint,
  amount: number,
  kind: HitFeedbackKind = 'enemy_damage',
  arenaConfig?: ArenaConfig,
  splashColorRgb?: number,
  splashOptions?: { radius?: number; lifetimeSeconds?: number; isKill?: boolean }
): { popupSpawned: boolean; splashSpawned: boolean } {
  if (arenaConfig && (arenaConfig.cols <= 0 || arenaConfig.rows <= 0)) {
    return { popupSpawned: false, splashSpawned: false };
  }
  if (!Number.isFinite(worldPos.x) || !Number.isFinite(worldPos.y)) {
    return { popupSpawned: false, splashSpawned: false };
  }

  let popupSpawned = false;
  const roundedAmount = Math.max(1, Math.round(Number.isFinite(amount) ? amount : 0));
  const popup = state.popupPool.acquire();
  if (popup) {
    popup.active = true;
    popup.worldPos.x = worldPos.x;
    popup.worldPos.y = worldPos.y;
    popup.amount = roundedAmount;
    popup.kind = kind;
    popup.maxLifeSeconds = state.config.popupLifetimeSeconds;
    popup.remainingLifeSeconds = state.config.popupLifetimeSeconds;
    popupSpawned = true;
  }

  let splashSpawned = false;
  if (isDamageFeedbackKind(kind)) {
    const splash = state.splashPool.acquire();
    if (splash) {
      splash.active = true;
      splash.worldPos.x = worldPos.x;
      splash.worldPos.y = worldPos.y;
      splash.kind = kind;
      splash.colorRgb = splashColorRgb;
      splash.isKill = Boolean(splashOptions?.isKill);
      splash.radius =
        splashOptions?.radius ?? (kind === 'player_damage' || kind === 'player_hit' ? 0.65 : 0.48);
      const life = splashOptions?.lifetimeSeconds ?? state.config.splashLifetimeSeconds;
      splash.maxLifeSeconds = life;
      splash.remainingLifeSeconds = life;
      splashSpawned = true;
    }
  }

  return { popupSpawned, splashSpawned };
}

export function stepHitFeedback(
  state: HitFeedbackSystemState,
  deltaSeconds: number
): void {
  const dt = Math.max(0, Math.min(state.config.maxDeltaSeconds, Number.isFinite(deltaSeconds) ? deltaSeconds : 0));
  if (dt <= 0) return;

  const popups = state.popupPool.getAllItems();
  for (let i = 0; i < popups.length; i += 1) {
    const p = popups[i];
    if (!p.active) continue;
    p.remainingLifeSeconds -= dt;
    p.worldPos.y -= state.config.popupRiseWorldPerSec * dt;
    if (p.remainingLifeSeconds <= 1e-9) {
      state.popupPool.release(p);
    }
  }

  const splashes = state.splashPool.getAllItems();
  for (let i = 0; i < splashes.length; i += 1) {
    const s = splashes[i];
    if (!s.active) continue;
    s.remainingLifeSeconds -= dt;
    if (s.remainingLifeSeconds <= 1e-9) {
      state.splashPool.release(s);
    }
  }
}

export function resetHitFeedbackState(state: HitFeedbackSystemState): void {
  const popups = state.popupPool.getAllItems();
  for (let i = 0; i < popups.length; i += 1) {
    if (popups[i].active) {
      state.popupPool.release(popups[i]);
    }
  }
  const splashes = state.splashPool.getAllItems();
  for (let i = 0; i < splashes.length; i += 1) {
    if (splashes[i].active) {
      state.splashPool.release(splashes[i]);
    }
  }
}
