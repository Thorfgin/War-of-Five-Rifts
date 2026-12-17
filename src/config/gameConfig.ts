import type Phaser from 'phaser';
import { ArenaConfig, createArenaConfig } from './arenaConfig.js';

export interface GameBootstrapConfig {
  parentId: string;
  width: number;
  height: number;
  pixelArt: boolean;
  roundPixels: boolean;
  arena: ArenaConfig;
}

export function createGameBootstrapConfig(
  parentId = 'game-root',
  width = 1280,
  height = 720,
  arenaOverrides: Partial<ArenaConfig> = {}
): GameBootstrapConfig {
  return {
    parentId,
    width,
    height,
    pixelArt: true,
    roundPixels: true,
    arena: createArenaConfig(arenaOverrides)
  };
}

export function toPhaserConfig(
  scenes: Phaser.Types.Scenes.SceneType[],
  bootstrap: GameBootstrapConfig = createGameBootstrapConfig(),
  phaserRuntime?: typeof Phaser
): Phaser.Types.Core.GameConfig {
  const webglType = phaserRuntime?.WEBGL ?? 2;
  const resizeMode = phaserRuntime?.Scale?.RESIZE ?? 3;
  const centerBoth = phaserRuntime?.Scale?.CENTER_BOTH ?? 1;

  return {
    type: webglType,
    parent: bootstrap.parentId,
    width: bootstrap.width,
    height: bootstrap.height,
    backgroundColor: '#0b1017',
    pixelArt: bootstrap.pixelArt,
    roundPixels: bootstrap.roundPixels,
    scale: {
      mode: resizeMode,
      autoCenter: centerBoth
    },
    scene: scenes
  };
}
