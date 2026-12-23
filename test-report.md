## Testrapportage — War of Five Rifts
- **Status:** ✅ Geslaagd
- **Overzicht:** `tests 63`
- **Duur:** `duration_ms 642.3164`
### Alle testresultaten
| Status | Testcase |
| --- | --- |
| ✔ | ATC-T-02-08: enemies outside sight radius or in fog are excluded or faded by filterEnemiesForFogRender (1.9982ms) |
| ✔ | ATC-T-02-09: continuous wave spawning, pool cap, camera follow, and W->S aim sync (17.1484ms) |
| ✔ | ATC-T-08-05: ground-plane overlap, i-frames, knockback, game-over and restart (1.1308ms) |
| ✔ | ATC-T-04-01: screenToWorld aim vector is unit-length and tracks pointer world position (1.0947ms) |
| ✔ | ATC-T-04-02: primary weapon enforces fire cooldown with clamped delta (0.9591ms) |
| ✔ | ATC-T-04-03: ObjectPool reuses slots, respects capacity, and recycles expired/out-of-bounds projectiles (0.7248ms) |
| ✔ | ATC-T-06-10: W+A <> S+D diagonal movement does not let projectiles escape FoW ellipse (2.9141ms) |
| ✔ | ATC-T-02-10: resolvePointerWorldFromCamera uses getWorldPoint after camera scroll (0.9809ms) |
| ✔ | ATC-T-02-11: computeStableAimTargetWorld preserves fallback direction when cursor coincides with player (0.1672ms) |
| ✔ | ATC-T-05-01: EnemyWaveSystem spawns runner and skirmisher archetypes within pool bounds (1.0741ms) |
| ✔ | ATC-T-05-02: skirmisher fires pooled enemy projectiles that recycle on expiry or arena exit (1.272ms) |
| ✔ | ATC-T-05-03: ground-plane hitbox collisions damage enemies and player with invulnerability window (0.7095ms) |
| ✔ | ATC-T-05-04: swept segment-vs-ellipse ground hitbox catches fast projectiles without tunneling (0.3291ms) |
| ✔ | ATC-T-09-01: runner chaser AI, skirmisher radial spread, invalid arena & pool exhaustion (1.4118ms) |
| ✔ | ATC-T-09-02: skirmisher cooldown expiry couples into radial pattern using config count (0.6496ms) |
| ✔ | ATC-T-09-03: skirmisher respects attack range before firing radial pattern (0.1902ms) |
| ✔ | ATC-T-09-04: computeFogEntityAlpha distinguishes shallow vs deep FoW edge enemies (0.5921ms) |
| ✔ | ATC-T-09-05: EnemyRenderer darkens deeper FoW enemy more strongly than shallow FoW enemy (0.5037ms) |
| ✔ | ATC-T-06-11: sweeping LMB aim in a half-circle keeps projectiles within sight ellipse and maxRangeTiles (2.7516ms) |
| ✔ | ATC-T-02-12: filters out enemies and enemy shots outside circular FoW (0.522ms) |
| ✔ | ATC-T-09-06: formats damage (-x), heal (+x), shield reload (+x) and colors accurately (1.3859ms) |
| ✔ | ATC-T-09-07: spawns pooled popup and splash at target worldPos, decays to pool, and resets cleanly (0.4769ms) |
| ✔ | ATC-T-09-08: supports dynamic splash color override and kill-splash radius (0.1296ms) |
| ✔ | ATC-T-09-09: kill-splash uses larger radius, longer lifetime, and isKill flag (0.1337ms) |
| ✔ | ATC-T-06-08: projectiles never stay outside rotated 2:1 FoW ellipse in any direction (4.7845ms) |
| ✔ | ATC-T-06-09: swept intersection clips exits and recycles outside projectiles (1.4983ms) |
| ✔ | ATC-T-02-01: 2:1 isometric projection and inverse roundtrip (0.6217ms) |
| ✔ | ATC-T-02-02: arena boundary clamping and screen bounds (0.5761ms) |
| ✔ | ATC-T-10B-01: 3 upgrade options apply exact damage, move speed, and heal 100% (0.6105ms) |
| ✔ | ATC-T-10B-02: tracks cumulative bonus % and historical upgrade log cleanly (0.1792ms) |
| ✔ | ATC-T-03-01: 8-direction WASD vector has unit length and isometric axis alignment (1.9285ms) |
| ✔ | ATC-T-03-02: opposing inputs cancel out and movement clamps to arena with ground hitbox (0.2702ms) |
| ✔ | ATC-T-03-03: diagonal clamping, idle facingWorld preservation, and deltaMs clamping (0.2379ms) |
| ✔ | ATC-T-09-10: computes cull distance and filters offscreen entities on 128x128 (0.5443ms) |
| ✔ | ATC-T-09-11: clamps spawn positions within 128x128 bounds and player buffer (0.1813ms) |
| ✔ | ATC-T-09-12: computes direction arrows and normalized minimap points (0.2232ms) |
| ✔ | ATC-T-10C-01: builds normalized HUD view model with HP/XP ratios and timer (0.6213ms) |
| ✔ | ATC-T-10C-02: exposes waveCountdownLabel for top-right wave counter (0.1204ms) |
| ✔ | ATC-T-06-01: ObjectPool reuses slots, tracks telemetry, and handles exhaustion safely (0.7788ms) |
| ✔ | ATC-T-06-02: PoolConfig provides >=512 enemy projectile capacity and supports overrides (0.1315ms) |
| ✔ | ATC-T-06-13: player and enemy projectiles fade out near end of lifetime and recycle cleanly (3.7892ms) |
| ✔ | ATC-T-07-01: Projectile visual palettes distinguish player vs enemy factions with pixelArt enabled (0.582ms) |
| ✔ | ATC-T-07-02: Frame descriptors and lifetime fade alpha remain deterministic (0.1619ms) |
| ✔ | ATC-T-07-03: drawProjectileWithGlow skips invisible entities and draws glow + core otherwise (0.2625ms) |
| ✔ | ATC-T-07-04: ProjectileRenderer works with minimal GraphicsLike mock without fillCircle/strokeCircle (6.214ms) |
| ✔ | ATC-T-02-03: IsoArenaRenderer initializes and reuses graphics cleanly (1.4934ms) |
| ✔ | ATC-T-02-04: Bootstrap config preserves pixelArt: true and roundPixels: true (0.1917ms) |
| ✔ | ATC-T-02-05: 128x128 arena enforces bounded view and viewport-culling (1.4385ms) |
| ✔ | ATC-T-02-06: Circular fog-of-war metrics and radial alpha falloff (1.1505ms) |
| ✔ | ATC-T-02-07: Fog overlay depth, entity visibility, and z-depth ordering contract (0.4476ms) |
| ✔ | ATC-T-10-01: drops physical shard on kill, pulls within magnet radius, and collects on pickup (0.6538ms) |
| ✔ | ATC-T-08-01: seedInitialEncounter spawns near player focus ring (0.9902ms) |
| ✔ | ATC-T-08-02: stepSpawnDirector respects cooldown and target cap (1.0054ms) |
| ✔ | ATC-T-08-03: wave count grows +5% (min +1) and HP grows +5% every 5 waves (0.1168ms) |
| ✔ | ATC-T-08-04: computeWaveHpTier aligns with 5-wave HP scaling steps (0.0834ms) |
| ✔ | ATC-T-11-01: computes attack telegraphs within window and marks radial archetypes (0.604ms) |
| ✔ | ATC-T-11-02: SfxController safely supports mute and Node headless fallback (0.1409ms) |
| ✔ | ATC-T-06-03: computeEllipseExitHitT computes exact t in [0,1] for 0 and 180 deg crossings (0.5837ms) |
| ✔ | ATC-T-06-04: circle_clip clamps and recycles projectiles with 1.045x margin on ellipse boundary (0.743ms) |
| ✔ | ATC-T-06-05: pre-scaled isoEllipseRadiusTiles is NOT double-scaled by 1.045x (0.1782ms) |
| ✔ | ATC-T-06-06: world_range preserves fixed weapon range and % bonus scaling (0.1577ms) |
| ✔ | ATC-T-06-07: computeIsoEllipseRadiiFromArena and scaleIsoEllipseRadii stay consistent (0.1157ms) |
| ✔ | ATC-T-06-12: pure W/S movement with opposite-quadrant aim recycles projectiles cleanly (3.2613ms) |