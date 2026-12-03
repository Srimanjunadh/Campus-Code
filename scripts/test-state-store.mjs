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

// --- the debounce cannot defer a save for ever -----------------------------------------
//
// scheduleSave used to clear its timer and set a new one, with no upper bound. A write every
// half second therefore pushed the save back every half second and it never ran: the busiest
// period was the one during which nothing reached the database. These cover the cap.

function countingPool() {
  const pool = fakePool();
  pool.writes = 0;
  const inner = pool.query;
  pool.query = async (sql, params) => {
    if (sql.startsWith('INSERT')) pool.writes += 1;
    return inner(sql, params);
  };
  return pool;
}

const tick = ms => new Promise(r => setTimeout(r, ms));

test('a burst of writes inside the debounce window is one save', async () => {
  const pool = countingPool();
  const s = createStateStore(pool, { users: [] }, { log: quiet, debounceMs: 40, maxWaitMs: 10_000 });
  await s.init();
  const before = pool.writes;
  for (let i = 0; i < 5; i++) { s.scheduleSave(); await tick(5); }
  await tick(80);
  assert.equal(pool.writes - before, 1, 'the burst should coalesce into a single save');
});

test('a steady stream of writes is still saved, rather than deferred for ever', async () => {
  const pool = countingPool();
  // A write every 10ms with a 40ms debounce: the old code would never have saved at all.
  const s = createStateStore(pool, { users: [] }, { log: quiet, debounceMs: 40, maxWaitMs: 60 });
  await s.init();
  const before = pool.writes;
  for (let i = 0; i < 20; i++) { s.scheduleSave(); await tick(10); }
  assert.ok(pool.writes - before >= 2, `expected the cap to force saves, saw ${pool.writes - before}`);
});

test('the cap is measured from the oldest unsaved change, not from the last one', async () => {
  const pool = countingPool();
  const s = createStateStore(pool, { users: [] }, { log: quiet, debounceMs: 1000, maxWaitMs: 50 });
  await s.init();
  const before = pool.writes;
  s.scheduleSave();          // oldest pending starts here
  await tick(60);            // past the cap, but well inside the 1000ms debounce
  s.scheduleSave();          // so this call must save rather than re-arm the timer
  await tick(10);
  assert.equal(pool.writes - before, 1, 'the second call should have saved immediately');
});

test('after a save the clock starts again, so the next burst still coalesces', async () => {
  const pool = countingPool();
  const s = createStateStore(pool, { users: [] }, { log: quiet, debounceMs: 30, maxWaitMs: 50 });
  await s.init();
  s.scheduleSave();
  await tick(60);                       // let it save and clear the pending marker
  const after = pool.writes;
  s.scheduleSave(); s.scheduleSave();   // a fresh burst
  await tick(60);
  assert.equal(pool.writes - after, 1, 'the next burst is one save, not one per call');
});

test('flush clears the pending marker, so a later write is not treated as overdue', async () => {
  // The first version of this waited 60ms after scheduleSave with a 40ms debounce, so the
  // timer had already fired and cleared the marker before flush was ever called. Removing the
  // line flush exists for therefore changed nothing, and a mutation run proved it: the test
  // passed against a flush that left the marker set.
  //
  // The debounce here is long enough that nothing fires on its own, so the marker really is
  // set when flush runs, and really does have to be flush that clears it.
  const pool = countingPool();
  const s = createStateStore(pool, { users: [] }, { log: quiet, debounceMs: 10_000, maxWaitMs: 50 });
  await s.init();

  s.scheduleSave();        // marker set; the 10s debounce means nothing will fire by itself
  await tick(60);          // now past maxWaitMs, so the marker is stale and overdue
  await s.flush();         // which this must clear
  const after = pool.writes;

  s.scheduleSave();        // a fresh change: must wait for the debounce, not save at once
  await tick(20);
  assert.equal(pool.writes - after, 0, 'a write after a flush should not be treated as overdue');
  await s.flush();         // tidy up rather than waiting ten seconds
  assert.equal(pool.writes - after, 1);
});
