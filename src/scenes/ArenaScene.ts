import Phaser from 'phaser';
import { ArenaConfig, createArenaConfig } from '../config/arenaConfig.js';
import { createMovementConfig, MovementConfig } from '../config/movementConfig.js';
import { createWeaponConfig, WeaponConfig } from '../config/weaponConfig.js';
import {
  createInitialMovementState,
  MovementState,
  stepMovementState,
  WasdInputState
} from '../gameplay/isometricMovement.js';
import {
  createPrimaryWeaponState,
  PrimaryWeaponState,
  stepPrimaryWeapon,
  stepProjectiles
} from '../gameplay/primaryWeapon.js';
import { getArenaScreenBounds, screenToWorld } from '../math/isometry.js';
import { IsoArenaRenderer } from '../render/IsoArenaRenderer.js';
import { PlayerMarkerRenderer } from '../render/PlayerMarkerRenderer.js';
import { ProjectileRenderer } from '../render/ProjectileRenderer.js';

interface WasdKeys {
  w: Phaser.Input.Keyboard.Key;
  a: Phaser.Input.Keyboard.Key;
  s: Phaser.Input.Keyboard.Key;
  d: Phaser.Input.Keyboard.Key;
}

export class ArenaScene extends Phaser.Scene {
  private arenaConfig: ArenaConfig = createArenaConfig();
  private movementConfig: MovementConfig = createMovementConfig();
  private weaponConfig: WeaponConfig = createWeaponConfig();
  private arenaRenderer?: IsoArenaRenderer;
  private playerRenderer?: PlayerMarkerRenderer;
  private projectileRenderer?: ProjectileRenderer;
  private playerState: MovementState = createInitialMovementState(
    { x: 32, y: 16 },
    this.arenaConfig,
    this.movementConfig
  );
  private weaponState: PrimaryWeaponState = createPrimaryWeaponState(this.weaponConfig);
  private wasdKeys?: WasdKeys;
  private statusText?: Phaser.GameObjects.Text;
  private pointerWorld = { x: 32, y: 16 };
  private handleContextMenu?: (event: MouseEvent) => void;

  constructor() {
    super({ key: 'ArenaScene' });
  }

  public create(): void {
    const arenaGraphics = this.add.graphics();
    this.arenaRenderer = new IsoArenaRenderer(arenaGraphics, this.arenaConfig);
    this.arenaRenderer.renderArena();

    const playerGraphics = this.add.graphics();
    this.playerRenderer = new PlayerMarkerRenderer(
      playerGraphics,
      this.arenaConfig,
      this.movementConfig
    );

    const projectileGraphics = this.add.graphics();
    this.projectileRenderer = new ProjectileRenderer(
      projectileGraphics,
      this.arenaConfig,
      this.weaponConfig
    );

    const startPos = {
      x: this.arenaConfig.cols * 0.5,
      y: this.arenaConfig.rows * 0.5
    };
    this.playerState = createInitialMovementState(
      startPos,
      this.arenaConfig,
      this.movementConfig
    );
    this.pointerWorld = { ...this.playerState.position };
    this.playerRenderer.render(this.playerState);
    this.projectileRenderer.render(this.weaponState.pool.getAllItems());

    const bounds = getArenaScreenBounds(this.arenaConfig);
    this.cameras.main.setBounds(
      bounds.minX - 120,
      bounds.minY - 120,
      bounds.width + 240,
      bounds.height + 240
    );
    this.cameras.main.centerOn(0, bounds.height * 0.5 + this.arenaConfig.originY);

    if (this.input.keyboard) {
      this.wasdKeys = this.input.keyboard.addKeys({
        w: Phaser.Input.Keyboard.KeyCodes.W,
        a: Phaser.Input.Keyboard.KeyCodes.A,
        s: Phaser.Input.Keyboard.KeyCodes.S,
        d: Phaser.Input.Keyboard.KeyCodes.D
      }) as WasdKeys;
    }

    this.statusText = this.add
      .text(16, 16, '', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#e2e8f0',
        backgroundColor: '#0f172a'
      })
      .setScrollFactor(0)
      .setDepth(10);

    this.updateStatusHud();

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      this.pointerWorld = screenToWorld({ x: pointer.worldX, y: pointer.worldY }, this.arenaConfig);
      if (this.movementConfig.showDebugCoords) {
        this.updateStatusHud();
      }
    });

    const canvas = this.game.canvas;
    if (canvas) {
      this.handleContextMenu = (event: MouseEvent) => {
        event.preventDefault();
      };
      canvas.addEventListener('contextmenu', this.handleContextMenu);
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        if (this.handleContextMenu) {
          canvas.removeEventListener('contextmenu', this.handleContextMenu);
          this.handleContextMenu = undefined;
        }
      });
    }
  }

  private isPrimaryFireDown(): boolean {
    const pointer = this.input.activePointer;
    if (!pointer || !pointer.isDown) {
      return false;
    }
    return pointer.button === 0 || Boolean(pointer.leftButtonDown());
  }

  public update(_time: number, deltaMs: number): void {
    const input: WasdInputState = {
      up: Boolean(this.wasdKeys?.w.isDown),
      down: Boolean(this.wasdKeys?.s.isDown),
      left: Boolean(this.wasdKeys?.a.isDown),
      right: Boolean(this.wasdKeys?.d.isDown)
    };

    const boundedDeltaMs = Math.min(this.movementConfig.maxDeltaSeconds * 1000, Math.max(0, deltaMs));
    const dtSeconds = boundedDeltaMs / 1000;

    const nextState = stepMovementState(
      this.playerState,
      input,
      dtSeconds,
      this.arenaConfig,
      this.movementConfig
    );

    const fireRequested = this.isPrimaryFireDown();
    stepPrimaryWeapon(
      this.weaponState,
      nextState.position,
      this.pointerWorld,
      fireRequested,
      dtSeconds,
      this.weaponConfig,
      this.movementConfig
    );
    stepProjectiles(
      this.weaponState.pool,
      dtSeconds,
      this.arenaConfig,
      this.movementConfig
    );

    const moved =
      nextState.position.x !== this.playerState.position.x ||
      nextState.position.y !== this.playerState.position.y;

    this.playerState = nextState;
    this.playerRenderer?.render(this.playerState);
    this.projectileRenderer?.render(this.weaponState.pool.getAllItems());

    if (moved && this.movementConfig.showDebugCoords) {
      this.updateStatusHud();
    }
  }

  private updateStatusHud(): void {
    if (!this.statusText) return;
    if (!this.movementConfig.showDebugCoords) {
      this.statusText.setText(
        `War of Five Rifts | ${this.arenaConfig.cols}x${this.arenaConfig.rows} Arena`
      );
      return;
    }
    const { x, y } = this.playerState.position;
    const activeShots = this.weaponState.pool.getActiveCount();
    this.statusText.setText(
      `War of Five Rifts | T-04 Aim+Fire (${this.arenaConfig.cols}x${this.arenaConfig.rows}) | Pos (${x.toFixed(2)}, ${y.toFixed(2)}) | Aim (${this.pointerWorld.x.toFixed(1)}, ${this.pointerWorld.y.toFixed(1)}) | Shots ${activeShots}`
    );
  }
}
