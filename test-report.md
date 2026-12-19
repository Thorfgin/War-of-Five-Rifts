## Testrapportage — War of Five Rifts
- **Status:** ✅ Geslaagd
- **Overzicht:** `tests 52`
- **Duur:** `duration_ms 622.0257`
### Alle testresultaten
| Status | Testcase |
| --- | --- |
| ✔ | ATC-02C2-03: enemies outside sight radius or in fog are excluded or faded by filterEnemiesForFogRender (1.8933ms) |
| ✔ | ATC-SCENE-LOOP-01: continuous wave spawning, pool cap, camera follow, and W->S aim sync (15.4488ms) |
| ✔ | ATC-08B-01..04: ground-plane overlap, i-frames, knockback, game-over and restart (1.0689ms) |
| ✔ | ATC-04-01: screenToWorld aim vector is unit-length and tracks pointer world position (0.978ms) |
| ✔ | ATC-04-02: primary weapon enforces fire cooldown with clamped delta (0.4245ms) |
| ✔ | ATC-04-03: ObjectPool reuses slots, respects capacity, and recycles expired/out-of-bounds projectiles (0.3627ms) |
| ✔ | ATC-06B-DIAG-WA-SD-01: W+A <> S+D diagonal movement does not let projectiles escape FoW ellipse (3.0125ms) |
| ✔ | ATC-AIM-DIAG-01: resolvePointerWorldFromCamera uses getWorldPoint after camera scroll (0.9246ms) |
| ✔ | ATC-AIM-DIAG-02: computeStableAimTargetWorld preserves fallback direction when cursor coincides with player (0.1592ms) |
| ✔ | ATC-05-01: EnemyWaveSystem spawns runner and skirmisher archetypes within pool bounds (0.9693ms) |
| ✔ | ATC-05-02: skirmisher fires pooled enemy projectiles that recycle on expiry or arena exit (1.22ms) |
| ✔ | ATC-05-03: ground-plane hitbox collisions damage enemies and player with invulnerability window (0.719ms) |
| ✔ | ATC-05-05: swept segment-vs-ellipse ground hitbox catches fast projectiles without tunneling (0.3286ms) |
| ✔ | ATC-09-01..03: runner chaser AI, skirmisher radial spread, invalid arena & pool exhaustion (1.4533ms) |
| ✔ | skirmisher cooldown expiry couples into radial pattern using config count (0.7247ms) |
| ✔ | skirmisher respects attack range before firing radial pattern (0.1981ms) |
| ✔ | computeFogEntityAlpha distinguishes shallow vs deep FoW edge enemies (0.6029ms) |
| ✔ | EnemyRenderer darkens deeper FoW enemy more strongly than shallow FoW enemy (0.5202ms) |
| ✔ | ATC-06B-FAN-01: sweeping LMB aim in a half-circle keeps projectiles within sight ellipse and maxRangeTiles (3.277ms) |
| ✔ | ATC-FOG-VIS-01: filters out enemies and enemy shots outside circular FoW (0.5345ms) |
| ✔ | T-09B: formats damage (-x), heal (+x), shield reload (+x) and colors accurately (1.4953ms) |
| ✔ | T-09B: spawns pooled popup and splash at target worldPos, decays to pool, and resets cleanly (0.5623ms) |
| ✔ | T-09B: supports dynamic splash color override and kill-splash radius (0.1459ms) |
| ✔ | ATC-06B-ISO-CLIP-01: projectiles never stay outside rotated 2:1 FoW ellipse in any direction (5.6272ms) |
| ✔ | ATC-06B-ISO-INTERSECT-01: swept intersection clips exits and recycles outside projectiles (1.4399ms) |
| ✔ | ATC-02-01: 2:1 isometric projection and inverse roundtrip (0.6486ms) |
| ✔ | ATC-02-02: arena boundary clamping and screen bounds (0.5989ms) |
| ✔ | ATC-03-01: 8-direction WASD vector has unit length and isometric axis alignment (1.163ms) |
| ✔ | ATC-03-02: opposing inputs cancel out and movement clamps to arena with ground hitbox (0.1436ms) |
| ✔ | ATC-03-03: diagonal clamping, idle facingWorld preservation, and deltaMs clamping (0.1289ms) |
| ✔ | ATC-06-01: ObjectPool reuses slots, tracks telemetry, and handles exhaustion safely (0.6365ms) |
| ✔ | ATC-06-02: PoolConfig provides >=512 enemy projectile capacity and supports overrides (0.1132ms) |
| ✔ | ATC-06B-FADE-01: player and enemy projectiles fade out near end of lifetime and recycle cleanly (2.7687ms) |
| ✔ | ATC-07-01: Projectile visual palettes distinguish player vs enemy factions with pixelArt enabled (0.5333ms) |
| ✔ | ATC-07-02: Frame descriptors and lifetime fade alpha remain deterministic (0.1521ms) |
| ✔ | ATC-07-03: drawProjectileWithGlow skips invisible entities and draws glow + core otherwise (0.2549ms) |
| ✔ | ATC-07-04: ProjectileRenderer works with minimal GraphicsLike mock without fillCircle/strokeCircle (15.4194ms) |
| ✔ | ATC-02-03: IsoArenaRenderer initializes and reuses graphics cleanly (1.4982ms) |
| ✔ | ATC-02-04: Bootstrap config preserves pixelArt: true and roundPixels: true (0.1952ms) |
| ✔ | ATC-02B-01: 128x128 arena enforces bounded view and viewport-culling (1.3295ms) |
| ✔ | ATC-02B2-01: Circular fog-of-war metrics and radial alpha falloff (0.9785ms) |
| ✔ | ATC-02C2-02: Fog overlay depth, entity visibility, and z-depth ordering contract (0.4078ms) |
| ✔ | ATC-08-01: seedInitialEncounter spawns near player focus ring (0.9894ms) |
| ✔ | ATC-08-02 & 03: stepSpawnDirector respects cooldown and target cap (0.9875ms) |
| ✔ | ATC-08B-01..04: ground-plane overlap, i-frames, knockback, game-over and restart (1.0599ms) |
| ✔ | ATC-09-01: runner chaser AI moves toward player and skirmisher fires radial pattern within pool bounds (1.1458ms) |
| ✔ | ATC-06B-R1: computeEllipseExitHitT computes exact t in [0,1] for 0 and 180 deg crossings (0.5466ms) |
| ✔ | ATC-06B-R2: circle_clip clamps and recycles projectiles with 1.045x margin on ellipse boundary (0.7474ms) |
| ✔ | ATC-06B-R2B: pre-scaled isoEllipseRadiusTiles is NOT double-scaled by 1.045x (0.189ms) |
| ✔ | ATC-06B-R3: world_range preserves fixed weapon range and % bonus scaling (0.1457ms) |
| ✔ | ATC-06B-R4: computeIsoEllipseRadiiFromArena and scaleIsoEllipseRadii stay consistent (0.129ms) |
| ✔ | ATC-06B-WS-01: pure W/S movement with opposite-quadrant aim recycles projectiles cleanly (3.0255ms) |