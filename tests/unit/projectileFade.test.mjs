import test from 'node:test';
import assert from 'node:assert/strict';
import { createArenaConfig } from '../../.test-build/src/config/arenaConfig.js';
import { createEnemyConfig } from '../../.test-build/src/config/enemyConfig.js';
import { createMovementConfig } from '../../.test-build/src/config/movementConfig.js';
import { createWeaponConfig } from '../../.test-build/src/config/weaponConfig.js';
import {
  createPrimaryWeaponState,
  stepPrimaryWeapon,
  stepProjectiles
} from '../../.test-build/src/gameplay/primaryWeapon.js';
import {
  createEnemyWaveSystemState,
  spawnEnemy,
  stepEnemies,
  stepEnemyProjectiles
} from '../../.test-build/src/gameplay/enemySystem.js';
import { ProjectileRenderer } from '../../.test-build/src/render/ProjectileRenderer.js';
import { EnemyRenderer } from '../../.test-build/src/render/EnemyRenderer.js';
import { computeLifetimeFadeAlpha } from '../../.test-build/src/render/ProjectileVisualAtlas.js';

test('ATC-06B-FADE-01: player and enemy projectiles fade out near end of lifetime and recycle cleanly', () => {
  const arenaCfg = createArenaConfig({ cols: 64, rows: 32 });
  const moveCfg = createMovementConfig({ maxDeltaSeconds: 0.05 });
  const weaponCfg = createWeaponConfig({
    fireCooldownSeconds: 0.01,
    projectileSpeedWorldPerSec: 10,
    projectileLifetimeSeconds: 0.4,
    poolCapacity: 8
  });

  const weapon = createPrimaryWeaponState(weaponCfg);
  assert.equal(
    stepPrimaryWeapon(weapon, { x: 20, y: 16 }, { x: 30, y: 16 }, true, 0.05, weaponCfg, moveCfg),
    true
  );

  // Advance in clamped steps until inside the 25% fade window while still active
  for (let i = 0; i < 7; i++) {
    stepProjectiles(weapon.pool, 0.05, arenaCfg, moveCfg);
  }
  const activeShots = weapon.pool.getAllItems().filter((p) => p.active);
  assert.equal(
    activeShots.length,
    1,
    `expected 1 active projectile in fade window, got ${activeShots.length}`
  );

  const shot = activeShots[0];
  const fade = computeLifetimeFadeAlpha(shot.remainingLifeSeconds, shot.maxLifetimeSeconds);
  assert.ok(
    fade < 1 && fade >= 0.15,
    `expected fade in [0.15, 1), got ${fade} (rem=${shot.remainingLifeSeconds}, max=${shot.maxLifetimeSeconds})`
  );

  const fillCalls = [];
  const pRenderer = new ProjectileRenderer(
    {
      clear() {},
      lineStyle() {},
      fillStyle(_c, a) { fillCalls.push(a); },
      fillPoints() {},
      strokePoints() {},
      setDepth() {}
    },
    arenaCfg,
    weaponCfg
  );
  pRenderer.render(weapon.pool.getAllItems());
  assert.ok(fillCalls.some((a) => typeof a === 'number' && a < 0.95));

  // Final step recycles expired projectile strictly on boundary
  stepProjectiles(weapon.pool, 0.05, arenaCfg, moveCfg);
  const leftover = weapon.pool
    .getAllItems()
    .filter((p) => p.active)
    .map((p) => ({ rem: p.remainingLifeSeconds, dist: p.traveledDistanceTiles, maxRange: p.maxRangeTiles }));
  assert.equal(
    weapon.pool.getActiveCount(),
    0,
    `expected pooled projectile to recycle after lifetime expiry; leftover=${JSON.stringify(leftover)}`
  );

  // Enemy projectile lifetime & renderer fade
  const enemyCfg = createEnemyConfig({
    skirmisherAttackCooldownSeconds: 0.05,
    enemyProjectileSpeedWorldPerSec: 10,
    enemyProjectileLifetimeSeconds: 0.18
  });
  const wave = createEnemyWaveSystemState(enemyCfg);
  const skirmisher = spawnEnemy(wave, 'skirmisher', { x: 30, y: 16 }, arenaCfg, enemyCfg);
  assert.ok(skirmisher);
  skirmisher.attackCooldownRemainingSeconds = 0;
  stepEnemies(wave, { x: 20, y: 16 }, 0.05, arenaCfg, enemyCfg, moveCfg);
  assert.equal(wave.enemyProjectilePool.getActiveCount(), enemyCfg.radialProjectileCount);

  for (let i = 0; i < 3; i++) {
    stepEnemyProjectiles(wave.enemyProjectilePool, 0.05, arenaCfg, moveCfg);
  }
  const eAlphas = [];
  const eRenderer = new EnemyRenderer(
    {
      clear() {},
      lineStyle() {},
      fillStyle(_c, a) { eAlphas.push(a); },
      fillCircle() {},
      strokeCircle() {},
      fillPoints() {},
      strokePoints() {}
    },
    arenaCfg,
    enemyCfg
  );
  const activeEnemyShots = wave.enemyProjectilePool.getAllItems().filter((p) => p.active);
  assert.equal(activeEnemyShots.length, enemyCfg.radialProjectileCount, `expected ${enemyCfg.radialProjectileCount} active enemy shots, got ${activeEnemyShots.length}`);
  const eFade = computeLifetimeFadeAlpha(
    activeEnemyShots[0].remainingLifeSeconds,
    activeEnemyShots[0].maxLifeSeconds
  );
  assert.ok(
    eFade < 1 && eFade >= 0.15,
    `expected enemy fade in [0.15, 1), got ${eFade} (rem=${activeEnemyShots[0].remainingLifeSeconds}, max=${activeEnemyShots[0].maxLifeSeconds})`
  );
  eRenderer.render([], wave.enemyProjectilePool.getAllItems());
  assert.ok(eAlphas.some((a) => typeof a === 'number' && a < 1));

  stepEnemyProjectiles(wave.enemyProjectilePool, 0.05, arenaCfg, moveCfg);
  assert.equal(wave.enemyProjectilePool.getActiveCount(), 0);
});
