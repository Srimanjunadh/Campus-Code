// Unit tests for lib/users-store.mjs using a fake pool (no database needed).
// Run: node --test scripts/test-users-store.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { createUsersStore } from '../lib/users-store.mjs';

// A fake pool that behaves like the users table: a map keyed by id, plus a count of
// how many statements of each kind it was asked to run.
function fakePool() {
  const table = new Map();
  const seen = { insert: 0, delete: 0, select: 0 };
  return {
    table,
    seen,
    async query(sql, params = []) {
      if (sql.startsWith('CREATE')) return { rows: [] };
      if (sql.startsWith('SELECT')) {
        seen.select++;
        return { rows: [...table.values()].map(r => ({ data: JSON.parse(r[9]) })) };
      }
      if (sql.startsWith('INSERT')) {
        seen.insert++;
        table.set(params[0], params);
        return { rows: [] };
      }
      if (sql.startsWith('DELETE')) {
        seen.delete++;
        for (const id of params[0]) table.delete(id);
        return { rows: [] };
      }
      throw new Error('unexpected SQL: ' + sql);
    }
  };
}
const quiet = { error() {} };
const seed = () => [
  { id: 'u1', email: 'a@example.test', fullName: 'A', role: 'STUDENT', tenantId: 't1', departmentId: 'd1', rollNumber: 'CS-1', active: true },
  { id: 'u2', email: 'b@example.test', fullName: 'B', role: 'FACULTY', tenantId: 't1', active: true }
];

test('an empty table is filled from the in-memory store, and a restart loads it back', async () => {
  const pool = fakePool();
  const first = { users: seed() };
  const s1 = createUsersStore(pool, first, { log: quiet });
  assert.equal(await s1.init(), 'seeded');
  assert.equal(pool.table.size, 2);

  const second = { users: [] }; // a fresh process with no seed data of its own
  const s2 = createUsersStore(pool, second, { log: quiet });
  assert.equal(await s2.init(), 'loaded');
  assert.equal(second.users.length, 2);
  assert.equal(second.users[0].email, 'a@example.test');
});

test('the mirrored columns carry the fields the application filters on', async () => {
  const pool = fakePool();
  const store = { users: seed() };
  await createUsersStore(pool, store, { log: quiet }).init();
  const row = pool.table.get('u1');
  assert.deepEqual(row.slice(0, 9), ['u1', 't1', 'd1', 'STUDENT', 'a@example.test', 'CS-1', 'A', null, true]);
  assert.deepEqual(JSON.parse(row[9]).id, 'u1'); // the whole record is kept too
});

test('a sync writes only the users that changed', async () => {
  const pool = fakePool();
  const store = { users: seed() };
  const s = createUsersStore(pool, store, { log: quiet });
  await s.init();
  const afterSeed = pool.seen.insert;

  await s.sync();
  assert.equal(pool.seen.insert, afterSeed, 'nothing changed, so nothing is written');

  store.users[1].fullName = 'B. Renamed';
  await s.sync();
  assert.equal(pool.seen.insert, afterSeed + 1, 'one changed user, one write');
  assert.equal(JSON.parse(pool.table.get('u2')[9]).fullName, 'B. Renamed');
});

test('a new user is inserted and a removed user is deleted', async () => {
  const pool = fakePool();
  const store = { users: seed() };
  const s = createUsersStore(pool, store, { log: quiet });
  await s.init();

  store.users.push({ id: 'u3', email: 'c@example.test', fullName: 'C', role: 'STUDENT', active: true });
  await s.sync();
  assert.equal(pool.table.size, 3);

  store.users = store.users.filter(u => u.id !== 'u1');
  const result = await s.sync();
  assert.equal(result.removed, 1);
  assert.equal(pool.table.has('u1'), false);
  assert.equal(pool.table.size, 2);
});

test('plain-text passwords are hashed before they reach the table', async () => {
  const pool = fakePool();
  const store = { users: [{ id: 'u1', email: 'a@example.test', password: 'secret-pass-1', active: true }] };
  const s = createUsersStore(pool, store, { log: quiet });
  await s.init();

  const row = pool.table.get('u1');
  const stored = JSON.parse(row[9]);
  assert.equal(stored.password, undefined, 'the plain password is gone');
  assert.ok(row[7] && row[7].startsWith('$2'), 'the column holds a bcrypt hash');
  assert.ok(await bcrypt.compare('secret-pass-1', row[7]), 'the hash matches the password');
  assert.equal(JSON.stringify(row).includes('secret-pass-1'), false, 'the password appears nowhere in the row');
});

test('a database that refuses the table leaves the store alone instead of failing', async () => {
  const broken = { async query() { throw new Error('permission denied'); } };
  const store = { users: seed() };
  const s = createUsersStore(broken, store, { log: quiet });
  assert.equal(await s.init(), false);
  assert.equal(s.ready, false);
  assert.equal(store.users.length, 2, 'the in-memory users are untouched');
  assert.deepEqual(await s.sync(), { written: 0, removed: 0 });
});

test('with no pool at all the store simply does nothing', async () => {
  const store = { users: seed() };
  const s = createUsersStore(null, store, { log: quiet });
  assert.equal(await s.init(), false);
  assert.deepEqual(await s.sync(), { written: 0, removed: 0 });
});
