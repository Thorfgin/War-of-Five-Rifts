## Testrapportage — War of Five Rifts
- **Status:** ✅ Geslaagd
- **Overzicht:** `tests 41`
- **Duur:** `duration_ms 558.6623`
### Alle testresultaten
| Status | Testcase |
| --- | --- |
| ✔ | ATC-02C2-03: enemies outside sight radius or in fog are excluded or faded by filterEnemiesForFogRender (2.0842ms) |
| ✔ | ATC-SCENE-LOOP-01: continuous wave spawning, pool cap, camera follow, and W->S aim sync (15.1226ms) |
| ✔ | ATC-04-01: screenToWorld aim vector is unit-length and tracks pointer world position (0.9777ms) |
| ✔ | ATC-04-02: primary weapon enforces fire cooldown with clamped delta (0.4518ms) |
| ✔ | ATC-04-03: ObjectPool reuses slots, respects capacity, and recycles expired/out-of-bounds projectiles (0.3656ms) |
| ✔ | ATC-06B-DIAG-WA-SD-01: W+A <> S+D diagonal movement does not let projectiles escape FoW ellipse (2.7647ms) |
| ✔ | ATC-AIM-DIAG-01: resolvePointerWorldFromCamera uses getWorldPoint after camera scroll (0.8797ms) |
| ✔ | ATC-AIM-DIAG-02: computeStableAimTargetWorld preserves fallback direction when cursor coincides with player (0.1522ms) |
| ✔ | ATC-05-01: EnemyWaveSystem spawns runner and skirmisher archetypes within pool bounds (0.9913ms) |
| ✔ | ATC-05-02: skirmisher fires pooled enemy projectiles that recycle on expiry or arena exit (1.1888ms) |
| ✔ | ATC-05-03: ground-plane hitbox collisions damage enemies and player with invulnerability window (0.6919ms) |
| ✔ | ATC-05-05: swept segment-vs-ellipse ground hitbox catches fast projectiles without tunneling (0.2404ms) |
| ✔ | computeFogEntityAlpha fades monotonically across the fog edge without abrupt pop (0.561ms) |
| ✔ | EnemyRenderer respects 0.01 cull threshold during fog fade (0.4344ms) |
| ✔ | ATC-06B-FAN-01: sweeping LMB aim in a half-circle keeps projectiles within sight ellipse and maxRangeTiles (2.8939ms) |
| ✔ | ATC-FOG-VIS-01: filters out enemies and enemy shots outside circular FoW (0.5312ms) |
| ✔ | ATC-06B-ISO-CLIP-01: projectiles never stay outside rotated 2:1 FoW ellipse in any direction (4.7057ms) |
| ✔ | ATC-06B-ISO-INTERSECT-01: swept intersection clips exits and recycles outside projectiles (1.4767ms) |
| ✔ | ATC-02-01: 2:1 isometric projection and inverse roundtrip (0.6298ms) |
| ✔ | ATC-02-02: arena boundary clamping and screen bounds (0.607ms) |
| ✔ | ATC-03-01: 8-direction WASD vector has unit length and isometric axis alignment (1.176ms) |
| ✔ | ATC-03-02: opposing inputs cancel out and movement clamps to arena with ground hitbox (0.1373ms) |
| ✔ | ATC-03-03: diagonal clamping, idle facingWorld preservation, and deltaMs clamping (0.1296ms) |
| ✔ | ATC-06-01: ObjectPool reuses slots, tracks telemetry, and handles exhaustion safely (0.649ms) |
| ✔ | ATC-06-02: PoolConfig provides >=512 enemy projectile capacity and supports overrides (0.1116ms) |
| ✔ | ATC-06B-FADE-01: player and enemy projectiles fade out near end of lifetime and recycle cleanly (2.7511ms) |
| ✔ | ATC-07-01: Projectile visual palettes distinguish player vs enemy factions with pixelArt enabled (0.5473ms) |
| ✔ | ATC-07-02: Frame descriptors and lifetime fade alpha remain deterministic (0.1556ms) |
| ✔ | ATC-07-03: drawProjectileWithGlow skips invisible entities and draws glow + core otherwise (0.2609ms) |
| ✔ | ATC-07-04: ProjectileRenderer works with minimal GraphicsLike mock without fillCircle/strokeCircle (8.2324ms) |
| ✔ | ATC-02-03: IsoArenaRenderer initializes and reuses graphics cleanly (1.489ms) |
| ✔ | ATC-02-04: Bootstrap config preserves pixelArt: true and roundPixels: true (0.1935ms) |
| ✔ | ATC-02B-01: 128x128 arena enforces bounded view and viewport-culling (1.2691ms) |
| ✔ | ATC-02B2-01: Circular fog-of-war metrics and radial alpha falloff (0.9658ms) |
| ✔ | ATC-02C2-02: Fog overlay depth, entity visibility, and z-depth ordering contract (0.3889ms) |
| ✔ | ATC-06B-R1: computeEllipseExitHitT computes exact t in [0,1] for 0 and 180 deg crossings (0.525ms) |
| ✔ | ATC-06B-R2: circle_clip clamps and recycles projectiles with 1.045x margin on ellipse boundary (0.6943ms) |
| ✔ | ATC-06B-R2B: pre-scaled isoEllipseRadiusTiles is NOT double-scaled by 1.045x (0.1724ms) |
| ✔ | ATC-06B-R3: world_range preserves fixed weapon range and % bonus scaling (0.1418ms) |
| ✔ | ATC-06B-R4: computeIsoEllipseRadiiFromArena and scaleIsoEllipseRadii stay consistent (0.1101ms) |
| ✔ | ATC-06B-WS-01: pure W/S movement with opposite-quadrant aim recycles projectiles cleanly (2.9908ms) |