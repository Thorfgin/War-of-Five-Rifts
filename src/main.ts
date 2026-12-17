import Phaser from 'phaser';
import { createGameBootstrapConfig, toPhaserConfig } from './config/gameConfig.js';
import { ArenaScene } from './scenes/ArenaScene.js';

const bootstrap = createGameBootstrapConfig('game-root', 1280, 720);
const game = new Phaser.Game(toPhaserConfig([ArenaScene], bootstrap, Phaser));

export { game, bootstrap };
