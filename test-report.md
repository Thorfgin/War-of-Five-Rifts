## Testrapportage — War of Five Rifts
- **Status:** ✅ Geslaagd
- **Overzicht:** `tests 65`
- **Duur:** `duration_ms 841.7217`
### Alle testresultaten
| Status | Testcase |
| --- | --- |
| ✔ | ATC-02C2-03: enemies outside sight radius or in fog are excluded or faded by filterEnemiesForFogRender (2.0045ms) |
| ✔ | ATC-SCENE-LOOP-01: continuous wave spawning, pool cap, camera follow, and W->S aim sync (16.1601ms) |
| ✔ | ATC-08B-01..04: ground-plane overlap, i-frames, knockback, game-over and restart (1.0107ms) |
| ✔ | ATC-04-01: screenToWorld aim vector is unit-length and tracks pointer world position (0.9476ms) |
| ✔ | ATC-04-02: primary weapon enforces fire cooldown with clamped delta (0.409ms) |
| ✔ | ATC-04-03: ObjectPool reuses slots, respects capacity, and recycles expired/out-of-bounds projectiles (0.3481ms) |
| ✔ | ATC-06B-DIAG-WA-SD-01: W+A <> S+D diagonal movement does not let projectiles escape FoW ellipse (2.6676ms) |
| ✔ | ATC-AIM-DIAG-01: resolvePointerWorldFromCamera uses getWorldPoint after camera scroll (0.9933ms) |
| ✔ | ATC-AIM-DIAG-02: computeStableAimTargetWorld preserves fallback direction when cursor coincides with player (0.1749ms) |
| ✔ | ATC-05-01: EnemyWaveSystem spawns runner and skirmisher archetypes within pool bounds (0.9443ms) |
| ✔ | ATC-05-02: skirmisher fires pooled enemy projectiles that recycle on expiry or arena exit (1.1984ms) |
| ✔ | ATC-05-03: ground-plane hitbox collisions damage enemies and player with invulnerability window (0.6892ms) |
| ✔ | ATC-05-05: swept segment-vs-ellipse ground hitbox catches fast projectiles without tunneling (0.2806ms) |
| ✔ | ATC-09-01..03: runner chaser AI, skirmisher radial spread, invalid arena & pool exhaustion (1.441ms) |
| ✔ | skirmisher cooldown expiry couples into radial pattern using config count (0.1983ms) |
| ✔ | skirmisher respects attack range before firing radial pattern (0.7806ms) |
| ✔ | computeFogEntityAlpha distinguishes shallow vs deep FoW edge enemies (0.6119ms) |
| ✔ | EnemyRenderer darkens deeper FoW enemy more strongly than shallow FoW enemy (0.5089ms) |
| ✔ | ATC-06B-FAN-01: sweeping LMB aim in a half-circle keeps projectiles within sight ellipse and maxRangeTiles (2.9602ms) |
| ✔ | ATC-FOG-VIS-01: filters out enemies and enemy shots outside circular FoW (0.5167ms) |
| ✔ | T-09B: formats damage (-x), heal (+x), shield reload (+x) and colors accurately (1.2521ms) |
| ✔ | T-09B: spawns pooled popup and splash at target worldPos, decays to pool, and resets cleanly (0.4644ms) |
| ✔ | T-09B: supports dynamic splash color override and kill-splash radius (0.1204ms) |
| ✔ | T-09B: kill-splash uses larger radius, longer lifetime, and isKill flag (0.1213ms) |
| ✔ | ATC-06B-ISO-CLIP-01: projectiles never stay outside rotated 2:1 FoW ellipse in any direction (5.112ms) |
| ✔ | ATC-06B-ISO-INTERSECT-01: swept intersection clips exits and recycles outside projectiles (1.4214ms) |
| ✔ | ATC-02-01: 2:1 isometric projection and inverse roundtrip (0.5866ms) |
| ✔ | ATC-02-02: arena boundary clamping and screen bounds (0.5866ms) |
| ✔ | T-10 Level-Up: 3 upgrade options apply exact damage, move speed, and heal 100% (0.6158ms) |
| ✔ | T-10B: tracks cumulative bonus % and historical upgrade log cleanly (0.1747ms) |
| ✔ | ATC-03-01: 8-direction WASD vector has unit length and isometric axis alignment (1.2042ms) |
| ✔ | ATC-03-02: opposing inputs cancel out and movement clamps to arena with ground hitbox (0.1303ms) |
| ✔ | ATC-03-03: diagonal clamping, idle facingWorld preservation, and deltaMs clamping (0.1269ms) |
| ✔ | T-09C (REQ-14): computes cull distance and filters offscreen entities on 128x128 (0.6361ms) |
| ✔ | T-09C (REQ-14): clamps spawn positions within 128x128 bounds and player buffer (0.1888ms) |
| ✔ | T-09C (REQ-14): computes direction arrows and normalized minimap points (0.2042ms) |
| ✔ | T-10B (REQ-11): builds normalized HUD view model with HP/XP ratios and timer (0.6235ms) |
| ✔ | T-12: exposes waveCountdownLabel for top-right wave counter (0.1165ms) |
| ✔ | ATC-06-01: ObjectPool reuses slots, tracks telemetry, and handles exhaustion safely (0.5762ms) |
| ✔ | ATC-06-02: PoolConfig provides >=512 enemy projectile capacity and supports overrides (0.1271ms) |
| ✔ | ATC-06B-FADE-01: player and enemy projectiles fade out near end of lifetime and recycle cleanly (2.8761ms) |
| ✔ | ATC-07-01: Projectile visual palettes distinguish player vs enemy factions with pixelArt enabled (0.5554ms) |
| ✔ | ATC-07-02: Frame descriptors and lifetime fade alpha remain deterministic (0.1451ms) |
| ✔ | ATC-07-03: drawProjectileWithGlow skips invisible entities and draws glow + core otherwise (0.2435ms) |
| ✔ | ATC-07-04: ProjectileRenderer works with minimal GraphicsLike mock without fillCircle/strokeCircle (12.0973ms) |
| ✔ | ATC-02-03: IsoArenaRenderer initializes and reuses graphics cleanly (1.5569ms) |
| ✔ | ATC-02-04: Bootstrap config preserves pixelArt: true and roundPixels: true (0.182ms) |
| ✔ | ATC-02B-01: 128x128 arena enforces bounded view and viewport-culling (1.3261ms) |
| ✔ | ATC-02B2-01: Circular fog-of-war metrics and radial alpha falloff (0.9918ms) |
| ✔ | ATC-02C2-02: Fog overlay depth, entity visibility, and z-depth ordering contract (0.3871ms) |
| ✔ | T-10 (REQ-04): drops physical shard on kill, pulls within magnet radius, and collects on pickup (0.7395ms) |
| ✔ | ATC-08-01: seedInitialEncounter spawns near player focus ring (0.9491ms) |
| ✔ | ATC-08-02 & 03: stepSpawnDirector respects cooldown and target cap (1.0384ms) |
| ✔ | ATC-WAVE-01 & 02: wave count grows +5% (min +1) and HP grows +5% every 5 waves (0.123ms) |
| ✔ | T-11B / v1.34: computeWaveHpTier aligns with 5-wave HP scaling steps (0.084ms) |
| ✔ | ATC-08B-01..04: ground-plane overlap, i-frames, knockback, game-over and restart (1.1541ms) |
| ✔ | ATC-09-01: runner chaser AI moves toward player and skirmisher fires radial pattern within pool bounds (1.0537ms) |
| ✔ | T-11B (REQ-13): computes attack telegraphs within window and marks radial archetypes (0.5783ms) |
| ✔ | T-11B (REQ-13): SfxController safely supports mute and Node headless fallback (0.1406ms) |
| ✔ | ATC-06B-R1: computeEllipseExitHitT computes exact t in [0,1] for 0 and 180 deg crossings (0.5315ms) |
| ✔ | ATC-06B-R2: circle_clip clamps and recycles projectiles with 1.045x margin on ellipse boundary (0.7167ms) |
| ✔ | ATC-06B-R2B: pre-scaled isoEllipseRadiusTiles is NOT double-scaled by 1.045x (0.182ms) |
| ✔ | ATC-06B-R3: world_range preserves fixed weapon range and % bonus scaling (0.1572ms) |
| ✔ | ATC-06B-R4: computeIsoEllipseRadiiFromArena and scaleIsoEllipseRadii stay consistent (0.1007ms) |
| ✔ | ATC-06B-WS-01: pure W/S movement with opposite-quadrant aim recycles projectiles cleanly (3.125ms) |