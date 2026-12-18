## Testrapportage — War of Five Rifts
- **Status:** ✅ Geslaagd
- **Overzicht:** `tests 16`
- **Duur:** `duration_ms 909.1504`
### Alle testresultaten
| Status | Testcase |
| --- | --- |
| ✔ | ATC-04-01: screenToWorld aim vector is unit-length and tracks pointer world position (1.0046ms) |
| ✔ | ATC-04-02: primary weapon enforces fire cooldown with clamped delta (0.3445ms) |
| ✔ | ATC-04-03: ObjectPool reuses slots, respects capacity, and recycles expired/out-of-bounds projectiles (0.2326ms) |
| ✔ | ATC-05-01: EnemyWaveSystem spawns runner and skirmisher archetypes within pool bounds (1.006ms) |
| ✔ | ATC-05-02: skirmisher fires pooled enemy projectiles that recycle on expiry or arena exit (1.2256ms) |
| ✔ | ATC-05-03: ground-plane hitbox collisions damage enemies and player with invulnerability window (0.553ms) |
| ✔ | ATC-05-05: swept segment-vs-ellipse ground hitbox catches fast projectiles without tunneling (0.2067ms) |
| ✔ | ATC-02-01: 2:1 isometric projection and inverse roundtrip (0.6314ms) |
| ✔ | ATC-02-02: arena boundary clamping and screen bounds (0.6108ms) |
| ✔ | ATC-03-01: 8-direction WASD vector has unit length and isometric axis alignment (1.1407ms) |
| ✔ | ATC-03-02: opposing inputs cancel out and movement clamps to arena with ground hitbox (0.1401ms) |
| ✔ | ATC-03-03: diagonal clamping, idle facingWorld preservation, and deltaMs clamping (0.1205ms) |
| ✔ | ATC-02B2-01: Circular fog-of-war metrics and radial alpha falloff (1.9715ms) |
| ✔ | ATC-02C-01: Fog states track visible, explored, and unexplored tiles (0.6343ms) |
| ✔ | ATC-02C2-01: Entity fog visibility hides out-of-sight enemies and orders z-axis depth (0.4354ms) |
| ✔ | ATC-02C2-02: ArenaScene wires fog overlay depth, hides out-of-sight enemies, and orders z-depth (1.8418ms) |