// One-off cleanup: removes the contests and submissions created while proving the contest
// feature against the live app. The contests are named "(test)"; the submissions are the
// ones two real students made answering them, which would otherwise count towards their
// points, streaks and place on the leaderboard. Run with the server stopped.
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import pg from 'pg';

// Only contests named this way, and only submissions from the day the proof ran, so that
// nothing anybody actually did can be caught by mistake.
const TITLE_MARK = '(test)';
const DAY = '2026-12-02';

const cs = process.env.DATABASE_URL;
if (!cs) { console.error('DATABASE_URL is not set.'); process.exit(1); }
const pool = new pg.Pool({
  connectionString: cs.replace('sslmode=require', 'sslmode=verify-full'),
  ssl: { rejectUnauthorized: false }, max: 2
});

const { rows: contests } = await pool.query(
  `SELECT id, title FROM contests WHERE title LIKE $1`, [`%${TITLE_MARK}`]
);
for (const row of contests) console.log(`  ${row.id}  ${row.title}`);
const { rowCount: contestsGone } = await pool.query(
  `DELETE FROM contests WHERE title LIKE $1`, [`%${TITLE_MARK}`]
);
console.log(`Removed ${contestsGone} contests from the contests table.`);

const { rowCount: subsGone } = await pool.query(
  `DELETE FROM submissions WHERE submitted_at::date = $1::date`, [DAY]
);
console.log(`Removed ${subsGone} submissions made on ${DAY}.`);

const ids = new Set(contests.map(c => c.id));
const { rows: state } = await pool.query(`SELECT id, data FROM app_state`);
for (const row of state) {
  const doc = row.data;
  let changed = false;

  if (Array.isArray(doc.contests)) {
    const before = doc.contests.length;
    doc.contests = doc.contests.filter(c => !ids.has(c.id) && !String(c.title || '').endsWith(TITLE_MARK));
    if (doc.contests.length !== before) {
      console.log(`Removed ${before - doc.contests.length} contests from the app_state document.`);
      changed = true;
    }
  }

  if (Array.isArray(doc.submissions)) {
    const before = doc.submissions.length;
    doc.submissions = doc.submissions.filter(s => !String(s.submittedAt || '').startsWith(DAY));
    if (doc.submissions.length !== before) {
      console.log(`Removed ${before - doc.submissions.length} submissions from the app_state document.`);
      changed = true;
    }
  }

  if (changed) {
    await pool.query(`UPDATE app_state SET data = $2, updated_at = now() WHERE id = $1`, [row.id, JSON.stringify(doc)]);
  }
}

await pool.end();
