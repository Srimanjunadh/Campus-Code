// Unit tests for lib/state-store.mjs using a fake pool (no database needed).
// Run: node --test scripts/test-state-store.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { createStateStore } from '../lib/state-store.mjs';

function fakePool() {
  const rows = new Map();
  return {
    rows,
    async query(sql, params = []) {
      if (sql.startsWith('CREATE TABLE')) return { rows: [] };
      if (sql.startsWith('SELECT')) return { rows: rows.has(params[0]) ? [{ data: JSON.parse(rows.get(params[0])) }] : [] };
      if (sql.startsWith('INSERT')) { rows.set(params[0], params[1]); return { rows: [] }; }
      throw new Error('unexpected SQL: ' + sql);
    }
  };
}
const quiet = { error() {} };

test('first start saves the seed data, and a restart loads it back', async () => {
  const pool = fakePool();
  const first = { users: [{ id: 'u1', email: 'a@x' }], certificates: [] };
  const s1 = createStateStore(pool, first, { log: quiet });
  assert.equal(await s1.init(), true);
  first.certificates.push({ id: 'cert-1' });
  await s1.flush();

  const second = { users: [], certificates: [] }; // fresh process, seed data only
  const s2 = createStateStore(pool, second, { log: quiet });
  await s2.init();
  assert.deepEqual(second.certificates, [{ id: 'cert-1' }]);
});

test('plain-text passwords are hashed before saving and never stored', async () => {
  const pool = fakePool();
  const store = { users: [{ id: 'u1', password: 'secret-pass-1' }] };
  const s = createStateStore(pool, store, { log: quiet });
  await s.init();
  const saved = pool.rows.get('main');
  assert.ok(!saved.includes('secret-pass-1'));
  assert.equal(store.users[0].password, undefined);
  assert.ok(await bcrypt.compare('secret-pass-1', store.users[0].passwordHash));
});

test('an unreachable database leaves the app running in memory', async () => {
  const broken = { query: async () => { throw new Error('connection refused'); } };
  const s = createStateStore(broken, { users: [] }, { log: quiet });
  assert.equal(await s.init(), false);
  s.scheduleSave(); // must not throw
  assert.equal(s.ready, false);
});

test('no pool means nothing is attempted', async () => {
  const s = createStateStore(null, { users: [] }, { log: quiet });
  assert.equal(await s.init(), false);
});
