// One in-memory collection kept in step with one PostgreSQL table.
//
// The whole dataset used to live in a single app_state JSON document, which could not be
// queried or indexed. Collections move out of it one at a time, and they all need the same
// machinery, so it lives here once:
//
//   boot   -> rows in the table? load them into store[key].
//             table empty? fill it from whatever the document held, so nothing is lost.
//   writes -> after a request, upsert only the records that changed and delete the ones
//             that disappeared.
//
// Reads stay on the in-memory array, because server.mjs reads these collections in
// hundreds of synchronous places. Endpoints can then move onto SQL one at a time, with no
// further migration, because the table is already correct and indexed.
//
// A spec describes one collection:
//   key      the property on the store, e.g. 'courses'
//   table    the table name, e.g. 'courses'
//   columns  [[column, 'type', record => value], ...] mirrored beside data (jsonb) so the
//            database can filter and index on them
//   indexes  [[name, 'expression', { unique }?], ...]
//   before   optional async hook run over the records before every write

export function createCollectionStore(pool, store, spec, { log = console } = {}) {
  const { key, table, columns = [], indexes = [], before } = spec;
  const names = ['id', ...columns.map(c => c[0]), 'data'];
  let ready = false;
  let written = new Map();
  let queue = Promise.resolve();
  // Whether writing to the table works, for /api/health. null after a write that succeeded.
  let lastError = null;

  const records = () => store[key] || [];
  const toRow = rec => [String(rec.id), ...columns.map(([, , read]) => read(rec) ?? null), JSON.stringify(rec)];

  async function createSchema() {
    const defs = columns.map(([name, type]) => `${name} ${type}`).join(',\n      ');
    await pool.query(`CREATE TABLE IF NOT EXISTS ${table} (
      id text PRIMARY KEY,
      ${defs}${defs ? ',' : ''}
      data jsonb NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now()
    )`);
    // A column added to a spec later is added to a table that already exists.
    for (const [name, type] of columns) {
      await pool.query(`ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS ${name} ${type}`);
    }
    // A column whose type changed in the spec is widened to match, so a value the old
    // type could not hold (a fractional score in an integer column) stops being an error.
    const { rows: actual = [] } = await pool.query(
      `SELECT column_name, data_type FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = $1`, [table]
    );
    const nameOf = { text: 'text', boolean: 'boolean', integer: 'integer', numeric: 'numeric', timestamptz: 'timestamp with time zone', jsonb: 'jsonb' };
    for (const [name, type] of columns) {
      const found = actual.find(c => c.column_name === name);
      if (found && nameOf[type] && found.data_type !== nameOf[type]) {
        await pool.query(`ALTER TABLE ${table} ALTER COLUMN ${name} TYPE ${type} USING ${name}::${type}`);
        log.error?.(`Widened ${table}.${name} from ${found.data_type} to ${type}.`);
      }
    }
    for (const [name, expression, options = {}] of indexes) {
      // A unique index is a rule the database holds even when application code forgets it.
      // Needed where a duplicate row would not merely waste space but change a figure: two
      // rows enrolling one student on one course would inflate that course's cohort and so
      // deflate every completion percentage measured against it.
      const unique = options.unique ? 'UNIQUE ' : '';
      try {
        await pool.query(`CREATE ${unique}INDEX IF NOT EXISTS ${name} ON ${table} ${expression}`);
      } catch (err) {
        // A unique index cannot be created over rows that already violate it. Say which
        // index and let the rest of the schema finish, rather than failing the whole boot:
        // the duplicates have to be dealt with by hand, and a server that will not start
        // makes that harder.
        if (!options.unique) throw err;
        log.error?.(`Could not create unique index ${name} on ${table}: ${err.message}. `
          + `There are probably duplicate rows to remove first.`);
      }
    }
  }

  async function upsert(list, on = pool) {
    const holes = names.map((_, i) => '$' + (i + 1)).join(', ');
    const updates = names.slice(1).map(c => `${c} = EXCLUDED.${c}`).join(', ');
    for (const rec of list) {
      const row = toRow(rec);
      await on.query(
        `INSERT INTO ${table} (${names.join(', ')}) VALUES (${holes})
         ON CONFLICT (id) DO UPDATE SET ${updates}, updated_at = now()`,
        row
      );
      written.set(String(rec.id), row[row.length - 1]);
    }
  }

  // The first fill is all or nothing. A record the table cannot hold must not leave a
  // handful of rows behind, because the next start would read those few back as the whole
  // collection and the rest would be lost.
  async function seed(list) {
    if (typeof pool.connect !== 'function') return upsert(list);
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await upsert(list, client);
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      written.clear();
      throw err;
    } finally {
      client.release();
    }
  }

  // Many rows in one statement, for the multi-copy writer (cluster-sync.mjs), which writes
  // inside its own transaction and keeps its own record of what was written.
  async function writeMany(list, on) {
    const updates = names.slice(1).map(c => `${c} = EXCLUDED.${c}`).join(', ');
    for (let i = 0; i < list.length; i += 200) {
      const part = list.slice(i, i + 200);
      const values = [];
      const holes = part.map((rec, r) => {
        values.push(...toRow(rec));
        return '(' + names.map((_, c) => '$' + (r * names.length + c + 1)).join(', ') + ')';
      });
      await on.query(
        `INSERT INTO ${table} (${names.join(', ')}) VALUES ${holes.join(', ')}
         ON CONFLICT (id) DO UPDATE SET ${updates}, updated_at = now()`,
        values
      );
    }
  }

  return {
    get key() { return key; },
    get table() { return table; },
    get ready() { return ready; },
    get count() { return written.size; },
    get lastError() { return lastError; },

    // 'loaded' when records came out of the table, 'seeded' when the table was empty and
    // was filled from the in-memory store, or false when there is no usable database.
    async init() {
      if (!pool) return false;
      try {
        await createSchema();
        const { rows } = await pool.query(`SELECT ${names.join(', ')} FROM ${table}`);
        if (rows.length) {
          store[key] = rows.map(r => r.data);
          written = new Map(store[key].map(r => [String(r.id), JSON.stringify(r)]));
          ready = true;
          // A column added to the spec after these rows were written is still empty in
          // them, so rewrite only the rows whose mirrored columns no longer match.
          const stale = rows.filter(row => columns.some(([name, type, read]) => {
            if (type === 'timestamptz') return false; // the driver hands these back as dates
            const want = read(row.data);
            return (want ?? null) !== (row[name] ?? null) && String(want ?? '') !== String(row[name] ?? '');
          })).map(row => row.data);
          if (stale.length) await upsert(stale);
          return 'loaded';
        }
        ready = true;
        if (before) await before(records());
        await seed(records());
        return 'seeded';
      } catch (err) {
        log.error(`Table ${table} unavailable, ${key} stay in the app_state document:`, err.message);
        lastError = err.message;
        ready = false;
        return false;
      }
    },

    // For cluster-sync.mjs: runs the before-write hook (hashing plain passwords) on memory.
    async prepare() {
      if (ready && before) await before(records());
    },
    async writeRows(list, client) {
      if (list.length) await writeMany(list, client);
    },
    async deleteRows(ids, client) {
      if (ids.length) await client.query(`DELETE FROM ${table} WHERE id = ANY($1)`, [ids]);
    },

    // Writes through only what changed. Safe to call after every request.
    async sync() {
      if (!ready) return { written: 0, removed: 0 };
      queue = queue.then(async () => {
        if (before) await before(records());
        const changed = [];
        const seen = new Set();
        for (const rec of records()) {
          const id = String(rec.id);
          seen.add(id);
          if (written.get(id) !== JSON.stringify(rec)) changed.push(rec);
        }
        const gone = [...written.keys()].filter(id => !seen.has(id));
        if (changed.length) await upsert(changed);
        if (gone.length) {
          await pool.query(`DELETE FROM ${table} WHERE id = ANY($1)`, [gone]);
          for (const id of gone) written.delete(id);
        }
        lastError = null;
        return { written: changed.length, removed: gone.length };
      }).catch(err => {
        lastError = err.message;
        log.error(`Saving ${key} failed:`, err.message);
        return { written: 0, removed: 0 };
      });
      return queue;
    }
  };
}
