import test from 'node:test';
import assert from 'node:assert/strict';
import { ObjectPool } from '../../.test-build/src/gameplay/objectPool.js';
import { DEFAULT_POOL_CONFIG, createPoolConfig } from '../../.test-build/src/config/poolConfig.js';

test('ATC-T-06-01: ObjectPool reuses slots, tracks telemetry, and handles exhaustion safely', () => {
  const pool = new ObjectPool(
    3,
    () => ({ active: false, id: 0, hp: 0 }),
    (item) => {
      item.id = 0;
      item.hp = 0;
    }
  );

  const a = pool.acquire();
  const b = pool.acquire();
  const c = pool.acquire();
  const overflow = pool.acquire();

  assert.ok(a && b && c);
  assert.equal(overflow, null);
  assert.equal(pool.getActiveCount(), 3);
  assert.equal(pool.getTelemetry().exhaustionCount, 1);

  assert.equal(pool.release(b), true);
  assert.equal(pool.release(b), false); // double release is idempotent
  assert.equal(pool.getActiveCount(), 2);

  const d = pool.acquire();
  assert.equal(d, b);
  assert.equal(pool.getActiveCount(), 3);

  pool.releaseAll();
  assert.equal(pool.getActiveCount(), 0);
});

test('ATC-T-06-02: PoolConfig provides >=512 enemy projectile capacity and supports overrides', () => {
  assert.ok(DEFAULT_POOL_CONFIG.enemyProjectileCapacity >= 512);
  assert.ok(DEFAULT_POOL_CONFIG.playerProjectileCapacity >= 200);

  const custom = createPoolConfig({ enemyProjectileCapacity: 768 });
  assert.equal(custom.enemyProjectileCapacity, 768);
  assert.equal(custom.playerProjectileCapacity, DEFAULT_POOL_CONFIG.playerProjectileCapacity);
});
