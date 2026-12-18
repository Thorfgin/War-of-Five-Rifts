export type ProjectileFactionKind = 'player_human' | 'enemy_runner' | 'enemy_skirmisher' | 'enemy_default';

export interface ProjectileVisualPalette {
  readonly coreColor: number;
  readonly glowColor: number;
  readonly outlineColor: number;
  readonly coreAlpha: number;
  readonly glowAlpha: number;
  readonly outlineAlpha: number;
  readonly coreRadiusPx: number;
  readonly glowRadiusPx: number;
  readonly trailAlphaScale: number;
}

export interface ProjectileVisualConfig {
  readonly atlasKey: string;
  readonly pixelArt: boolean;
  readonly minContrastRatioHint: number;
  readonly palettes: Record<ProjectileFactionKind, ProjectileVisualPalette>;
}

export const DEFAULT_PROJECTILE_VISUAL_CONFIG: ProjectileVisualConfig = {
  atlasKey: 'riftfall_projectiles_atlas',
  pixelArt: true,
  minContrastRatioHint: 3.0,
  palettes: {
    player_human: {
      coreColor: 0xfef08a,
      glowColor: 0xf97316,
      outlineColor: 0x38bdf8,
      coreAlpha: 1.0,
      glowAlpha: 0.42,
      outlineAlpha: 0.95,
      coreRadiusPx: 3.5,
      glowRadiusPx: 7.5,
      trailAlphaScale: 0.45
    },
    enemy_runner: {
      coreColor: 0xf5d0fe,
      glowColor: 0xa855f7,
      outlineColor: 0x3b0764,
      coreAlpha: 0.98,
      glowAlpha: 0.36,
      outlineAlpha: 0.9,
      coreRadiusPx: 3.5,
      glowRadiusPx: 7.0,
      trailAlphaScale: 0.35
    },
    enemy_skirmisher: {
      coreColor: 0xfde047,
      glowColor: 0xef4444,
      outlineColor: 0x7f1d1d,
      coreAlpha: 1.0,
      glowAlpha: 0.40,
      outlineAlpha: 0.95,
      coreRadiusPx: 4.0,
      glowRadiusPx: 8.0,
      trailAlphaScale: 0.40
    },
    enemy_default: {
      coreColor: 0xfef08a,
      glowColor: 0xef4444,
      outlineColor: 0x0f172a,
      coreAlpha: 0.98,
      glowAlpha: 0.38,
      outlineAlpha: 0.92,
      coreRadiusPx: 3.5,
      glowRadiusPx: 7.5,
      trailAlphaScale: 0.38
    }
  }
};

export function resolveProjectilePalette(
  kind: ProjectileFactionKind = 'player_human',
  config: ProjectileVisualConfig = DEFAULT_PROJECTILE_VISUAL_CONFIG
): ProjectileVisualPalette {
  return config.palettes[kind] ?? config.palettes.enemy_default;
}
