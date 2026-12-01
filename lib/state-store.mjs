// Saves Campus Code's in-memory store to PostgreSQL as one JSON document, and loads it on start.
// This is a stepping stone: it makes data survive restarts now, while features move to
// relational tables one at a time (see .claude/agents/campus-persistence-migrator.md).
import bcrypt from 'bcryptjs';

const STATE_ID = 'main';

export function createStateStore(pool, store, { debounceMs = 1000, log = console } = {}) {
  let ready = false;
  let timer = null;
  let saving = Promise.resolve();

  // Plain-text passwords never go to the database: hash them and drop the plain copy.
  async function hashPlainPasswords() {
    for (const user of store.users || []) {
      if (user.password && !user.passwordHash) {
        user.passwordHash = await bcrypt.hash(String(user.password), 10);
      }
      if (user.passwordHash) delete user.password;
    }
  }

  async function save() {
    if (!ready) return;
    saving = saving.then(async () => {
      await hashPlainPasswords();
      await pool.query(
        `INSERT INTO app_state (id, data, updated_at) VALUES ($1, $2, now())
         ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
        [STATE_ID, JSON.stringify(store)]
      );
    }).catch(err => log.error('Saving app state failed:', err.message));
    return saving;
  }

  return {
    get ready() { return ready; },

    // Creates the table if needed (additive only), then loads the saved state or saves the seed data.
    async init() {
      if (!pool) return false;
      try {
        await pool.query(`CREATE TABLE IF NOT EXISTS app_state (
          id text PRIMARY KEY,
          data jsonb NOT NULL,
          updated_at timestamptz NOT NULL DEFAULT now()
        )`);
        const { rows } = await pool.query('SELECT data FROM app_state WHERE id = $1', [STATE_ID]);
        if (rows[0]) Object.assign(store, rows[0].data);
        ready = true;
        if (!rows[0]) await save();
        return true;
      } catch (err) {
        log.error('Database unavailable, data will NOT be saved:', err.message);
        return false;
      }
    },

    // Call after any request that may have changed data; saves are batched.
    scheduleSave() {
      if (!ready) return;
      clearTimeout(timer);
      timer = setTimeout(save, debounceMs);
    },

    async flush() {
      clearTimeout(timer);
      await save();
    }
  };
}
