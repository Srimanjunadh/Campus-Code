// One-off cleanup: removes the practice submission and the vivas created against a real
// student's record while proving that a spoken viva asks about her own code and that nothing
// it produces counts until a lecturer confirms it.
//
// The submission would otherwise count towards her points and streak, and a stored viva
// outcome against a real student is the one thing this feature must never leave lying around
// unearned. Run with the server stopped.
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import pg from 'pg';

// Filled in from the proof's own closing lines, so nothing else can be caught by mistake.
const VIVAS = process.argv.slice(2).filter(a => a.startsWith('viva-'));
const SUBMISSIONS = process.argv.slice(2).filter(a => a.startsWith('sub-'));

if (!VIVAS.length && !SUBMISSIONS.length) {
  console.error('Pass the viva and submission ids the proof printed, e.g.:');
  console.error('  node scripts/remove-viva-test-data.mjs viva-abc123 sub-1796...');
  process.exit(1);
}

const cs = process.env.DATABASE_URL;
if (!cs) { console.error('DATABASE_URL is not set.'); process.exit(1); }
const pool = new pg.Pool({
  connectionString: cs.replace('sslmode=require', 'sslmode=verify-full'),
  ssl: { rejectUnauthorized: false }, max: 2
});

for (const [table, ids] of [['vivas', VIVAS], ['submissions', SUBMISSIONS]]) {
  if (!ids.length) continue;
  try {
    const { rowCount } = await pool.query(`DELETE FROM ${table} WHERE id = ANY($1::text[])`, [ids]);
    console.log(`Removed ${rowCount} of ${ids.length} from ${table}.`);
  } catch (err) {
    console.log(`${table}: ${err.message}`);
  }
}

const { rows: state } = await pool.query(`SELECT id, data FROM app_state`);
for (const row of state) {
  const doc = row.data;
  let changed = 0;
  for (const [key, ids] of [['vivas', VIVAS], ['submissions', SUBMISSIONS]]) {
    if (!Array.isArray(doc[key]) || !ids.length) continue;
    const before = doc[key].length;
    doc[key] = doc[key].filter(x => !ids.includes(x.id));
    changed += before - doc[key].length;
  }
  if (changed) {
    await pool.query(`UPDATE app_state SET data = $2, updated_at = now() WHERE id = $1`, [row.id, JSON.stringify(doc)]);
    console.log(`Removed ${changed} record(s) from the app_state document (${row.id}).`);
  }
}

await pool.end();
