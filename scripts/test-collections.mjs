// Unit tests for lib/collection-store.mjs and the specs in lib/collections.mjs,
// using a fake pool (no database needed).
// Run: node --test scripts/test-collections.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { createCollectionStore } from '../lib/collection-store.mjs';
import { COLLECTIONS } from '../lib/collections.mjs';

const spec = key => COLLECTIONS.find(c => c.key === key);
const createUsersStore = (pool, store, opts) => createCollectionStore(pool, store, spec('users'), opts);

// A fake pool that behaves like the users table: a map keyed by id, plus a count of
// how many statements of each kind it was asked to run.
function fakePool() {
  const table = new Map();
  const cols = new Map();
  const seen = { insert: 0, delete: 0, select: 0 };
  return {
    table,
    seen,
    async query(sql, params = []) {
      if (sql.startsWith('CREATE') || sql.startsWith('ALTER')) return { rows: [] };
      if (sql.startsWith('SELECT')) {
        seen.select++;
        // Answer with the same columns the query asked for, in order, so the store sees
        // what a real database would hand back.
        const asked = sql.slice(7, sql.indexOf(' FROM')).split(',').map(c => c.trim());
        return {
          rows: [...table.entries()].map(([id, values]) => {
            const names = cols.get(id) || [];
            const row = {};
            for (const name of asked) {
              const at = names.indexOf(name);
              const raw = at === -1 ? null : values[at];
              row[name] = name === 'data' ? JSON.parse(raw) : (raw ?? null);
            }
            return row;
          })
        };
      }
      if (sql.startsWith('INSERT')) {
        seen.insert++;
        // Remember which column each value belongs to, the way a real table would.
        cols.set(params[0], sql.slice(sql.indexOf('(') + 1, sql.indexOf(')')).split(',').map(c => c.trim()));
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
  // Positional, so a new column in the spec shows up here as a failure rather than
  // silently. must_change_password sits between password_hash and active: without it the
  // sign-in route reading Postgres could not tell an account was still on its temporary
  // password, so nobody was ever prompted to change one.
  assert.deepEqual(row.slice(0, 11),
    ['u1', 't1', 'd1', null, 'STUDENT', 'a@example.test', 'CS-1', 'A', null, false, true]);
  assert.deepEqual(JSON.parse(row[row.length - 1]).id, 'u1'); // the whole record is kept too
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
  assert.equal(JSON.parse(pool.table.get('u2').at(-1)).fullName, 'B. Renamed');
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
  const stored = JSON.parse(row.at(-1));
  assert.equal(stored.password, undefined, 'the plain password is gone');
  const hash = row[spec('users').columns.findIndex(c => c[0] === 'password_hash') + 1];
  assert.ok(hash && hash.startsWith('$2'), 'the column holds a bcrypt hash');
  assert.ok(await bcrypt.compare('secret-pass-1', hash), 'the hash matches the password');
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

test('courses and classes use the same machinery, with their own columns', async () => {
  for (const key of ['courses', 'classes']) {
    const pool = fakePool();
    const sample = key === 'courses'
      ? { id: 'crs-1', code: 'CS101', title: 'Programming Fundamentals', language: 'Python', category: 'Core', tenantId: 't1', departmentId: 'd1', facultyId: 'f1', active: true, enrolledStudents: 126, completionRate: 74 }
      : { id: 'cls-1', name: 'CS Section A', semester: 'Semester 2', academicYear: '2025-2026', tenantId: 't1', departmentId: 'd1', maxCapacity: 70, studentCount: 64, active: true };
    const store = { [key]: [sample] };
    const s = createCollectionStore(pool, store, spec(key), { log: quiet });
    assert.equal(await s.init(), 'seeded');

    const row = pool.table.get(sample.id);
    const col = name => row[spec(key).columns.findIndex(c => c[0] === name) + 1];
    assert.equal(col('tenant_id'), 't1');
    assert.equal(col('department_id'), 'd1');
    assert.equal(col('active'), true);
    assert.deepEqual(JSON.parse(row.at(-1)), sample, 'the whole record is kept');

    // A restart reads the records back out of the table.
    const fresh = { [key]: [] };
    assert.equal(await createCollectionStore(pool, fresh, spec(key), { log: quiet }).init(), 'loaded');
    assert.deepEqual(fresh[key], [sample]);
  }
});

test('every collection has a unique key, table, and an id column it can write', async () => {
  const keys = COLLECTIONS.map(c => c.key);
  const tables = COLLECTIONS.map(c => c.table);
  assert.equal(new Set(keys).size, keys.length, 'no collection is declared twice');
  assert.equal(new Set(tables).size, tables.length, 'no table is claimed twice');
  for (const c of COLLECTIONS) {
    assert.ok(/^[a-z_]+$/.test(c.table), `${c.table} is a plain table name`);
    for (const [name, type, read] of c.columns) {
      assert.ok(/^[a-z_]+$/.test(name), `${c.table}.${name} is a plain column name`);
      assert.ok(/^(text|boolean|integer|numeric|timestamptz|jsonb)$/.test(type), `${c.table}.${name} has a known type`);
      assert.equal(typeof read, 'function');
      // An empty record must not throw, and must give back nothing or a plain value of
      // the column's own kind (active defaults to true).
      const value = read({});
      const kind = typeof value;
      assert.ok(value === undefined || value === null || kind === 'string' || kind === 'number' || kind === 'boolean',
        `${c.table}.${name} gives a usable value for an empty record, got ${JSON.stringify(value)}`);
    }
  }
});

test('a column added later is backfilled into rows that were written without it', async () => {
  const pool = fakePool();
  const base = { key: 'things', table: 'things', columns: [['name', 'text', t => t.name]], indexes: [] };
  const store = { things: [{ id: 't1', name: 'First', owner: 'ana' }] };
  assert.equal(await createCollectionStore(pool, store, base, { log: quiet }).init(), 'seeded');
  const before = pool.seen.insert;

  // The spec gains an owner column; the existing row has nothing in it yet.
  const wider = { ...base, columns: [...base.columns, ['owner', 'text', t => t.owner]] };
  const fresh = { things: [] };
  assert.equal(await createCollectionStore(pool, fresh, wider, { log: quiet }).init(), 'loaded');
  assert.equal(pool.seen.insert, before + 1, 'the row is rewritten once to fill the new column');
  assert.equal(pool.table.get('t1')[2], 'ana');

  // Loading again finds nothing stale, so nothing is written.
  const steady = pool.seen.insert;
  assert.equal(await createCollectionStore(pool, { things: [] }, wider, { log: quiet }).init(), 'loaded');
  assert.equal(pool.seen.insert, steady, 'a second load writes nothing');
});

test('a first fill that cannot finish leaves no rows behind', async () => {
  // A pool that refuses the third insert, the way a column too narrow for a value does.
  const table = new Map();
  let inserts = 0;
  const client = {
    async query(sql, params = []) {
      if (sql === 'BEGIN' || sql === 'COMMIT') return { rows: [] };
      if (sql === 'ROLLBACK') { table.clear(); return { rows: [] }; }
      if (sql.startsWith('INSERT')) {
        if (++inserts === 3) throw new Error('invalid input syntax for type integer: "88.5"');
        table.set(params[0], params);
        return { rows: [] };
      }
      return { rows: [] };
    },
    release() {}
  };
  const pool = {
    async query(sql) {
      if (sql.startsWith('SELECT')) return { rows: [...table.values()].map(() => ({})) };
      return { rows: [] };
    },
    async connect() { return client; }
  };

  const store = { things: [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }] };
  const s = createCollectionStore(pool, store, { key: 'things', table: 'things', columns: [], indexes: [] }, { log: quiet });
  assert.equal(await s.init(), false, 'the fill failed, so the collection stays where it was');
  assert.equal(s.ready, false);
  assert.equal(table.size, 0, 'the two rows that did go in were rolled back');
  assert.equal(s.count, 0);
  assert.equal(store.things.length, 4, 'the in-memory records are untouched');
});

test('a submission is mirrored whichever set of names it carries its marks under', async () => {
  const sub = spec('submissions');
  const col = (row, name) => row[sub.columns.findIndex(c => c[0] === name) + 1];

  // What the compiler endpoint writes when a student submits.
  const fromEndpoint = {
    id: 'sub-1', userId: 'u1', questionId: 'q-1', language: 'cpp', status: 'Partially Accepted',
    scorePct: 57, totalPassed: 4, totalTests: 7, ranOn: 'piston', sandboxed: true,
    submittedAt: '2026-12-02T05:00:00.000Z'
  };
  // The older seeded shape, which says the same thing with different words.
  const seeded = {
    id: 'sub-2', userId: 'u2', questionId: 'q-1', language: 'python', status: 'Accepted',
    score: 8, maxScore: 10, passCount: 7, totalCount: 7,
    submittedAt: '2026-12-01T05:00:00.000Z'
  };

  const pool = fakePool();
  const store = { submissions: [fromEndpoint, seeded] };
  assert.equal(await createCollectionStore(pool, store, sub, { log: quiet }).init(), 'seeded');

  const a = pool.table.get('sub-1');
  assert.equal(col(a, 'pass_count'), 4, 'totalPassed is read, not left null');
  assert.equal(col(a, 'total_count'), 7, 'totalTests is read, not left null');
  assert.equal(col(a, 'score_pct'), 57);
  assert.equal(col(a, 'ran_on'), 'piston', 'where the marks were computed is queryable');

  const b = pool.table.get('sub-2');
  assert.equal(col(b, 'pass_count'), 7);
  assert.equal(col(b, 'score_pct'), 80, 'score out of maxScore becomes a percentage');
  assert.equal(col(b, 'ran_on'), null, 'a submission from before this was recorded says nothing');

  // Neither shape loses anything: the whole record is still kept.
  assert.deepEqual(JSON.parse(a.at(-1)), fromEndpoint);
  assert.deepEqual(JSON.parse(b.at(-1)), seeded);
});
