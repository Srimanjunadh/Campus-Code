// Saves SmartCompile's in-memory store to PostgreSQL as one JSON document, and loads it on start.
// This is a stepping stone: it makes data survive restarts now, while features move to
// relational tables one at a time (see .claude/agents/campus-persistence-migrator.md).
import bcrypt from 'bcryptjs';

const STATE_ID = 'main';

// The marker saved in the document listing the collections that live in tables of their own.
export const IN_TABLES = '_inTables';

export function createStateStore(pool, store, { debounceMs = 1000, maxWaitMs = 5000, log = console, canSave = () => true } = {}) {
  let ready = false;
  let timer = null;
  let saving = Promise.resolve();
  // The collections whose tables are the source of truth (see collection-store.mjs). They are
  // left out of the document: it used to carry a second copy of every submission and audit
  // entry, and because the whole document is rewritten on every save, it grew with every code
  // run until each save held the server up.
  let omitKeys = () => [];
  // Whether saving works, for /api/health. lastError is null after a save that succeeded.
  let lastError = null;
  let lastSavedAt = null;
  // When the oldest change still waiting to be saved arrived, or null if nothing is waiting.
  let oldestPending = null;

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
    // canSave: with several copies of the server only one of them writes this document,
    // as a whole-state snapshot; the copies share changes through lib/cluster-sync.mjs.
    if (!ready || !canSave()) return;
    saving = saving.then(async () => {
      await hashPlainPasswords();
      await pool.query(
        `INSERT INTO app_state (id, data, updated_at) VALUES ($1, $2, now())
         ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
        [STATE_ID, JSON.stringify(documentOf(store, omitKeys()))]
      );
      lastError = null;
      lastSavedAt = new Date().toISOString();
    }).catch(err => {
      lastError = err.message;
      log.error('Saving app state failed:', err.message);
    });
    return saving;
  }

  return {
    get ready() { return ready; },
    get lastError() { return lastError; },
    get lastSavedAt() { return lastSavedAt; },

    // Which collections to leave out of the document: those whose tables are working.
    setOmitKeys(fn) { omitKeys = typeof fn === 'function' ? fn : () => []; },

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
        if (rows[0]) loadDocument(store, rows[0].data);
        ready = true;
        if (!rows[0]) await save();
        return true;
      } catch (err) {
        lastError = err.message;
        log.error('Database unavailable, data will NOT be saved:', err.message);
        return false;
      }
    },

    // Call after any request that may have changed data; saves are batched.
    //
    // This used to clear the timer on every call and set a new one, with nothing else. Under a
    // steady stream of writes -- a class submitting together, a bulk import, an exam finishing
    // -- each write pushed the save another second into the future, so the save never fired
    // while the writes kept coming. The busiest minute of the day was the minute during which
    // nothing was being persisted, which is the opposite of what a debounce is for.
    //
    // So the debounce still coalesces bursts, but it cannot defer a save indefinitely: once
    // the oldest unsaved change reaches maxWaitMs, the next call saves rather than waiting.
    scheduleSave() {
      if (!ready) return;
      if (oldestPending === null) oldestPending = Date.now();
      if (Date.now() - oldestPending >= maxWaitMs) {
        clearTimeout(timer);
        timer = null;
        oldestPending = null;
        return save();
      }
      clearTimeout(timer);
      timer = setTimeout(() => { oldestPending = null; save(); }, debounceMs);
    },

    async flush() {
      clearTimeout(timer);
      timer = null;
      oldestPending = null;
      await save();
    }
  };
}

/**
 * The document to save: the store without the collections that live in their own tables,
 * plus a note of which those are, so a later start knows an absent key means "in the table"
 * rather than "never saved".
 */
export function documentOf(store, omit = []) {
  if (!omit.length) return store;
  const doc = { ...store };
  for (const key of omit) delete doc[key];
  doc[IN_TABLES] = [...omit];
  return doc;
}

/**
 * Load a saved document into the store. A collection the document says lives in a table
 * starts empty here, and its table fills it. Without this it would keep the demo seed
 * data the process started with, and an empty table would then be filled from that.
 */
export function loadDocument(store, data) {
  const { [IN_TABLES]: inTables = [], ...rest } = data || {};
  Object.assign(store, rest);
  for (const key of inTables) if (!(key in rest)) store[key] = [];
  return store;
}
