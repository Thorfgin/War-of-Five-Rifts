import { ArenaConfig, DEFAULT_ARENA_CONFIG } from '../config/arenaConfig.js';
import { worldToScreen } from '../math/isometry.js';
import { IsoArenaRenderer, GraphicsLike } from '../render/IsoArenaRenderer.js';
import {
  applyFogOverlayLayerDepth,
  DisplayObjectLike,
  syncEntityWithFog,
  WorldEntityLike
} from '../gameplay/arenaSceneFogSync.js';
import { LAYER_DEPTH } from '../gameplay/fogVisibility.js';

export interface ArenaSceneLike {
  add?: {
    graphics?(config?: { x?: number; y?: number }): GraphicsLike & DisplayObjectLike;
  };
  cameras?: {
    main?: {
      centerOn?(x: number, y: number): void;
      setRoundPixels?(round: boolean): void;
    };
  };
}

export class ArenaScene {
  private readonly config: ArenaConfig;
  private readonly arenaRenderer: IsoArenaRenderer;
  private readonly fogOverlayGraphics?: GraphicsLike & DisplayObjectLike;
  private readonly entityVisuals: Map<string, DisplayObjectLike> = new Map();
  private playerState: WorldEntityLike;
  private enemies: WorldEntityLike[] = [];
  private projectiles: WorldEntityLike[] = [];

  constructor(
    scene: ArenaSceneLike | null | undefined,
    config: ArenaConfig = DEFAULT_ARENA_CONFIG,
    initialPlayerPos: { x: number; y: number } = { x: config.cols * 0.5, y: config.rows * 0.5 }
  ) {
    this.config = config;
    this.playerState = { id: 'player', position: { ...initialPlayerPos }, active: true };

    const floorGraphics: GraphicsLike = scene?.add?.graphics?.({ x: 0, y: 0 }) ?? {
      clear() {},
      lineStyle() {},
      fillStyle() {},
      fillPoints() {},
      strokePoints() {},
      setDepth() {}
    };

    if (typeof floorGraphics.setDepth === 'function') {
      floorGraphics.setDepth(LAYER_DEPTH.ARENA_FLOOR);
    }

    this.fogOverlayGraphics = scene?.add?.graphics?.({ x: 0, y: 0 });
    applyFogOverlayLayerDepth(this.fogOverlayGraphics, this.config);

    this.arenaRenderer = new IsoArenaRenderer(floorGraphics, this.config);
  }

  public getRenderer(): IsoArenaRenderer {
    return this.arenaRenderer;
  }

  public setEntities(
    enemies: WorldEntityLike[],
    projectiles: WorldEntityLike[] = [],
    visualsById?: Record<string, DisplayObjectLike>
  ): void {
    this.enemies = enemies;
    this.projectiles = projectiles;
    if (visualsById) {
      for (const [id, visual] of Object.entries(visualsById)) {
        this.entityVisuals.set(id, visual);
      }
    }
  }

  public registerEntityVisual(id: string, visual: DisplayObjectLike): void {
    this.entityVisuals.set(id, visual);
  }

  public updateFrame(
    playerPos: { x: number; y: number },
    cameraTarget?: DisplayObjectLike,
    scene?: ArenaSceneLike
  ): {
    playerDepth: number;
    enemyVisibilities: Array<{ id?: string; visible: boolean; alpha: number; depth: number }>;
    projectileVisibilities: Array<{ id?: string; visible: boolean; alpha: number; depth: number }>;
  } {
    this.playerState.position = { x: playerPos.x, y: playerPos.y };
    const focusWorld = this.playerState.position;

    // 1. Render arena floor (depth 0) and update explored/visible fog states
    this.arenaRenderer.renderArena(focusWorld);

    // 2. Keep fog overlay strictly on depth 10 (above floor, below entities)
    if (this.fogOverlayGraphics) {
      applyFogOverlayLayerDepth(this.fogOverlayGraphics, this.config);
    }

    // 3. Center camera on isometric player position if available
    const focusScreen = worldToScreen(focusWorld, this.config);
    scene?.cameras?.main?.centerOn?.(focusScreen.x, focusScreen.y);

    // 4. Sync player depth & visibility
    const playerSync = syncEntityWithFog(this.playerState, cameraTarget, this.arenaRenderer, focusWorld, true);

    // 5. Sync enemies against fog visibility and isometric Z-depth
    const enemyVisibilities = this.enemies.map((enemy, idx) => {
      const key = enemy.id ?? `enemy_${idx}`;
      const visual = this.entityVisuals.get(key);
      const synced = syncEntityWithFog(enemy, visual, this.arenaRenderer, focusWorld, false);
      return {
        id: enemy.id,
        visible: synced.visible,
        alpha: synced.alpha,
        depth: synced.depth
      };
    });

    // 6. Sync projectiles against fog visibility and isometric Z-depth
    const projectileVisibilities = this.projectiles.map((proj, idx) => {
      const key = proj.id ?? `proj_${idx}`;
      const visual = this.entityVisuals.get(key);
      const synced = syncEntityWithFog(proj, visual, this.arenaRenderer, focusWorld, false);
      return {
        id: proj.id,
        visible: synced.visible,
        alpha: synced.alpha,
        depth: synced.depth
      };
    });

    return {
      playerDepth: playerSync.depth,
      enemyVisibilities,
      projectileVisibilities
    };
  }
}
