// Lets several copies of the server run at once behind a load balancer (MULTI_INSTANCE=true).
//
// Each copy keeps the whole dataset in memory, because server.mjs reads it synchronously in
// hundreds of places. On its own that breaks with two copies: each would hold its own version,
// and whichever saved the app_state document last would wipe out the other's changes.
//
// So with this switched on:
//
//   writes  -> after a request, the records that changed in memory are written, one row per
//              record, inside one transaction: collections with tables of their own go to
//              their table (collection-store.mjs), everything else to app_records. The same
//              transaction appends each change to app_changes, which numbers it (seq).
//   reads   -> every copy polls app_changes about twice a second and applies the changes
//              the other copies made to its own memory.
//   boot    -> a new copy loads the tables and app_records, so it starts from the latest
//              state rather than from the app_state document.
//
// Two copies changing the same record at the same moment: the later write (higher seq) wins
// everywhere, the same rule as a single server where the last request wins. A per-collection
// lock taken in the write transaction keeps the table rows in that same order.
//
// A person must see their own change at once even when their next request goes to another
// copy (E2E's load balancer has no cookie stickiness, and a whole campus can share one IP).
// So server.mjs writes a request's changes before answering it and hands the browser the
// change number in a cookie; a copy that receives a request with a newer number than it has
// reads the log until it has caught up (catchUp). Other people see changes within about a
// second.
//
// Records are identified by `id`. An array whose items all have one is synced record by
// record (rid = the id, plus a '#' marker row so an emptied array stays empty after a
// restart). Anything else -- settings objects, arrays of plain strings -- is synced as one
// value (rid = '').

const WHOLE = '';
const MARKER = '#';

// Collections the app adds to at the front (unshift), so a record that arrives from another
// copy goes at the front too and screens list them newest first as before.
const NEWEST_FIRST = new Set([
  'announcements', 'assessments', 'attempts', 'auditLogs', 'broadcasts', 'certificates',
  'codeDrafts', 'contests', 'documents', 'insightReports', 'notifications', 'submissions',
  'users', 'weeklyChallenges'
]);

const keyed = value => Array.isArray(value)
  && value.every(r => r && typeof r === 'object' && r.id !== undefined && r.id !== null && r.id !== '');

/** The rows a value is stored as: Map of rid -> JSON text. Exported for the tests. */
export function rowsOf(value, { table = false } = {}) {
  const rows = new Map();
  if (value === undefined) return rows;
  if (table || keyed(value)) {
    if (!table) rows.set(MARKER, 'true');
    for (const rec of value || []) rows.set(String(rec.id), JSON.stringify(rec));
  } else {
    rows.set(WHOLE, JSON.stringify(value));
  }
  return rows;
}

/** Put one change into the in-memory store. Exported for the tests. */
export function applyChange(store, key, rid, data) {
  if (rid === WHOLE) {
    if (data === null) delete store[key]; else store[key] = data;
    return;
  }
  if (!Array.isArray(store[key])) store[key] = [];
  if (rid === MARKER) return;
  const list = store[key];
  const at = list.findIndex(r => r && String(r.id) === rid);
  if (data === null) { if (at >= 0) list.splice(at, 1); return; }
  if (at >= 0) list[at] = data;
  else if (NEWEST_FIRST.has(key)) list.unshift(data);
  else list.push(data);
}

export function createClusterSync(pool, store, {
  instanceId,
  collectionStores = [],
  pollMs = 500,
  debounceMs = 100,
  maxWaitMs = 500,
  keepChangesMinutes = 30,
  leaseSeconds = 30,
  onStale = () => {},
  log = console
} = {}) {
  const tables = new Map(collectionStores.filter(cs => cs.ready).map(cs => [cs.key, cs]));
  const snapshot = new Map();      // key -> Map(rid -> JSON text last written or received)
  const writtenSeq = new Map();    // `${key}\u0000${rid}` -> seq of the newest version known here
  let maxSeen = 0;
  const holes = new Map();         // seq -> when it was first missed
  const HOLE_WAIT_MS = 10_000;
  let lastPollOk = Date.now();
  let newestWritten = 0;           // the newest change number this copy wrote
  let polling = null;
  let queue = Promise.resolve();
  let timer = null;
  let oldestPending = null;
  let pollTimer = null;
  let leaseTimer = null;
  let leader = false;
  let lastError = null;           // the last write that failed, null once one succeeds
  let pollError = null;           // the last read of the change log that failed
  let lastPollAt = null;
  let stopped = false;

  const seqKey = (key, rid) => `${key}\u0000${rid}`;
  const rowsNow = key => rowsOf(store[key], { table: tables.has(key) });

  async function createSchema() {
    await pool.query(`CREATE TABLE IF NOT EXISTS app_records (
      key text NOT NULL,
      rid text NOT NULL,
      data jsonb NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (key, rid)
    )`);
    await pool.query(`CREATE TABLE IF NOT EXISTS app_changes (
      seq bigserial PRIMARY KEY,
      at timestamptz NOT NULL DEFAULT now(),
      instance text NOT NULL,
      key text NOT NULL,
      rid text NOT NULL,
      data json         -- json, not jsonb: keeps the record exactly as written, keys in order
    )`);
    await pool.query('CREATE INDEX IF NOT EXISTS app_changes_at_idx ON app_changes (at)');
    await pool.query(`CREATE TABLE IF NOT EXISTS app_leader (
      name text PRIMARY KEY,
      instance text NOT NULL,
      expires_at timestamptz NOT NULL
    )`);
  }

  // The first copy to start in cluster mode copies the keys that are not in tables of their
  // own out of memory (which came from the app_state document) into app_records. All or
  // nothing, and under a lock, so two copies starting together do not both do it.
  async function loadOrSeed() {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(`SELECT pg_advisory_xact_lock(hashtext('campus-code:app_records:seed'))`);
      const { rows } = await client.query('SELECT key, rid, data FROM app_records ORDER BY updated_at, rid');
      if (rows.length) {
        const byKey = new Map();
        for (const r of rows) {
          if (tables.has(r.key)) continue;
          if (!byKey.has(r.key)) byKey.set(r.key, []);
          byKey.get(r.key).push(r);
        }
        for (const [key, list] of byKey) {
          const whole = list.find(r => r.rid === WHOLE);
          if (whole) { store[key] = whole.data; continue; }
          const recs = list.filter(r => r.rid !== MARKER).map(r => r.data);
          store[key] = NEWEST_FIRST.has(key) ? recs.reverse() : recs;
        }
        await client.query('COMMIT');
        return 'loaded';
      }
      const all = [];
      for (const key of Object.keys(store)) {
        if (tables.has(key)) continue;
        for (const [rid, json] of rowsNow(key)) all.push([key, rid, json]);
      }
      await upsertRecords(client, all);
      await client.query('COMMIT');
      return 'seeded';
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  }

  async function upsertRecords(client, rows) {
    for (let i = 0; i < rows.length; i += 500) {
      const part = rows.slice(i, i + 500);
      await client.query(
        `INSERT INTO app_records (key, rid, data)
         SELECT k, r, d::jsonb FROM unnest($1::text[], $2::text[], $3::text[]) AS t(k, r, d)
         ON CONFLICT (key, rid) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
        [part.map(x => x[0]), part.map(x => x[1]), part.map(x => x[2])]
      );
    }
  }

  // What changed in memory since the last write or received change, key by key.
  function diff() {
    const changes = new Map();     // key -> { set: [[rid, json]], gone: [rid] }
    const keys = new Set([...Object.keys(store), ...snapshot.keys()]);
    for (const key of keys) {
      const now = rowsNow(key);
      const before = snapshot.get(key) || new Map();
      const set = [];
      const gone = [];
      for (const [rid, json] of now) if (before.get(rid) !== json) set.push([rid, json]);
      for (const rid of before.keys()) if (!now.has(rid)) gone.push(rid);
      if (set.length || gone.length) changes.set(key, { set, gone });
    }
    return changes;
  }

  async function write() {
    for (const cs of tables.values()) await cs.prepare?.();
    const changes = diff();
    if (!changes.size) return 0;
    const client = await pool.connect();
    let log_ = [];
    try {
      await client.query('BEGIN');
      // Sorted, so two copies never wait on each other's locks in opposite orders.
      const keys = [...changes.keys()].sort();
      for (const key of keys) {
        await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', ['campus-code:' + key]);
      }
      const recordRows = [];
      const recordGone = [];
      for (const key of keys) {
        const { set, gone } = changes.get(key);
        const cs = tables.get(key);
        if (cs) {
          await cs.writeRows(set.map(([, json]) => JSON.parse(json)), client);
          await cs.deleteRows(gone, client);
        } else {
          for (const [rid, json] of set) recordRows.push([key, rid, json]);
          for (const rid of gone) recordGone.push([key, rid]);
        }
        for (const [rid, json] of set) log_.push([key, rid, json]);
        for (const rid of gone) log_.push([key, rid, null]);
      }
      await upsertRecords(client, recordRows);
      if (recordGone.length) {
        await client.query(
          `DELETE FROM app_records a USING unnest($1::text[], $2::text[]) AS t(k, r)
           WHERE a.key = t.k AND a.rid = t.r`,
          [recordGone.map(x => x[0]), recordGone.map(x => x[1])]
        );
      }
      const seqs = [];
      for (let i = 0; i < log_.length; i += 500) {
        const part = log_.slice(i, i + 500);
        const { rows } = await client.query(
          `INSERT INTO app_changes (instance, key, rid, data)
           SELECT $1, k, r, d::json FROM unnest($2::text[], $3::text[], $4::text[]) AS t(k, r, d)
           RETURNING seq`,
          [instanceId, part.map(x => x[0]), part.map(x => x[1]), part.map(x => x[2])]
        );
        seqs.push(...rows.map(r => Number(r.seq)));
      }
      await client.query('COMMIT');
      // Only now is it written: a failed write leaves the snapshot alone, so the next one
      // tries again with whatever has changed since.
      log_.forEach(([key, rid, json], i) => {
        if (!snapshot.has(key)) snapshot.set(key, new Map());
        if (json === null) snapshot.get(key).delete(rid); else snapshot.get(key).set(rid, json);
        writtenSeq.set(seqKey(key, rid), seqs[i]);
        if (seqs[i] > newestWritten) newestWritten = seqs[i];
      });
      lastError = null;
      return log_.length;
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  }

  // Resolves once everything changed before the call is written, to the newest change number
  // this copy has written. Calls that arrive while a write is waiting to start share it, so a
  // burst of requests costs one write, not one each.
  let waiting = null;
  function flush() {
    clearTimeout(timer);
    timer = null;
    oldestPending = null;
    if (waiting) return waiting;
    waiting = queue.then(() => { waiting = null; return write(); }).catch(err => {
      waiting = null;
      lastError = err.message;
      log.error('Saving changes failed (will retry):', err.message);
      return 0;
    }).then(() => newestWritten);
    queue = waiting;
    return waiting;
  }

  // Numbers below maxSeen not seen yet: a change can be numbered before another that commits
  // after it. They are asked for again for a few seconds; a number that never turns up
  // belonged to a write that was rolled back.
  function noteHoles(from, to, now) {
    for (let s = from + 1; s < to; s += 1) if (!holes.has(s)) holes.set(s, now);
  }

  // One read of the log at a time, shared by the timer and by requests waiting to catch up.
  function poll() {
    polling ||= readChanges().finally(() => { polling = null; });
    return polling;
  }

  // The changes the other copies made since the last poll, applied here.
  async function readChanges() {
    const now = Date.now();
    for (const [seq, since] of holes) if (now - since > HOLE_WAIT_MS) holes.delete(seq);
    const { rows } = await pool.query(
      `SELECT seq, instance, key, rid, data FROM app_changes
       WHERE seq > $1 OR seq = ANY($2::bigint[]) ORDER BY seq LIMIT 5000`,
      [maxSeen, [...holes.keys()]]
    );
    let count = 0;
    for (const row of rows) {
      const seq = Number(row.seq);
      if (holes.has(seq)) holes.delete(seq);
      else if (seq > maxSeen) { noteHoles(maxSeen, seq, now); maxSeen = seq; }
      if (row.instance === instanceId) continue;
      const { key, rid, data } = row;
      const k = seqKey(key, rid);
      if ((writtenSeq.get(k) || 0) > seq) continue;    // this copy already has a newer one
      const current = rowsNow(key).get(rid);
      const known = snapshot.get(key)?.get(rid);
      // Changed here and not written yet: this copy's write comes next and wins, as the later one.
      if (current !== known) continue;
      applyChange(store, key, rid, data);
      if (!snapshot.has(key)) snapshot.set(key, new Map());
      if (data === null) snapshot.get(key).delete(rid); else snapshot.get(key).set(rid, JSON.stringify(data));
      writtenSeq.set(k, seq);
      count += 1;
    }
    lastPollAt = new Date().toISOString();
    lastPollOk = now;
    pollError = null;
    return count;
  }

  // Timed jobs run on one copy only: the one holding the lease, renewed every few seconds.
  // A lease rather than a session advisory lock, because a pooled connection (Neon's pooler,
  // PgBouncer) does not keep a session for us.
  async function renewLease() {
    const { rows } = await pool.query(
      `INSERT INTO app_leader (name, instance, expires_at) VALUES ('main', $1, now() + make_interval(secs => $2))
       ON CONFLICT (name) DO UPDATE SET instance = EXCLUDED.instance, expires_at = EXCLUDED.expires_at
       WHERE app_leader.instance = EXCLUDED.instance OR app_leader.expires_at < now()
       RETURNING instance`,
      [instanceId, leaseSeconds]
    );
    const was = leader;
    leader = rows.length > 0;
    if (leader && !was) log.log?.(`Cluster: ${instanceId} now runs the timed jobs.`);
    if (leader) {
      await pool.query(`DELETE FROM app_changes WHERE at < now() - make_interval(mins => $1)`, [keepChangesMinutes]);
    }
    return leader;
  }

  return {
    get instanceId() { return instanceId; },
    get isLeader() { return leader; },
    get lastError() { return lastError || pollError; },
    get lastPollAt() { return lastPollAt; },
    get ready() { return !stopped; },

    async init() {
      await createSchema();
      // Remember where the log stands before loading, so nothing written meanwhile is missed.
      const { rows: [top] } = await pool.query('SELECT coalesce(max(seq), 0) AS seq FROM app_changes');
      maxSeen = Number(top.seq);
      const { rows: recent } = await pool.query('SELECT seq FROM app_changes WHERE seq > $1 ORDER BY seq', [Math.max(0, maxSeen - 1000)]);
      let prev = Math.max(0, maxSeen - 1000);
      for (const r of recent) { noteHoles(prev, Number(r.seq), Date.now()); prev = Number(r.seq); }
      const state = await loadOrSeed();
      for (const key of Object.keys(store)) snapshot.set(key, rowsNow(key));
      await renewLease().catch(err => log.error('Cluster: lease failed:', err.message));
      return state;
    },

    start() {
      const tick = async () => {
        if (stopped) return;
        try { await poll(); } catch (err) { pollError = err.message; log.error('Cluster: reading changes failed:', err.message); }
        // Changes are kept for keepChangesMinutes. A copy that could not read them for half
        // that long may have missed some for good, so it asks to be restarted and load afresh.
        if (Date.now() - lastPollOk > (keepChangesMinutes * 60_000) / 2) {
          pollError = 'This copy could not read other copies\' changes for too long and must restart.';
          onStale();
          return;
        }
        if (!stopped) pollTimer = setTimeout(tick, pollMs);
      };
      pollTimer = setTimeout(tick, pollMs);
      leaseTimer = setInterval(() => renewLease().catch(err => {
        leader = false;
        log.error('Cluster: lease failed:', err.message);
      }), Math.max(1000, (leaseSeconds * 1000) / 3));
      pollTimer.unref?.();
      leaseTimer.unref?.();
    },

    // Call after any request that may have changed data. Batches bursts, but never holds a
    // change back longer than maxWaitMs.
    scheduleFlush() {
      if (oldestPending === null) oldestPending = Date.now();
      if (Date.now() - oldestPending >= maxWaitMs) return flush();
      clearTimeout(timer);
      timer = setTimeout(flush, debounceMs);
    },

    flush,
    poll,

    // Has this copy got change number `seq` (or is it older than anything kept)?
    has(seq) { return seq <= maxSeen && !holes.has(seq); },

    // A request from a browser that last saved change `seq`, perhaps on another copy: read the
    // log until this copy has it, so the person sees their own change. Gives up after
    // timeoutMs and answers with what it has rather than not at all.
    async catchUp(seq, timeoutMs = 3000) {
      const until = Date.now() + timeoutMs;
      while (!this.has(seq) && Date.now() < until) {
        try { await poll(); } catch { /* the timer's poll reports read failures */ }
        if (!this.has(seq)) await new Promise(r => setTimeout(r, 25));
      }
      return this.has(seq);
    },
    renewLease,

    async stop() {
      stopped = true;
      clearTimeout(pollTimer);
      clearInterval(leaseTimer);
      await flush();
      if (leader) await pool.query(`DELETE FROM app_leader WHERE name = 'main' AND instance = $1`, [instanceId]).catch(() => {});
      leader = false;
    }
  };
}
