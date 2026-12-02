// Users as a real PostgreSQL table, kept in step with the in-memory store.
//
// Why it is built this way: server.mjs reads dbStore.users in 69 places, all of them
// synchronous array work. Rewriting those into SQL in one change would be a large,
// risky edit of a 7,400-line file. So this module makes the table the source of truth
// for loading and saving, while reads stay on the in-memory array:
//
//   boot   -> table exists? load the rows into store.users. Table empty? fill it from
//             whatever app_state held, so nothing is lost on the first run.
//   writes -> after each request, any user that changed is upserted, any user that
//             disappeared is deleted. Only the rows that actually changed are written.
//
// From here, individual endpoints can move their reads onto SQL one at a time without
// another migration, because the table is already correct and indexed.
import bcrypt from 'bcryptjs';

// The columns mirrored beside data (jsonb) so the database can filter and index on them.
const COLUMNS = ['id', 'tenant_id', 'department_id', 'role', 'email', 'roll_number', 'full_name', 'password_hash', 'active', 'data', 'created_at'];

function toRow(user) {
  return [
    String(user.id),
    user.tenantId ?? null,
    user.departmentId ?? null,
    user.role ?? null,
    user.email ?? null,
    user.rollNumber ?? null,
    user.fullName ?? user.name ?? null,
    user.passwordHash ?? null,
    user.active !== false,
    JSON.stringify(user),
    user.createdAt ?? null
  ];
}

export function createUsersStore(pool, store, { log = console } = {}) {
  let ready = false;
  // id -> the JSON we last wrote, so a sync only touches rows that really changed.
  let written = new Map();
  let syncing = Promise.resolve();

  // Plain-text passwords never reach the database: hash them and drop the plain copy.
  async function hashPlainPasswords() {
    for (const user of store.users || []) {
      if (user.password && !user.passwordHash) {
        user.passwordHash = await bcrypt.hash(String(user.password), 10);
      }
      if (user.passwordHash) delete user.password;
    }
  }

  async function createSchema() {
    await pool.query(`CREATE TABLE IF NOT EXISTS users (
      id            text PRIMARY KEY,
      tenant_id     text,
      department_id text,
      role          text,
      email         text,
      roll_number   text,
      full_name     text,
      password_hash text,
      active        boolean NOT NULL DEFAULT true,
      data          jsonb   NOT NULL,
      created_at    timestamptz,
      updated_at    timestamptz NOT NULL DEFAULT now()
    )`);
    await pool.query('CREATE INDEX IF NOT EXISTS users_tenant_role_idx ON users (tenant_id, role)');
    await pool.query('CREATE INDEX IF NOT EXISTS users_department_idx ON users (department_id)');
    await pool.query('CREATE INDEX IF NOT EXISTS users_email_idx ON users (lower(email))');
    await pool.query('CREATE INDEX IF NOT EXISTS users_roll_idx ON users (tenant_id, upper(roll_number))');
  }

  async function upsert(users) {
    for (const user of users) {
      const row = toRow(user);
      const holes = row.map((_, i) => '$' + (i + 1)).join(', ');
      const updates = COLUMNS.slice(1).map(c => `${c} = EXCLUDED.${c}`).join(', ');
      await pool.query(
        `INSERT INTO users (${COLUMNS.join(', ')}) VALUES (${holes})
         ON CONFLICT (id) DO UPDATE SET ${updates}, updated_at = now()`,
        row
      );
      written.set(String(user.id), row[9]);
    }
  }

  return {
    get ready() { return ready; },
    get count() { return written.size; },

    // Returns 'loaded' when users came out of the table, 'seeded' when the table was
    // empty and was filled from the in-memory store, or false when there is no database.
    async init() {
      if (!pool) return false;
      try {
        await createSchema();
        const { rows } = await pool.query('SELECT data FROM users');
        if (rows.length) {
          store.users = rows.map(r => r.data);
          written = new Map(store.users.map(u => [String(u.id), JSON.stringify(u)]));
          ready = true;
          return 'loaded';
        }
        ready = true;
        await hashPlainPasswords();
        await upsert(store.users || []);
        return 'seeded';
      } catch (err) {
        log.error('Users table unavailable, users stay in the app_state document:', err.message);
        ready = false;
        return false;
      }
    },

    // Writes through only what changed since the last sync. Safe to call after every request.
    async sync() {
      if (!ready) return { written: 0, removed: 0 };
      syncing = syncing.then(async () => {
        await hashPlainPasswords();
        const live = store.users || [];
        const changed = [];
        const seen = new Set();
        for (const user of live) {
          const id = String(user.id);
          seen.add(id);
          if (written.get(id) !== JSON.stringify(user)) changed.push(user);
        }
        const gone = [...written.keys()].filter(id => !seen.has(id));
        if (changed.length) await upsert(changed);
        if (gone.length) {
          await pool.query('DELETE FROM users WHERE id = ANY($1)', [gone]);
          for (const id of gone) written.delete(id);
        }
        return { written: changed.length, removed: gone.length };
      }).catch(err => {
        log.error('Saving users failed:', err.message);
        return { written: 0, removed: 0 };
      });
      return syncing;
    }
  };
}
