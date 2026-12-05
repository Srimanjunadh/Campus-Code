// Is the data actually being saved? Two questions, kept apart from server.mjs so they can be
// tested without a database:
//
//   at start   With DATABASE_URL set, the database must load. If it cannot be reached, or a
//              collection's table cannot be used, the server refuses to start. It used to log
//              one line and carry on in memory, serving a whole exam that it never saved and
//              that the next restart threw away, with nothing on screen to say so.
//   while up   /api/health says whether saving is working, so an uptime check (and the page's
//              own offline detection) notices when it stops.
//
// With no DATABASE_URL the app runs in memory on purpose (tests, the load test, a laptop),
// and neither check objects.

/**
 * Why the server must not start, or null when it may.
 * `collections` is [{ table, state }] where state is what the collection store's init returned
 * ('loaded', 'seeded', or false).
 */
export function bootPersistenceProblem({ databaseConfigured, stateLoaded, collections = [], allowWithoutDatabase = false, nodeEnv }) {
  if (!databaseConfigured) return null;
  // ALLOW_START_WITHOUT_DATABASE=true lets a development or test server start anyway (a test
  // that needs a DATABASE_URL present but no database behind it). Never on a live server.
  if (allowWithoutDatabase && (nodeEnv === 'development' || nodeEnv === 'test')) return null;
  const lines = [];
  if (!stateLoaded) {
    lines.push('DATABASE_URL is set, but the database could not be reached or read, so nothing would be saved.');
  }
  const failed = collections.filter(c => !c.state).map(c => c.table);
  if (stateLoaded && failed.length) {
    lines.push(`DATABASE_URL is set, but ${failed.length === 1 ? 'this table' : 'these tables'} could not be used: ${failed.join(', ')}.`);
  }
  if (!lines.length) return null;
  return [
    'SmartCompile is refusing to start, because it would not save anything.',
    ...lines,
    'The reason is in the error above. Check that the database is running, that DATABASE_URL is right, and that this server can reach it.',
    'To run without a database on purpose (a laptop, a test), remove DATABASE_URL: the app then keeps data in memory only.'
  ].join('\n');
}

/**
 * What /api/health says about saving. `stores` are the state store and the collection stores;
 * each has a lastError (null when its last write worked).
 *   not-configured   no DATABASE_URL: in memory on purpose
 *   saving           the last writes worked
 *   failing          a write is failing, so changes are not being kept
 */
export function databaseHealth({ databaseConfigured, stores = [] }) {
  if (!databaseConfigured) return { ok: true, database: 'not-configured' };
  const failing = stores.some(s => s && s.lastError);
  return failing ? { ok: false, database: 'failing' } : { ok: true, database: 'saving' };
}
