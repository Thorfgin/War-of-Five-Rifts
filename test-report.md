## Testrapportage — War of Five Rifts
- **Status:** ✅ Geslaagd
- **Overzicht:** `tests 53`
- **Duur:** `duration_ms 561.6423`
### Alle testresultaten
| Status | Testcase |
| --- | --- |
| ✔ | ATC-02C2-03: enemies outside sight radius or in fog are excluded or faded by filterEnemiesForFogRender (1.8655ms) |
| ✔ | ATC-SCENE-LOOP-01: continuous wave spawning, pool cap, camera follow, and W->S aim sync (16.4601ms) |
| ✔ | ATC-08B-01..04: ground-plane overlap, i-frames, knockback, game-over and restart (1.1973ms) |
| ✔ | ATC-04-01: screenToWorld aim vector is unit-length and tracks pointer world position (1.1304ms) |
| ✔ | ATC-04-02: primary weapon enforces fire cooldown with clamped delta (0.4587ms) |
| ✔ | ATC-04-03: ObjectPool reuses slots, respects capacity, and recycles expired/out-of-bounds projectiles (0.3752ms) |
| ✔ | ATC-06B-DIAG-WA-SD-01: W+A <> S+D diagonal movement does not let projectiles escape FoW ellipse (2.6521ms) |
| ✔ | ATC-AIM-DIAG-01: resolvePointerWorldFromCamera uses getWorldPoint after camera scroll (0.9143ms) |
| ✔ | ATC-AIM-DIAG-02: computeStableAimTargetWorld preserves fallback direction when cursor coincides with player (0.1492ms) |
| ✔ | ATC-05-01: EnemyWaveSystem spawns runner and skirmisher archetypes within pool bounds (0.9367ms) |
| ✔ | ATC-05-02: skirmisher fires pooled enemy projectiles that recycle on expiry or arena exit (1.182ms) |
| ✔ | ATC-05-03: ground-plane hitbox collisions damage enemies and player with invulnerability window (0.7309ms) |
| ✔ | ATC-05-05: swept segment-vs-ellipse ground hitbox catches fast projectiles without tunneling (0.3243ms) |
| ✔ | ATC-09-01..03: runner chaser AI, skirmisher radial spread, invalid arena & pool exhaustion (1.5301ms) |
| ✔ | skirmisher cooldown expiry couples into radial pattern using config count (0.2081ms) |
| ✔ | skirmisher respects attack range before firing radial pattern (0.6662ms) |
| ✔ | computeFogEntityAlpha distinguishes shallow vs deep FoW edge enemies (0.5961ms) |
| ✔ | EnemyRenderer darkens deeper FoW enemy more strongly than shallow FoW enemy (0.5336ms) |
| ✔ | ATC-06B-FAN-01: sweeping LMB aim in a half-circle keeps projectiles within sight ellipse and maxRangeTiles (2.8272ms) |
| ✔ | ATC-FOG-VIS-01: filters out enemies and enemy shots outside circular FoW (0.7862ms) |
| ✔ | T-09B: formats damage (-x), heal (+x), shield reload (+x) and colors accurately (1.0921ms) |
| ✔ | T-09B: spawns pooled popup and splash at target worldPos, decays to pool, and resets cleanly (0.5044ms) |
| ✔ | T-09B: supports dynamic splash color override and kill-splash radius (0.1404ms) |
| ✔ | T-09B: kill-splash uses larger radius, longer lifetime, and isKill flag (0.1331ms) |
| ✔ | ATC-06B-ISO-CLIP-01: projectiles never stay outside rotated 2:1 FoW ellipse in any direction (4.8658ms) |
| ✔ | ATC-06B-ISO-INTERSECT-01: swept intersection clips exits and recycles outside projectiles (1.4336ms) |
| ✔ | ATC-02-01: 2:1 isometric projection and inverse roundtrip (0.6127ms) |
| ✔ | ATC-02-02: arena boundary clamping and screen bounds (0.6705ms) |
| ✔ | ATC-03-01: 8-direction WASD vector has unit length and isometric axis alignment (1.2251ms) |
| ✔ | ATC-03-02: opposing inputs cancel out and movement clamps to arena with ground hitbox (0.1444ms) |
| ✔ | ATC-03-03: diagonal clamping, idle facingWorld preservation, and deltaMs clamping (0.1326ms) |
| ✔ | ATC-06-01: ObjectPool reuses slots, tracks telemetry, and handles exhaustion safely (0.6202ms) |
| ✔ | ATC-06-02: PoolConfig provides >=512 enemy projectile capacity and supports overrides (0.1111ms) |
| ✔ | ATC-06B-FADE-01: player and enemy projectiles fade out near end of lifetime and recycle cleanly (2.8788ms) |
| ✔ | ATC-07-01: Projectile visual palettes distinguish player vs enemy factions with pixelArt enabled (0.5236ms) |
| ✔ | ATC-07-02: Frame descriptors and lifetime fade alpha remain deterministic (0.1547ms) |
| ✔ | ATC-07-03: drawProjectileWithGlow skips invisible entities and draws glow + core otherwise (0.2576ms) |
| ✔ | ATC-07-04: ProjectileRenderer works with minimal GraphicsLike mock without fillCircle/strokeCircle (4.9771ms) |
| ✔ | ATC-02-03: IsoArenaRenderer initializes and reuses graphics cleanly (1.6343ms) |
| ✔ | ATC-02-04: Bootstrap config preserves pixelArt: true and roundPixels: true (0.2056ms) |
| ✔ | ATC-02B-01: 128x128 arena enforces bounded view and viewport-culling (1.3284ms) |
| ✔ | ATC-02B2-01: Circular fog-of-war metrics and radial alpha falloff (0.9194ms) |
| ✔ | ATC-02C2-02: Fog overlay depth, entity visibility, and z-depth ordering contract (0.3774ms) |
| ✔ | ATC-08-01: seedInitialEncounter spawns near player focus ring (1.008ms) |
| ✔ | ATC-08-02 & 03: stepSpawnDirector respects cooldown and target cap (0.9806ms) |
| ✔ | ATC-08B-01..04: ground-plane overlap, i-frames, knockback, game-over and restart (1.0605ms) |
| ✔ | ATC-09-01: runner chaser AI moves toward player and skirmisher fires radial pattern within pool bounds (1.1343ms) |
| ✔ | ATC-06B-R1: computeEllipseExitHitT computes exact t in [0,1] for 0 and 180 deg crossings (0.5157ms) |
| ✔ | ATC-06B-R2: circle_clip clamps and recycles projectiles with 1.045x margin on ellipse boundary (0.6972ms) |
| ✔ | ATC-06B-R2B: pre-scaled isoEllipseRadiusTiles is NOT double-scaled by 1.045x (0.1775ms) |
| ✔ | ATC-06B-R3: world_range preserves fixed weapon range and % bonus scaling (0.1514ms) |
| ✔ | ATC-06B-R4: computeIsoEllipseRadiiFromArena and scaleIsoEllipseRadii stay consistent (0.1082ms) |
| ✔ | ATC-06B-WS-01: pure W/S movement with opposite-quadrant aim recycles projectiles cleanly (3.2134ms) |