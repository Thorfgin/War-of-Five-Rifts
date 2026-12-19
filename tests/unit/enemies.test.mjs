import test from 'node:test';
import assert from 'node:assert/strict';
import { createArenaConfig } from '../../.test-build/src/config/arenaConfig.js';
import { createEnemyConfig } from '../../.test-build/src/config/enemyConfig.js';
import { createMovementConfig } from '../../.test-build/src/config/movementConfig.js';
import { createWeaponConfig } from '../../.test-build/src/config/weaponConfig.js';
import {
  createInitialMovementState,
  stepMovementState
} from '../../.test-build/src/gameplay/isometricMovement.js';
import {
  createPrimaryWeaponState,
  stepPrimaryWeapon,
  stepProjectiles
} from '../../.test-build/src/gameplay/primaryWeapon.js';
import {
  createEnemyWaveSystemState,
  spawnEnemy,
  stepEnemies,
  stepEnemyProjectiles,
  resolveCombatGroundCollisions
} from '../../.test-build/src/gameplay/enemySystem.js';
import { createCombatCollisionState } from '../../.test-build/src/gameplay/groundCollision.js';

test('ATC-05-01: EnemyWaveSystem spawns runner and skirmisher archetypes within pool bounds', () => {
  const arenaCfg = createArenaConfig({ cols: 64, rows: 32 });
  const enemyCfg = createEnemyConfig({ enemyPoolCapacity: 2 });
  const moveCfg = createMovementConfig({ maxDeltaSeconds: 0.05 });
  const wave = createEnemyWaveSystemState(enemyCfg);

  const runner = spawnEnemy(wave, 'runner', { x: 40, y: 16 }, arenaCfg, enemyCfg);
  const skirmisher = spawnEnemy(wave, 'skirmisher', { x: 20, y: 16 }, arenaCfg, enemyCfg);
  const overflow = spawnEnemy(wave, 'runner', { x: 10, y: 10 }, arenaCfg, enemyCfg);

  assert.ok(runner && skirmisher);
  assert.equal(overflow, null);
  assert.equal(wave.enemyPool.getActiveCount(), 2);

  const active = stepEnemies(wave, { x: 32, y: 16 }, 0.05, arenaCfg, enemyCfg, moveCfg);
  assert.equal(active, 2);
  assert.ok(runner.worldPos.x < 40);
  assert.equal(runner.groundHitbox.cx, runner.worldPos.x);
});

test('ATC-05-02: skirmisher fires pooled enemy projectiles that recycle on expiry or arena exit', () => {
  const arenaCfg = createArenaConfig({ cols: 30, rows: 30 });
  const enemyCfg = createEnemyConfig({
    skirmisherAttackCooldownSeconds: 0.05,
    enemyProjectileSpeedWorldPerSec: 20,
    enemyProjectileLifetimeSeconds: 0.1
  });
  const moveCfg = createMovementConfig({ maxDeltaSeconds: 0.05 });
  const wave = createEnemyWaveSystemState(enemyCfg);

  const skirmisher = spawnEnemy(wave, 'skirmisher', { x: 28, y: 15 }, arenaCfg, enemyCfg);
  assert.ok(skirmisher);
  skirmisher.attackCooldownRemainingSeconds = 0;

  stepEnemies(wave, { x: 29, y: 15 }, 0.05, arenaCfg, enemyCfg, moveCfg);
  assert.equal(wave.enemyProjectilePool.getActiveCount(), enemyCfg.radialProjectileCount);

  // First 0.05s step moves projectile from x=28 to x=29 (still < 30 with 0.05s life left)
  const afterFirstStep = stepEnemyProjectiles(wave.enemyProjectilePool, 0.05, arenaCfg, moveCfg);
  assert.equal(afterFirstStep, enemyCfg.radialProjectileCount);

  // Second 0.05s step reaches x=30 / life=0 -> recycled back to pool
  const remaining = stepEnemyProjectiles(wave.enemyProjectilePool, 0.05, arenaCfg, moveCfg);
  assert.equal(remaining, 0);
  assert.equal(wave.enemyProjectilePool.getActiveCount(), 0);
});

test('ATC-05-03: ground-plane hitbox collisions damage enemies and player with invulnerability window', () => {
  const arenaCfg = createArenaConfig({ cols: 64, rows: 32 });
  const enemyCfg = createEnemyConfig({
    runnerMaxHp: 20,
    playerHitInvulnSeconds: 0.5,
    enemyProjectileSpeedWorldPerSec: 0
  });
  const weaponCfg = createWeaponConfig({
    fireCooldownSeconds: 0,
    projectileSpeedWorldPerSec: 0,
    poolCapacity: 8
  });
  const moveCfg = createMovementConfig({ maxDeltaSeconds: 0.05 });

  const player = createInitialMovementState({ x: 32, y: 16 }, arenaCfg, moveCfg);
  const weapon = createPrimaryWeaponState(weaponCfg);
  const wave = createEnemyWaveSystemState(enemyCfg);
  let colState = createCombatCollisionState(100);

  const targetEnemy = spawnEnemy(wave, 'runner', { x: 35, y: 16 }, arenaCfg, enemyCfg);
  assert.ok(targetEnemy);

  stepPrimaryWeapon(weapon, { x: 35, y: 16 }, { x: 36, y: 16 }, true, 0.05, weaponCfg, moveCfg);
  stepProjectiles(weapon.pool, 0.05, arenaCfg, moveCfg);
  colState = resolveCombatGroundCollisions(
    player.groundHitbox,
    weapon.pool,
    wave,
    colState,
    0.05,
    20,
    10,
    12,
    enemyCfg,
    moveCfg
  );
  assert.equal(colState.enemiesDefeated, 1);
  assert.equal(wave.enemyPool.getActiveCount(), 0);

  spawnEnemy(wave, 'runner', { x: player.position.x, y: player.position.y }, arenaCfg, enemyCfg);
  colState = resolveCombatGroundCollisions(
    player.groundHitbox,
    weapon.pool,
    wave,
    colState,
    0.05,
    20,
    10,
    12,
    enemyCfg,
    moveCfg
  );
  assert.equal(colState.playerHp, 90);
  assert.equal(colState.playerHitsTaken, 1);

  colState = resolveCombatGroundCollisions(
    player.groundHitbox,
    weapon.pool,
    wave,
    colState,
    0.05,
    20,
    10,
    12,
    enemyCfg,
    moveCfg
  );
  assert.equal(colState.playerHp, 90);
  assert.equal(colState.playerHitsTaken, 1);
});

test('ATC-05-05: swept segment-vs-ellipse ground hitbox catches fast projectiles without tunneling', () => {
  const arenaCfg = createArenaConfig({ cols: 64, rows: 32 });
  const enemyCfg = createEnemyConfig({ runnerMaxHp: 20 });
  const weaponCfg = createWeaponConfig({
    fireCooldownSeconds: 0,
    projectileSpeedWorldPerSec: 20,
    poolCapacity: 8
  });
  const moveCfg = createMovementConfig({ maxDeltaSeconds: 0.05 });

  const player = createInitialMovementState({ x: 10, y: 16 }, arenaCfg, moveCfg);
  const weapon = createPrimaryWeaponState(weaponCfg);
  const wave = createEnemyWaveSystemState(enemyCfg);
  let colState = createCombatCollisionState(100);

  // Enemy center at x=11.4, y=16 with radiusX=0.48 + shot radiusX=0.20 => expanded rx=0.68 (left edge 10.72).
  // Shot spawns at x=10.0 and steps by 20 * 0.05 = 1.0 to x=11.0, crossing 10.72 into the hitbox.
  const enemy = spawnEnemy(wave, 'runner', { x: 11.4, y: 16 }, arenaCfg, enemyCfg);
  assert.ok(enemy);

  stepPrimaryWeapon(weapon, { x: 10, y: 16 }, { x: 20, y: 16 }, true, 0.05, weaponCfg, moveCfg);
  stepProjectiles(weapon.pool, 0.05, arenaCfg, moveCfg);
  colState = resolveCombatGroundCollisions(
    player.groundHitbox,
    weapon.pool,
    wave,
    colState,
    0.05,
    20,
    10,
    12,
    enemyCfg,
    moveCfg
  );

  assert.equal(colState.enemiesDefeated, 1);
  assert.equal(wave.enemyPool.getActiveCount(), 0);
});
