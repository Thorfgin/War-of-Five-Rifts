## Testrapportage — War of Five Rifts
- **Status:** ✅ Geslaagd
- **Overzicht:** `tests 51`
- **Duur:** `duration_ms 581.0003`
### Alle testresultaten
| Status | Testcase |
| --- | --- |
| ✔ | ATC-02C2-03: enemies outside sight radius or in fog are excluded or faded by filterEnemiesForFogRender (1.8831ms) |
| ✔ | ATC-SCENE-LOOP-01: continuous wave spawning, pool cap, camera follow, and W->S aim sync (16.0927ms) |
| ✔ | ATC-08B-01..04: ground-plane overlap, i-frames, knockback, game-over and restart (1.111ms) |
| ✔ | ATC-04-01: screenToWorld aim vector is unit-length and tracks pointer world position (0.9809ms) |
| ✔ | ATC-04-02: primary weapon enforces fire cooldown with clamped delta (0.435ms) |
| ✔ | ATC-04-03: ObjectPool reuses slots, respects capacity, and recycles expired/out-of-bounds projectiles (0.349ms) |
| ✔ | ATC-06B-DIAG-WA-SD-01: W+A <> S+D diagonal movement does not let projectiles escape FoW ellipse (2.7714ms) |
| ✔ | ATC-AIM-DIAG-01: resolvePointerWorldFromCamera uses getWorldPoint after camera scroll (0.9001ms) |
| ✔ | ATC-AIM-DIAG-02: computeStableAimTargetWorld preserves fallback direction when cursor coincides with player (0.149ms) |
| ✔ | ATC-05-01: EnemyWaveSystem spawns runner and skirmisher archetypes within pool bounds (1.0565ms) |
| ✔ | ATC-05-02: skirmisher fires pooled enemy projectiles that recycle on expiry or arena exit (1.272ms) |
| ✔ | ATC-05-03: ground-plane hitbox collisions damage enemies and player with invulnerability window (0.7127ms) |
| ✔ | ATC-05-05: swept segment-vs-ellipse ground hitbox catches fast projectiles without tunneling (0.2463ms) |
| ✔ | ATC-09-01..03: runner chaser AI, skirmisher radial spread, invalid arena & pool exhaustion (1.3921ms) |
| ✔ | skirmisher cooldown expiry couples into radial pattern using config count (0.2054ms) |
| ✔ | skirmisher respects attack range before firing radial pattern (0.211ms) |
| ✔ | computeFogEntityAlpha distinguishes shallow vs deep FoW edge enemies (0.5976ms) |
| ✔ | EnemyRenderer darkens deeper FoW enemy more strongly than shallow FoW enemy (0.5186ms) |
| ✔ | ATC-06B-FAN-01: sweeping LMB aim in a half-circle keeps projectiles within sight ellipse and maxRangeTiles (2.655ms) |
| ✔ | ATC-FOG-VIS-01: filters out enemies and enemy shots outside circular FoW (0.5226ms) |
| ✔ | T-09B: formats damage (-x), heal (+x), shield reload (+x) and colors accurately (1.0444ms) |
| ✔ | T-09B: spawns pooled popup and splash at target worldPos, decays to pool, and resets cleanly (0.5076ms) |
| ✔ | ATC-06B-ISO-CLIP-01: projectiles never stay outside rotated 2:1 FoW ellipse in any direction (5.1798ms) |
| ✔ | ATC-06B-ISO-INTERSECT-01: swept intersection clips exits and recycles outside projectiles (1.445ms) |
| ✔ | ATC-02-01: 2:1 isometric projection and inverse roundtrip (0.6256ms) |
| ✔ | ATC-02-02: arena boundary clamping and screen bounds (0.5846ms) |
| ✔ | ATC-03-01: 8-direction WASD vector has unit length and isometric axis alignment (1.2121ms) |
| ✔ | ATC-03-02: opposing inputs cancel out and movement clamps to arena with ground hitbox (0.143ms) |
| ✔ | ATC-03-03: diagonal clamping, idle facingWorld preservation, and deltaMs clamping (0.1384ms) |
| ✔ | ATC-06-01: ObjectPool reuses slots, tracks telemetry, and handles exhaustion safely (0.6323ms) |
| ✔ | ATC-06-02: PoolConfig provides >=512 enemy projectile capacity and supports overrides (0.1118ms) |
| ✔ | ATC-06B-FADE-01: player and enemy projectiles fade out near end of lifetime and recycle cleanly (2.796ms) |
| ✔ | ATC-07-01: Projectile visual palettes distinguish player vs enemy factions with pixelArt enabled (0.5421ms) |
| ✔ | ATC-07-02: Frame descriptors and lifetime fade alpha remain deterministic (0.1512ms) |
| ✔ | ATC-07-03: drawProjectileWithGlow skips invisible entities and draws glow + core otherwise (0.2614ms) |
| ✔ | ATC-07-04: ProjectileRenderer works with minimal GraphicsLike mock without fillCircle/strokeCircle (24.3338ms) |
| ✔ | ATC-02-03: IsoArenaRenderer initializes and reuses graphics cleanly (2.1515ms) |
| ✔ | ATC-02-04: Bootstrap config preserves pixelArt: true and roundPixels: true (0.1938ms) |
| ✔ | ATC-02B-01: 128x128 arena enforces bounded view and viewport-culling (1.4118ms) |
| ✔ | ATC-02B2-01: Circular fog-of-war metrics and radial alpha falloff (1.1345ms) |
| ✔ | ATC-02C2-02: Fog overlay depth, entity visibility, and z-depth ordering contract (0.3797ms) |
| ✔ | ATC-08-01: seedInitialEncounter spawns near player focus ring (0.976ms) |
| ✔ | ATC-08-02 & 03: stepSpawnDirector respects cooldown and target cap (1.011ms) |
| ✔ | ATC-08B-01..04: ground-plane overlap, i-frames, knockback, game-over and restart (0.9538ms) |
| ✔ | ATC-09-01: runner chaser AI moves toward player and skirmisher fires radial pattern within pool bounds (1.047ms) |
| ✔ | ATC-06B-R1: computeEllipseExitHitT computes exact t in [0,1] for 0 and 180 deg crossings (0.572ms) |
| ✔ | ATC-06B-R2: circle_clip clamps and recycles projectiles with 1.045x margin on ellipse boundary (0.7652ms) |
| ✔ | ATC-06B-R2B: pre-scaled isoEllipseRadiusTiles is NOT double-scaled by 1.045x (0.1836ms) |
| ✔ | ATC-06B-R3: world_range preserves fixed weapon range and % bonus scaling (0.1408ms) |
| ✔ | ATC-06B-R4: computeIsoEllipseRadiiFromArena and scaleIsoEllipseRadii stay consistent (0.1112ms) |
| ✔ | ATC-06B-WS-01: pure W/S movement with opposite-quadrant aim recycles projectiles cleanly (3.1961ms) |