// Small values that live for minutes: sign-ins started with a college's SSO or LMS and not yet
// finished, and LTI nonces already used. With one server they sit in memory. With several
// copies behind a load balancer the browser may come back to a different copy than the one
// it left, so with a database they are kept in a table that every copy can read.
//
// Both kinds have the same three operations, all async:
//   put(key, value, expiresAtMs)   remember until then
//   take(key)                      read and forget in one step (one state, one sign-in)
//   has(key)                       still remembered?

export function createShortLived(name, { pool = null, maxEntries = 5000 } = {}) {
  if (!pool) {
    const map = new Map();       // key -> { value, until }
    const sweep = (now = Date.now()) => { for (const [k, e] of map) if (e.until <= now) map.delete(k); };
    return {
      async put(key, value, until) { if (map.size > maxEntries) sweep(); map.set(String(key), { value, until }); },
      async take(key) {
        const e = map.get(String(key));
        map.delete(String(key));
        return e && e.until > Date.now() ? e.value : null;
      },
      async has(key) { const e = map.get(String(key)); return Boolean(e && e.until > Date.now()); },
      sweep
    };
  }
  let schema = null;
  const ensure = () => (schema ||= pool.query(`CREATE TABLE IF NOT EXISTS app_short_lived (
      kind text NOT NULL,
      key text NOT NULL,
      value jsonb NOT NULL,
      expires_at timestamptz NOT NULL,
      PRIMARY KEY (kind, key)
    )`).catch(err => { schema = null; throw err; }));
  return {
    async put(key, value, until) {
      await ensure();
      await pool.query(
        `INSERT INTO app_short_lived (kind, key, value, expires_at) VALUES ($1, $2, $3, to_timestamp($4 / 1000.0))
         ON CONFLICT (kind, key) DO UPDATE SET value = EXCLUDED.value, expires_at = EXCLUDED.expires_at`,
        [name, String(key), JSON.stringify(value ?? true), until]
      );
    },
    async take(key) {
      await ensure();
      const { rows } = await pool.query(
        'DELETE FROM app_short_lived WHERE kind = $1 AND key = $2 RETURNING value, expires_at > now() AS live',
        [name, String(key)]
      );
      return rows[0]?.live ? rows[0].value : null;
    },
    async has(key) {
      await ensure();
      const { rows } = await pool.query(
        'SELECT 1 FROM app_short_lived WHERE kind = $1 AND key = $2 AND expires_at > now()',
        [name, String(key)]
      );
      return rows.length > 0;
    },
    async sweep() {
      await ensure();
      await pool.query('DELETE FROM app_short_lived WHERE kind = $1 AND expires_at <= now()', [name]);
    }
  };
}
