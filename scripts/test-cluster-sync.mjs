// Tests for lib/cluster-sync.mjs: several copies of the server sharing one database.
// The pure parts always run. The parts that need PostgreSQL run when TEST_DATABASE_URL names a
// THROWAWAY database on this computer (its tables are dropped first), e.g.
//   TEST_DATABASE_URL=postgres://postgres@localhost:5432/campus_test node --test scripts/test-cluster-sync.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import pg from 'pg';
import { createClusterSync, rowsOf, applyChange } from '../lib/cluster-sync.mjs';
import { createCollectionStore } from '../lib/collection-store.mjs';
import { createShortLived } from '../lib/short-lived.mjs';

const quiet = { error() {}, log() {} };

test('an array of records is stored record by record, anything else as one value', () => {
  assert.deepEqual([...rowsOf([{ id: 'a', x: 1 }]).keys()], ['#', 'a']);
  assert.deepEqual([...rowsOf([]).keys()], ['#']);
  assert.deepEqual([...rowsOf(['2026-01-01']).keys()], ['']);
  assert.deepEqual([...rowsOf({ theme: 'dark' }).keys()], ['']);
  assert.deepEqual([...rowsOf([{ id: 'a' }], { table: true }).keys()], ['a']);
});

test('a change from another copy replaces, adds or removes one record', () => {
  const store = { labs: [{ id: 'l1', n: 1 }], auditLogs: [{ id: 'a1' }] };
  applyChange(store, 'labs', 'l1', { id: 'l1', n: 2 });
  applyChange(store, 'labs', 'l2', { id: 'l2' });
  applyChange(store, 'auditLogs', 'a2', { id: 'a2' });
  applyChange(store, 'settings', '', { a: 1 });
  assert.deepEqual(store.labs, [{ id: 'l1', n: 2 }, { id: 'l2' }]);
  assert.deepEqual(store.auditLogs.map(a => a.id), ['a2', 'a1'], 'newest first, as the app adds them');
  assert.deepEqual(store.settings, { a: 1 });
  applyChange(store, 'labs', 'l1', null);
  assert.deepEqual(store.labs, [{ id: 'l2' }]);
});

test('without a database, short-lived values are kept in memory and taken once', async () => {
  const s = createShortLived('t');
  await s.put('state-1', { a: 1 }, Date.now() + 60_000);
  assert.equal(await s.has('state-1'), true);
  assert.deepEqual(await s.take('state-1'), { a: 1 });
  assert.equal(await s.take('state-1'), null);
  await s.put('old', 1, Date.now() - 1);
  assert.equal(await s.take('old'), null);
});

const url = process.env.TEST_DATABASE_URL;
const local = url && ['localhost', '127.0.0.1'].includes(new URL(url).hostname);
const db = { skip: local ? false : 'set TEST_DATABASE_URL to a throwaway local database' };

const SPEC = { key: 'users', table: 'users', columns: [['role', 'text', u => u.role]] };

async function fresh() {
  const pool = new pg.Pool({ connectionString: url, max: 20 });
  for (const t of ['app_records', 'app_changes', 'app_leader', 'app_short_lived', 'users']) await pool.query(`DROP TABLE IF EXISTS ${t}`);
  return pool;
}

async function copy(pool, name, seed = {}) {
  const store = {
    users: [{ id: 'u1', role: 'STUDENT', name: 'Asha' }],
    labs: [{ id: 'l1', title: 'Python' }],
    settings: { passMark: 40 },
    serverStarts: [],
    ...seed
  };
  const cs = createCollectionStore(pool, store, SPEC, { log: quiet });
  await cs.init();
  const cluster = createClusterSync(pool, store, { instanceId: name, collectionStores: [cs], log: quiet });
  await cluster.init();
  return { store, cluster };
}

test('two copies see each other\'s changes, and a new copy starts from the latest', db, async () => {
  const pool = await fresh();
  try {
    const a = await copy(pool, 'A');
    const b = await copy(pool, 'B');

    a.store.labs.push({ id: 'l2', title: 'Java' });
    a.store.users.push({ id: 'u2', role: 'FACULTY' });
    a.store.settings.passMark = 50;
    await a.cluster.flush();
    b.store.labs[0].title = 'Python lab';          // a different record, at the same time
    await b.cluster.flush();

    await a.cluster.poll();
    await b.cluster.poll();
    for (const c of [a, b]) {
      assert.deepEqual(c.store.labs.map(l => l.title).sort(), ['Java', 'Python lab']);
      assert.deepEqual(c.store.users.map(u => u.id).sort(), ['u1', 'u2']);
      assert.equal(c.store.settings.passMark, 50);
    }

    a.store.labs = a.store.labs.filter(l => l.id !== 'l2');
    await a.cluster.flush();
    await b.cluster.poll();
    assert.deepEqual(b.store.labs.map(l => l.id), ['l1'], 'a deletion reaches the other copy');

    const c = await copy(pool, 'C', { labs: [], users: [] });
    assert.deepEqual(c.store.labs.map(l => l.title), ['Python lab']);
    assert.deepEqual(c.store.users.map(u => u.id).sort(), ['u1', 'u2'], 'table collections load from their table');
    assert.equal(c.store.settings.passMark, 50);
    for (const x of [a, b, c]) await x.cluster.stop();
  } finally { await pool.end(); }
});

test('the same record changed on two copies: the later write wins on both', db, async () => {
  const pool = await fresh();
  try {
    const a = await copy(pool, 'A');
    const b = await copy(pool, 'B');
    a.store.labs[0].title = 'from A';
    b.store.labs[0].title = 'from B';
    await a.cluster.flush();
    await b.cluster.poll();                      // B has its own unsaved change: keeps it
    assert.equal(b.store.labs[0].title, 'from B');
    await b.cluster.flush();                      // and writes it, later
    await a.cluster.poll();
    assert.equal(a.store.labs[0].title, 'from B');
    const { rows } = await pool.query(`SELECT data FROM app_records WHERE key = 'labs' AND rid = 'l1'`);
    assert.equal(rows[0].data.title, 'from B', 'the database agrees');
    for (const x of [a, b]) await x.cluster.stop();
  } finally { await pool.end(); }
});

test('many writes from two copies at once all arrive, none lost', db, async () => {
  const pool = await fresh();
  try {
    const a = await copy(pool, 'A');
    const b = await copy(pool, 'B');
    const writes = [];
    for (let i = 0; i < 200; i++) {
      const c = i % 2 ? a : b;
      c.store.labs.push({ id: `x${i}` });
      writes.push(c.cluster.flush());
    }
    await Promise.all(writes);
    await a.cluster.poll(); await b.cluster.poll();
    assert.equal(a.store.labs.length, 201);
    assert.equal(b.store.labs.length, 201);
    const { rows } = await pool.query(`SELECT count(*)::int AS n FROM app_records WHERE key = 'labs' AND rid <> '#'`);
    assert.equal(rows[0].n, 201);
    for (const x of [a, b]) await x.cluster.stop();
  } finally { await pool.end(); }
});

test('only one copy runs the timed jobs, and another takes over when it stops', db, async () => {
  const pool = await fresh();
  try {
    const a = await copy(pool, 'A');
    const b = await copy(pool, 'B');
    assert.equal(a.cluster.isLeader, true);
    assert.equal(b.cluster.isLeader, false);
    await a.cluster.stop();
    assert.equal(await b.cluster.renewLease(), true);
    await b.cluster.stop();
  } finally { await pool.end(); }
});

test('a sign-in started on one copy can finish on another', db, async () => {
  const pool = await fresh();
  try {
    const one = createShortLived('sso-login', { pool });
    const two = createShortLived('sso-login', { pool });
    await one.put('state-9', { providerId: 'p1' }, Date.now() + 60_000);
    assert.deepEqual(await two.take('state-9'), { providerId: 'p1' });
    assert.equal(await one.take('state-9'), null, 'one state, one sign-in');
  } finally { await pool.end(); }
});
