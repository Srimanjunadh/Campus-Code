// One-off cleanup: removes the test accounts created while proving the n8n student
// CSV import workflow end to end. Run with the server stopped.
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import pg from 'pg';

const MARK = 'test@campuscode.local';
const cs = process.env.DATABASE_URL;
if (!cs) { console.error('DATABASE_URL is not set.'); process.exit(1); }
const pool = new pg.Pool({
  connectionString: cs.replace('sslmode=require', 'sslmode=verify-full'),
  ssl: { rejectUnauthorized: false }, max: 2
});

const { rows } = await pool.query(`SELECT id, email FROM users WHERE email LIKE $1`, [`%${MARK}%`]);
for (const row of rows) {
  await pool.query(`DELETE FROM users WHERE id = $1`, [row.id]);
  console.log(`Removed ${row.id} (${row.email}) from the users table.`);
}
if (!rows.length) console.log('No such account in the users table.');

const { rows: state } = await pool.query(`SELECT id, data FROM app_state`);
for (const row of state) {
  const doc = row.data;
  if (!Array.isArray(doc.users)) continue;
  const before = doc.users.length;
  doc.users = doc.users.filter(u => !String(u.email || '').includes(MARK));
  if (doc.users.length !== before) {
    await pool.query(`UPDATE app_state SET data = $2, updated_at = now() WHERE id = $1`, [row.id, JSON.stringify(doc)]);
    console.log(`Removed ${before - doc.users.length} from the app_state document (${row.id}).`);
  }
}

await pool.end();
