## Testrapportage — War of Five Rifts
- **Status:** ✅ Geslaagd
- **Overzicht:** `tests 25`
- **Duur:** `duration_ms 875.9447`
### Alle testresultaten
| Status | Testcase |
| --- | --- |
| ✔ | ATC-04-01: screenToWorld aim vector is unit-length and tracks pointer world position (0.9556ms) |
| ✔ | ATC-04-02: primary weapon enforces fire cooldown with clamped delta (0.4056ms) |
| ✔ | ATC-04-03: ObjectPool reuses slots, respects capacity, and recycles expired/out-of-bounds projectiles (0.3011ms) |
| ✔ | ATC-05-01: EnemyWaveSystem spawns runner and skirmisher archetypes within pool bounds (0.9625ms) |
| ✔ | ATC-05-02: skirmisher fires pooled enemy projectiles that recycle on expiry or arena exit (1.1902ms) |
| ✔ | ATC-05-03: ground-plane hitbox collisions damage enemies and player with invulnerability window (0.661ms) |
| ✔ | ATC-05-05: swept segment-vs-ellipse ground hitbox catches fast projectiles without tunneling (0.216ms) |
| ✔ | ATC-02-01: 2:1 isometric projection and inverse roundtrip (0.6156ms) |
| ✔ | ATC-02-02: arena boundary clamping and screen bounds (0.6313ms) |
| ✔ | ATC-03-01: 8-direction WASD vector has unit length and isometric axis alignment (1.1782ms) |
| ✔ | ATC-03-02: opposing inputs cancel out and movement clamps to arena with ground hitbox (0.1465ms) |
| ✔ | ATC-03-03: diagonal clamping, idle facingWorld preservation, and deltaMs clamping (0.1336ms) |
| ✔ | ATC-06-01: ObjectPool reuses slots, tracks telemetry, and handles exhaustion safely (0.6542ms) |
| ✔ | ATC-06-02: PoolConfig provides >=512 enemy projectile capacity and supports overrides (0.1134ms) |
| ✔ | ATC-07-01: Projectile visual palettes distinguish player vs enemy factions with pixelArt enabled (0.5121ms) |
| ✔ | ATC-07-02: Frame descriptors and lifetime fade alpha remain deterministic (0.1351ms) |
| ✔ | ATC-07-03: drawProjectileWithGlow skips invisible entities and draws glow + core otherwise (0.235ms) |
| ✔ | ATC-02B2-01: Circular fog-of-war metrics and radial alpha falloff (2.0889ms) |
| ✔ | ATC-02C-01: Fog states track visible, explored, and unexplored tiles (0.6969ms) |
| ✔ | ATC-02C2-01: Entity fog visibility hides out-of-sight enemies and orders z-axis depth (0.4394ms) |
| ✔ | ATC-02C2-02: ArenaScene wires fog overlay depth, hides out-of-sight enemies, and orders z-depth (1.5742ms) |
| ✔ | ATC-06B-R1: computeEllipseExitHitT computes exact t in [0,1] for 0 and 180 deg crossings (0.5626ms) |
| ✔ | ATC-06B-R2: circle_clip recycles projectiles when crossing the rendered screen ellipse (0.5586ms) |
| ✔ | ATC-06B-R3: world_range preserves fixed weapon range and % bonus scaling (0.1678ms) |
| ✔ | ATC-06B-R4: computeIsoEllipseRadiiFromArena and isOutsideScreenRangeEllipse stay consistent (0.0835ms) |