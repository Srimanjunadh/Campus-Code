// One-off cleanup: removes the two placeholder student records created while proving that
// writes survive a restart and that the collection tables are really being written to.
//
// They were left deactivated rather than deleted, which seemed harmless until the department
// counts were rebuilt from the records: the head of department's overview counted active
// students and the department report counted all of them, so the two screens disagreed by
// exactly these two. A deactivated fixture is still a row somebody has to explain.
//
// Run with the server stopped.
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import pg from 'pg';

// Matched on the roll number prefix the proofs used, so nothing else can be caught by
// mistake. Pass other prefixes as arguments if a later proof leaves its own behind.
const PREFIXES = process.argv.slice(2).length ? process.argv.slice(2) : ['PERSIST-CHECK-', 'TABLE-CHECK-'];

const cs = process.env.DATABASE_URL;
if (!cs) { console.error('DATABASE_URL is not set.'); process.exit(1); }
const pool = new pg.Pool({
  connectionString: cs.replace('sslmode=require', 'sslmode=verify-full'),
  ssl: { rejectUnauthorized: false }, max: 2
});

const matches = u => PREFIXES.some(p => String(u.rollNumber || u.roll_number || '').startsWith(p));

let removed = 0;

const { rows } = await pool.query(`SELECT id, roll_number, email FROM users`);
for (const row of rows) {
  if (!PREFIXES.some(p => String(row.roll_number || '').startsWith(p))) continue;
  await pool.query(`DELETE FROM users WHERE id = $1`, [row.id]);
  console.log(`Removed ${row.id} (${row.roll_number}) from the users table.`);
  removed++;
}

const { rows: state } = await pool.query(`SELECT id, data FROM app_state`);
for (const row of state) {
  const doc = row.data;
  if (!Array.isArray(doc.users)) continue;
  const before = doc.users.length;
  doc.users = doc.users.filter(u => !matches(u));
  if (doc.users.length !== before) {
    await pool.query(`UPDATE app_state SET data = $2, updated_at = now() WHERE id = $1`, [row.id, JSON.stringify(doc)]);
    console.log(`Removed ${before - doc.users.length} from app_state ${row.id}.`);
    removed += before - doc.users.length;
  }
}

if (!removed) console.log('Nothing matched; there is nothing to clean up.');
await pool.end();
