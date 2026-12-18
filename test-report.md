## Testrapportage — War of Five Rifts
- **Status:** ✅ Geslaagd
- **Overzicht:** `tests 45`
- **Duur:** `duration_ms 585.0218`
### Alle testresultaten
| Status | Testcase |
| --- | --- |
| ✔ | ATC-02C2-03: enemies outside sight radius or in fog are excluded or faded by filterEnemiesForFogRender (1.7979ms) |
| ✔ | ATC-SCENE-LOOP-01: continuous wave spawning, pool cap, camera follow, and W->S aim sync (15.0443ms) |
| ✔ | ATC-04-01: screenToWorld aim vector is unit-length and tracks pointer world position (1.0171ms) |
| ✔ | ATC-04-02: primary weapon enforces fire cooldown with clamped delta (0.4171ms) |
| ✔ | ATC-04-03: ObjectPool reuses slots, respects capacity, and recycles expired/out-of-bounds projectiles (0.3557ms) |
| ✔ | ATC-06B-DIAG-WA-SD-01: W+A <> S+D diagonal movement does not let projectiles escape FoW ellipse (3.5263ms) |
| ✔ | ATC-AIM-DIAG-01: resolvePointerWorldFromCamera uses getWorldPoint after camera scroll (0.8923ms) |
| ✔ | ATC-AIM-DIAG-02: computeStableAimTargetWorld preserves fallback direction when cursor coincides with player (0.1579ms) |
| ✔ | ATC-05-01: EnemyWaveSystem spawns runner and skirmisher archetypes within pool bounds (1.0105ms) |
| ✔ | ATC-05-02: skirmisher fires pooled enemy projectiles that recycle on expiry or arena exit (1.1412ms) |
| ✔ | ATC-05-03: ground-plane hitbox collisions damage enemies and player with invulnerability window (0.6612ms) |
| ✔ | ATC-05-05: swept segment-vs-ellipse ground hitbox catches fast projectiles without tunneling (0.227ms) |
| ✔ | computeFogEntityAlpha distinguishes shallow vs deep FoW edge enemies (0.6307ms) |
| ✔ | EnemyRenderer darkens deeper FoW enemy more strongly than shallow FoW enemy (0.4881ms) |
| ✔ | ATC-06B-FAN-01: sweeping LMB aim in a half-circle keeps projectiles within sight ellipse and maxRangeTiles (2.6982ms) |
| ✔ | ATC-FOG-VIS-01: filters out enemies and enemy shots outside circular FoW (0.5007ms) |
| ✔ | ATC-06B-ISO-CLIP-01: projectiles never stay outside rotated 2:1 FoW ellipse in any direction (4.7108ms) |
| ✔ | ATC-06B-ISO-INTERSECT-01: swept intersection clips exits and recycles outside projectiles (1.5014ms) |
| ✔ | ATC-02-01: 2:1 isometric projection and inverse roundtrip (0.6275ms) |
| ✔ | ATC-02-02: arena boundary clamping and screen bounds (0.6143ms) |
| ✔ | ATC-03-01: 8-direction WASD vector has unit length and isometric axis alignment (1.1736ms) |
| ✔ | ATC-03-02: opposing inputs cancel out and movement clamps to arena with ground hitbox (0.14ms) |
| ✔ | ATC-03-03: diagonal clamping, idle facingWorld preservation, and deltaMs clamping (0.134ms) |
| ✔ | ATC-06-01: ObjectPool reuses slots, tracks telemetry, and handles exhaustion safely (0.6037ms) |
| ✔ | ATC-06-02: PoolConfig provides >=512 enemy projectile capacity and supports overrides (0.1073ms) |
| ✔ | ATC-06B-FADE-01: player and enemy projectiles fade out near end of lifetime and recycle cleanly (2.7259ms) |
| ✔ | ATC-07-01: Projectile visual palettes distinguish player vs enemy factions with pixelArt enabled (0.5392ms) |
| ✔ | ATC-07-02: Frame descriptors and lifetime fade alpha remain deterministic (0.1796ms) |
| ✔ | ATC-07-03: drawProjectileWithGlow skips invisible entities and draws glow + core otherwise (0.2263ms) |
| ✔ | ATC-07-04: ProjectileRenderer works with minimal GraphicsLike mock without fillCircle/strokeCircle (9.8075ms) |
| ✔ | ATC-02-03: IsoArenaRenderer initializes and reuses graphics cleanly (1.4954ms) |
| ✔ | ATC-02-04: Bootstrap config preserves pixelArt: true and roundPixels: true (0.1756ms) |
| ✔ | ATC-02B-01: 128x128 arena enforces bounded view and viewport-culling (1.3092ms) |
| ✔ | ATC-02B2-01: Circular fog-of-war metrics and radial alpha falloff (1.0757ms) |
| ✔ | ATC-02C2-02: Fog overlay depth, entity visibility, and z-depth ordering contract (0.3598ms) |
| ✔ | ATC-08-01: seedInitialEncounter spawns near player focus ring (0.9545ms) |
| ✔ | ATC-08-02 & 03: stepSpawnDirector respects cooldown and target cap (0.9949ms) |
| ✔ | ATC-08B-02 & 03: i-frames, knockback and game-over lock (0.5854ms) |
| ✔ | ATC-08B-04: resetRunState restores clean HP and feedback (0.1165ms) |
| ✔ | ATC-06B-R1: computeEllipseExitHitT computes exact t in [0,1] for 0 and 180 deg crossings (0.5711ms) |
| ✔ | ATC-06B-R2: circle_clip clamps and recycles projectiles with 1.045x margin on ellipse boundary (0.7434ms) |
| ✔ | ATC-06B-R2B: pre-scaled isoEllipseRadiusTiles is NOT double-scaled by 1.045x (0.1758ms) |
| ✔ | ATC-06B-R3: world_range preserves fixed weapon range and % bonus scaling (0.1408ms) |
| ✔ | ATC-06B-R4: computeIsoEllipseRadiiFromArena and scaleIsoEllipseRadii stay consistent (0.1234ms) |
| ✔ | ATC-06B-WS-01: pure W/S movement with opposite-quadrant aim recycles projectiles cleanly (3.073ms) |