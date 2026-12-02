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
//   indexes  [[name, 'expression'], ...]
//   before   optional async hook run over the records before every write

export function createCollectionStore(pool, store, spec, { log = console } = {}) {
  const { key, table, columns = [], indexes = [], before } = spec;
  const names = ['id', ...columns.map(c => c[0]), 'data'];
  let ready = false;
  let written = new Map();
  let queue = Promise.resolve();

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
    for (const [name, expression] of indexes) {
      await pool.query(`CREATE INDEX IF NOT EXISTS ${name} ON ${table} ${expression}`);
    }
  }

  async function upsert(list) {
    const holes = names.map((_, i) => '$' + (i + 1)).join(', ');
    const updates = names.slice(1).map(c => `${c} = EXCLUDED.${c}`).join(', ');
    for (const rec of list) {
      const row = toRow(rec);
      await pool.query(
        `INSERT INTO ${table} (${names.join(', ')}) VALUES (${holes})
         ON CONFLICT (id) DO UPDATE SET ${updates}, updated_at = now()`,
        row
      );
      written.set(String(rec.id), row[row.length - 1]);
    }
  }

  return {
    get key() { return key; },
    get table() { return table; },
    get ready() { return ready; },
    get count() { return written.size; },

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
        await upsert(records());
        return 'seeded';
      } catch (err) {
        log.error(`Table ${table} unavailable, ${key} stay in the app_state document:`, err.message);
        ready = false;
        return false;
      }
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
        return { written: changed.length, removed: gone.length };
      }).catch(err => {
        log.error(`Saving ${key} failed:`, err.message);
        return { written: 0, removed: 0 };
      });
      return queue;
    }
  };
}
