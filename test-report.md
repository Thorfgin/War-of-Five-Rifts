## Testrapportage — War of Five Rifts
- **Status:** ✅ Geslaagd
- **Overzicht:** `tests 16`
- **Duur:** `duration_ms 227.736`
### Alle testresultaten
| Status | Testcase |
| --- | --- |
| ✔ | ATC-04-01: screenToWorld aim vector is unit-length and tracks pointer world position (0.9529ms) |
| ✔ | ATC-04-02: primary weapon enforces fire cooldown with clamped delta (0.3902ms) |
| ✔ | ATC-04-03: ObjectPool reuses slots, respects capacity, and recycles expired/out-of-bounds projectiles (0.2264ms) |
| ✔ | ATC-05-01: EnemyWaveSystem spawns runner and skirmisher archetypes within pool bounds (0.9949ms) |
| ✔ | ATC-05-02: skirmisher fires pooled enemy projectiles that recycle on expiry or arena exit (1.1388ms) |
| ✔ | ATC-05-03: ground-plane hitbox collisions damage enemies and player with invulnerability window (0.5408ms) |
| ✔ | ATC-05-05: swept segment-vs-ellipse ground hitbox catches fast projectiles without tunneling (0.1951ms) |
| ✔ | ATC-02-01: 2:1 isometric projection and inverse roundtrip (0.6031ms) |
| ✔ | ATC-02-02: arena boundary clamping and screen bounds (0.545ms) |
| ✔ | ATC-03-01: 8-direction WASD vector has unit length and isometric axis alignment (1.1371ms) |
| ✔ | ATC-03-02: opposing inputs cancel out and movement clamps to arena with ground hitbox (0.1247ms) |
| ✔ | ATC-03-03: diagonal clamping, idle facingWorld preservation, and deltaMs clamping (0.1223ms) |
| ✔ | ATC-02B2-01: Circular fog-of-war metrics and radial alpha falloff (2.1607ms) |
| ✔ | ATC-02C-01: Fog states track visible, explored, and unexplored tiles (0.5523ms) |
| ✔ | ATC-02C2-01: Entity fog visibility hides out-of-sight enemies and orders z-axis depth (0.5248ms) |
| ✔ | ATC-02C2-02: ArenaScene wires fog overlay depth, hides out-of-sight enemies, and orders z-depth (0.8853ms) |