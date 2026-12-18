## Testrapportage — War of Five Rifts
- **Status:** ✅ Geslaagd
- **Overzicht:** `tests 24`
- **Duur:** `duration_ms 892.2377`
### Alle testresultaten
| Status | Testcase |
| --- | --- |
| ✔ | ATC-04-01: screenToWorld aim vector is unit-length and tracks pointer world position (1.0021ms) |
| ✔ | ATC-04-02: primary weapon enforces fire cooldown with clamped delta (0.424ms) |
| ✔ | ATC-04-03: ObjectPool reuses slots, respects capacity, and recycles expired/out-of-bounds projectiles (0.3244ms) |
| ✔ | ATC-05-01: EnemyWaveSystem spawns runner and skirmisher archetypes within pool bounds (1.1442ms) |
| ✔ | ATC-05-02: skirmisher fires pooled enemy projectiles that recycle on expiry or arena exit (1.1744ms) |
| ✔ | ATC-05-03: ground-plane hitbox collisions damage enemies and player with invulnerability window (0.7224ms) |
| ✔ | ATC-05-05: swept segment-vs-ellipse ground hitbox catches fast projectiles without tunneling (0.2128ms) |
| ✔ | ATC-02-01: 2:1 isometric projection and inverse roundtrip (0.6295ms) |
| ✔ | ATC-02-02: arena boundary clamping and screen bounds (0.6036ms) |
| ✔ | ATC-03-01: 8-direction WASD vector has unit length and isometric axis alignment (1.222ms) |
| ✔ | ATC-03-02: opposing inputs cancel out and movement clamps to arena with ground hitbox (0.1458ms) |
| ✔ | ATC-03-03: diagonal clamping, idle facingWorld preservation, and deltaMs clamping (0.1399ms) |
| ✔ | ATC-06-01: ObjectPool reuses slots, tracks telemetry, and handles exhaustion safely (0.6454ms) |
| ✔ | ATC-06-02: PoolConfig provides >=512 enemy projectile capacity and supports overrides (0.1154ms) |
| ✔ | ATC-07-01: Projectile visual palettes distinguish player vs enemy factions with pixelArt enabled (0.5021ms) |
| ✔ | ATC-07-02: Frame descriptors and lifetime fade alpha remain deterministic (0.1371ms) |
| ✔ | ATC-07-03: drawProjectileWithGlow skips invisible entities and draws glow + core otherwise (0.2447ms) |
| ✔ | ATC-02B2-01: Circular fog-of-war metrics and radial alpha falloff (1.8462ms) |
| ✔ | ATC-02C-01: Fog states track visible, explored, and unexplored tiles (0.6481ms) |
| ✔ | ATC-02C2-01: Entity fog visibility hides out-of-sight enemies and orders z-axis depth (0.6295ms) |
| ✔ | ATC-02C2-02: ArenaScene wires fog overlay depth, hides out-of-sight enemies, and orders z-depth (1.7158ms) |
| ✔ | ATC-06B-01: computeEffectiveWeaponRangeTiles aligns with sight radius and applies % bonus (0.5138ms) |
| ✔ | ATC-06B-02: Projectiles recycle exactly at maxRangeTiles without exceeding range (0.4693ms) |
| ✔ | ATC-06B-03: Moving with or away from bullets recycles them at the blue circle radius (0.1607ms) |