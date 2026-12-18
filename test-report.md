## Testrapportage — War of Five Rifts
- **Status:** ✅ Geslaagd
- **Overzicht:** `tests 33`
- **Duur:** `duration_ms 378.9945`
### Alle testresultaten
| Status | Testcase |
| --- | --- |
| ✔ | ATC-02C2-03: enemies outside sight radius or in fog are excluded or faded by filterEnemiesForFogRender (2.0845ms) |
| ✔ | ATC-SCENE-LOOP-01: continuous wave spawning, pool cap, camera follow, and W->S aim sync (14.9879ms) |
| ✔ | ATC-04-01: screenToWorld aim vector is unit-length and tracks pointer world position (0.9838ms) |
| ✔ | ATC-04-02: primary weapon enforces fire cooldown with clamped delta (0.4339ms) |
| ✔ | ATC-04-03: ObjectPool reuses slots, respects capacity, and recycles expired/out-of-bounds projectiles (0.3552ms) |
| ✔ | ATC-AIM-DIAG-01: resolvePointerWorldFromCamera uses getWorldPoint after camera scroll (0.9081ms) |
| ✔ | ATC-AIM-DIAG-02: computeStableAimTargetWorld preserves fallback direction when cursor coincides with player (0.1442ms) |
| ✔ | ATC-05-01: EnemyWaveSystem spawns runner and skirmisher archetypes within pool bounds (0.9854ms) |
| ✔ | ATC-05-02: skirmisher fires pooled enemy projectiles that recycle on expiry or arena exit (1.1153ms) |
| ✔ | ATC-05-03: ground-plane hitbox collisions damage enemies and player with invulnerability window (0.6966ms) |
| ✔ | ATC-05-05: swept segment-vs-ellipse ground hitbox catches fast projectiles without tunneling (0.2291ms) |
| ✔ | ATC-06B-FAN-01: sweeping LMB aim in a half-circle keeps projectiles within sight ellipse and maxRangeTiles (3.067ms) |
| ✔ | ATC-FOG-VIS-01: filters out enemies and enemy shots outside circular FoW (0.5068ms) |
| ✔ | ATC-02-01: 2:1 isometric projection and inverse roundtrip (0.6118ms) |
| ✔ | ATC-02-02: arena boundary clamping and screen bounds (0.6161ms) |
| ✔ | ATC-03-01: 8-direction WASD vector has unit length and isometric axis alignment (1.1552ms) |
| ✔ | ATC-03-02: opposing inputs cancel out and movement clamps to arena with ground hitbox (0.1755ms) |
| ✔ | ATC-03-03: diagonal clamping, idle facingWorld preservation, and deltaMs clamping (0.1499ms) |
| ✔ | ATC-06-01: ObjectPool reuses slots, tracks telemetry, and handles exhaustion safely (0.7293ms) |
| ✔ | ATC-06-02: PoolConfig provides >=512 enemy projectile capacity and supports overrides (0.1105ms) |
| ✔ | ATC-07-01: Projectile visual palettes distinguish player vs enemy factions with pixelArt enabled (0.6516ms) |
| ✔ | ATC-07-02: Frame descriptors and lifetime fade alpha remain deterministic (0.1444ms) |
| ✔ | ATC-07-03: drawProjectileWithGlow skips invisible entities and draws glow + core otherwise (0.2335ms) |
| ✔ | ATC-02-03: IsoArenaRenderer initializes and reuses graphics cleanly (1.5113ms) |
| ✔ | ATC-02-04: Bootstrap config preserves pixelArt: true and roundPixels: true (0.1682ms) |
| ✔ | ATC-02B-01: 128x128 arena enforces bounded view and viewport-culling (1.2315ms) |
| ✔ | ATC-02B2-01: Circular fog-of-war metrics and radial alpha falloff (0.9907ms) |
| ✔ | ATC-02C2-02: Fog overlay depth, entity visibility, and z-depth ordering contract (0.3834ms) |
| ✔ | ATC-06B-R1: computeEllipseExitHitT computes exact t in [0,1] for 0 and 180 deg crossings (0.5029ms) |
| ✔ | ATC-06B-R2: circle_clip clamps and recycles projectiles with 1.045x margin on ellipse boundary (0.6654ms) |
| ✔ | ATC-06B-R2B: pre-scaled isoEllipseRadiusTiles is NOT double-scaled by 1.045x (0.1626ms) |
| ✔ | ATC-06B-R3: world_range preserves fixed weapon range and % bonus scaling (0.1295ms) |
| ✔ | ATC-06B-R4: computeIsoEllipseRadiiFromArena and scaleIsoEllipseRadii stay consistent (0.0976ms) |