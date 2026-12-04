// Is data really saved? The three faults the production check found:
//   1. With DATABASE_URL set and the database out of reach, the server ran in memory and
//      saved nothing, and /api/health still said ok.
//   2. The app_state document carried a second copy of every collection that already has a
//      table, so it grew with every submission and every save rewrote all of it.
//   3. answer_keys named updated_at twice, so its table could not be created on a new database.
// Run: node --test scripts/test-persistence.mjs
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createStateStore, documentOf, loadDocument, IN_TABLES } from '../lib/state-store.mjs';
import { createCollectionStore } from '../lib/collection-store.mjs';
import { COLLECTIONS } from '../lib/collections.mjs';
import { bootPersistenceProblem, databaseHealth } from '../lib/persistence-check.mjs';

const quiet = { error() {} };

function fakeStatePool() {
  const rows = new Map();
  let down = false;
  return {
    rows,
    set down(v) { down = v; },
    async query(sql, params = []) {
      if (down) throw new Error('connection refused');
      if (sql.startsWith('CREATE TABLE')) return { rows: [] };
      if (sql.startsWith('SELECT')) return { rows: rows.has(params[0]) ? [{ data: JSON.parse(rows.get(params[0])) }] : [] };
      if (sql.startsWith('INSERT')) { rows.set(params[0], params[1]); return { rows: [] }; }
      throw new Error('unexpected SQL: ' + sql);
    }
  };
}

// --- 2. no second copy in the document ------------------------------------------------

test('collections that live in tables are left out of the saved document, with a note saying so', async () => {
  const pool = fakeStatePool();
  const store = { users: [{ id: 'u1' }], submissions: [{ id: 's1', code: 'x'.repeat(5000) }], auditLogs: [{ id: 'a1' }], settings: { theme: 'lavender' } };
  const s = createStateStore(pool, store, { log: quiet });
  await s.init();
  s.setOmitKeys(() => ['submissions', 'auditLogs']);
  await s.flush();
  const saved = JSON.parse(pool.rows.get('main'));
  assert.equal(saved.submissions, undefined);
  assert.equal(saved.auditLogs, undefined);
  assert.deepEqual(saved[IN_TABLES], ['submissions', 'auditLogs']);
  assert.deepEqual(saved.settings, { theme: 'lavender' }, 'everything without a table is still saved');
  assert.deepEqual(saved.users, [{ id: 'u1' }]);
  assert.ok(pool.rows.get('main').length < 1000, 'the big collection is not in the document');
  assert.equal(store.submissions.length, 1, 'the store in memory keeps everything');
});

test('on restart, a collection noted as in its table starts empty, not with the demo seed data', async () => {
  const pool = fakeStatePool();
  const first = { submissions: [{ id: 'real' }], labSessions: [] };
  const s1 = createStateStore(pool, first, { log: quiet });
  await s1.init();
  s1.setOmitKeys(() => ['submissions', 'labSessions']);
  await s1.flush();

  // A new process starts from the demo seed. The tables (not modelled here) would fill these.
  const second = { submissions: [{ id: 'demo-1' }], labSessions: [{ id: 'demo-session' }] };
  const s2 = createStateStore(pool, second, { log: quiet });
  await s2.init();
  assert.deepEqual(second.submissions, [], 'not the demo submissions');
  assert.deepEqual(second.labSessions, [], 'an emptied collection does not come back as demo data');
  assert.equal(second[IN_TABLES], undefined, 'the note itself is not loaded as data');
});

test('a document from before this change, with the copies in it, still loads', () => {
  const store = { submissions: [{ id: 'demo' }] };
  loadDocument(store, { submissions: [{ id: 'old-copy' }], users: [] });
  assert.deepEqual(store.submissions, [{ id: 'old-copy' }]);
  assert.equal(documentOf(store, []), store, 'nothing to leave out: the store itself is saved');
});

// --- 1. saving that fails is visible ----------------------------------------------------

test('a failing save is recorded, and cleared by the next save that works', async () => {
  const pool = fakeStatePool();
  const s = createStateStore(pool, { users: [] }, { log: quiet });
  await s.init();
  assert.equal(s.lastError, null);
  pool.down = true;
  await s.flush();
  assert.match(s.lastError, /connection refused/);
  pool.down = false;
  await s.flush();
  assert.equal(s.lastError, null);
  assert.ok(s.lastSavedAt);
});

test('a database that cannot be reached at start is recorded as the reason', async () => {
  const s = createStateStore({ query: async () => { throw new Error('ECONNREFUSED'); } }, { users: [] }, { log: quiet });
  assert.equal(await s.init(), false);
  assert.match(s.lastError, /ECONNREFUSED/);
});

test('a collection table that stops accepting writes is recorded, and cleared when it recovers', async () => {
  let down = false;
  const pool = {
    async query(sql) {
      if (down) throw new Error('connection reset');
      if (sql.startsWith('SELECT')) return { rows: [] };
      return { rows: [] };
    }
  };
  const store = { courses: [{ id: 'c1' }] };
  const cs = createCollectionStore(pool, store, COLLECTIONS.find(c => c.key === 'courses'), { log: quiet });
  assert.equal(await cs.init(), 'seeded');
  store.courses.push({ id: 'c2' });
  down = true;
  await cs.sync();
  assert.match(cs.lastError, /connection reset/);
  down = false;
  store.courses.push({ id: 'c3' });
  await cs.sync();
  assert.equal(cs.lastError, null);
});

test('start-up: no DATABASE_URL is in-memory on purpose; with one, the database must work', () => {
  assert.equal(bootPersistenceProblem({ databaseConfigured: false, stateLoaded: false }), null);
  assert.equal(bootPersistenceProblem({ databaseConfigured: true, stateLoaded: true, collections: [{ table: 'users', state: 'loaded' }, { table: 'courses', state: 'seeded' }] }), null);

  const down = bootPersistenceProblem({ databaseConfigured: true, stateLoaded: false, collections: [{ table: 'users', state: false }] });
  assert.match(down, /refusing to start/);
  assert.match(down, /could not be reached/);

  const table = bootPersistenceProblem({ databaseConfigured: true, stateLoaded: true, collections: [{ table: 'users', state: 'loaded' }, { table: 'answer_keys', state: false }] });
  assert.match(table, /refusing to start/);
  assert.match(table, /answer_keys/);
});

test('health: in memory is fine, saving is fine, any store failing is not', () => {
  assert.deepEqual(databaseHealth({ databaseConfigured: false, stores: [{ lastError: 'x' }] }), { ok: true, database: 'not-configured' });
  assert.deepEqual(databaseHealth({ databaseConfigured: true, stores: [{ lastError: null }, { lastError: null }] }), { ok: true, database: 'saving' });
  assert.deepEqual(databaseHealth({ databaseConfigured: true, stores: [{ lastError: null }, { lastError: 'connection reset' }] }), { ok: false, database: 'failing' });
});

// --- 3. every table can be created --------------------------------------------------------

test('no collection names a column the store adds itself, or names one twice', () => {
  const builtIn = ['id', 'data', 'updated_at'];
  for (const spec of COLLECTIONS) {
    const names = spec.columns.map(c => c[0]);
    for (const name of names) assert.ok(!builtIn.includes(name), `${spec.table}.${name} is already a column of every table`);
    assert.equal(new Set(names).size, names.length, `${spec.table} names a column twice`);
  }
});

test('the answer_keys table is created with no column named twice', async () => {
  const created = [];
  const pool = { async query(sql) { if (sql.startsWith('CREATE TABLE')) created.push(sql); return { rows: [] }; } };
  const cs = createCollectionStore(pool, { answerKeys: [] }, COLLECTIONS.find(c => c.key === 'answerKeys'), { log: quiet });
  assert.equal(await cs.init(), 'seeded');
  const cols = created[0].slice(created[0].indexOf('(') + 1).split(',').map(l => l.trim().split(/\s+/)[0]).filter(Boolean);
  assert.equal(new Set(cols).size, cols.length, `columns: ${cols.join(', ')}`);
});

// --- the server itself ------------------------------------------------------------------

const procs = [];
after(() => { for (const p of procs) p.kill(); });

function run(env) {
  const proc = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, PORT: '0', HOST: '127.0.0.1', NODE_ENV: 'test', ALLOW_DEMO_LOGIN: '', JWT_SECRET: 'p'.repeat(48), ...env },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  procs.push(proc);
  let out = '';
  proc.stdout.on('data', d => { out += d; });
  proc.stderr.on('data', d => { out += d; });
  return { proc, output: () => out };
}

test('with DATABASE_URL set and the database out of reach, the server refuses to start', { timeout: 60_000 }, async () => {
  // Port 1 on this machine: nothing listens there, so the connection is refused.
  const { proc, output } = run({ DATABASE_URL: 'postgresql://nobody@127.0.0.1:1/campus' });
  const code = await new Promise(resolve => proc.once('exit', resolve));
  assert.equal(code, 1, output());
  assert.match(output(), /refusing to start, because it would not save anything/);
  assert.doesNotMatch(output(), /LISTENING_ON/);
});

test('with no DATABASE_URL the server runs in memory and health says so', { timeout: 60_000 }, async () => {
  const { proc, output } = run({ DATABASE_URL: '' });
  const port = await new Promise((resolve, reject) => {
    const timer = setInterval(() => { const m = output().match(/LISTENING_ON (\d+)/); if (m) { clearInterval(timer); resolve(m[1]); } }, 100);
    proc.once('exit', code => { clearInterval(timer); reject(new Error(`exited ${code}: ${output()}`)); });
  });
  const r = await fetch(`http://127.0.0.1:${port}/api/health`);
  assert.equal(r.status, 200);
  const body = await r.json();
  assert.equal(body.ok, true);
  assert.equal(body.database, 'not-configured');
  proc.kill();
});

test('ALLOW_START_WITHOUT_DATABASE works for development and tests, never on a live server', () => {
  const down = { databaseConfigured: true, stateLoaded: false, allowWithoutDatabase: true };
  assert.equal(bootPersistenceProblem({ ...down, nodeEnv: 'test' }), null);
  assert.equal(bootPersistenceProblem({ ...down, nodeEnv: 'development' }), null);
  assert.match(bootPersistenceProblem({ ...down, nodeEnv: 'production' }), /refusing to start/);
  assert.match(bootPersistenceProblem({ ...down, nodeEnv: undefined }), /refusing to start/, 'unset NODE_ENV is not development');
});

test('a connection the database drops is logged, not left to crash the server', async () => {
  // pg reports an idle connection the database closed as an 'error' event on the pool. With
  // no listener, Node exits the process: a database restart took the whole server down.
  const { readFileSync } = await import('node:fs');
  const source = readFileSync(new URL('../server.mjs', import.meta.url), 'utf8');
  assert.match(source, /pool\?\.on\('error',/);
});
