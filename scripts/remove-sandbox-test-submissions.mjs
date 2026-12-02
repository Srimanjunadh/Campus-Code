// One-off cleanup: removes the practice submissions made against a real student's record
// while proving the self-hosted sandbox grades C, C++, Java and Python end to end.
// They would otherwise count towards her points, streak and place on the leaderboard.
// Run with the server stopped.
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import pg from 'pg';

// The eight submissions the proof made, by id, so nothing else can be caught by mistake.
const IDS = [
  'sub-1796187966295', 'sub-1796187968939', 'sub-1796187974390', 'sub-1796187979964',
  'sub-1796188180613', 'sub-1796188183257', 'sub-1796188188607', 'sub-1796188194717',
  // and the one made while checking the new editor's Run button in a browser.
  'sub-1796188722160'
];

const cs = process.env.DATABASE_URL;
if (!cs) { console.error('DATABASE_URL is not set.'); process.exit(1); }
const pool = new pg.Pool({
  connectionString: cs.replace('sslmode=require', 'sslmode=verify-full'),
  ssl: { rejectUnauthorized: false }, max: 2
});

const { rowCount } = await pool.query(`DELETE FROM submissions WHERE id = ANY($1::text[])`, [IDS]);
console.log(`Removed ${rowCount} of ${IDS.length} from the submissions table.`);

const { rows: state } = await pool.query(`SELECT id, data FROM app_state`);
for (const row of state) {
  const doc = row.data;
  if (!Array.isArray(doc.submissions)) continue;
  const before = doc.submissions.length;
  doc.submissions = doc.submissions.filter(s => !IDS.includes(s.id));
  if (doc.submissions.length !== before) {
    await pool.query(`UPDATE app_state SET data = $2, updated_at = now() WHERE id = $1`, [row.id, JSON.stringify(doc)]);
    console.log(`Removed ${before - doc.submissions.length} from the app_state document (${row.id}).`);
  }
}

await pool.end();
