// One-off cleanup: removes the two test guardian links, and the messages written about a real
// student while proving that a parent only hears about them once they have agreed to it.
// The student is real; the guardian is not, and her record should not say otherwise.
// Run with the server stopped.
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import pg from 'pg';

// By id, so nothing else can be caught by mistake.
const LINKS = ['gl-2caecdbbb459', 'gl-450838769b90'];

const cs = process.env.DATABASE_URL;
if (!cs) { console.error('DATABASE_URL is not set.'); process.exit(1); }
const pool = new pg.Pool({
  connectionString: cs.replace('sslmode=require', 'sslmode=verify-full'),
  ssl: { rejectUnauthorized: false }, max: 2
});

const dropped = {};
for (const [table, column] of [['guardian_messages', 'link_id'], ['guardian_links', 'id']]) {
  try {
    const { rowCount } = await pool.query(`DELETE FROM ${table} WHERE ${column} = ANY($1::text[])`, [LINKS]);
    dropped[table] = rowCount;
  } catch (err) {
    console.log(`${table}: ${err.message}`);
  }
}
for (const [table, count] of Object.entries(dropped)) console.log(`Removed ${count} from ${table}.`);

const { rows: state } = await pool.query(`SELECT id, data FROM app_state`);
for (const row of state) {
  const doc = row.data;
  let changed = 0;
  if (Array.isArray(doc.guardianLinks)) {
    const before = doc.guardianLinks.length;
    doc.guardianLinks = doc.guardianLinks.filter(l => !LINKS.includes(l.id));
    changed += before - doc.guardianLinks.length;
  }
  if (Array.isArray(doc.guardianMessages)) {
    const before = doc.guardianMessages.length;
    doc.guardianMessages = doc.guardianMessages.filter(m => !LINKS.includes(m.linkId));
    changed += before - doc.guardianMessages.length;
  }
  if (changed) {
    await pool.query(`UPDATE app_state SET data = $2, updated_at = now() WHERE id = $1`, [row.id, JSON.stringify(doc)]);
    console.log(`Removed ${changed} record(s) from the app_state document (${row.id}).`);
  }
}

await pool.end();
