// Moves the demonstration data's dates forward by a whole number of days, keeping every
// interval between them exactly as it was.
//
// The seeded submissions are dated 5 to 8 March 2026. Everything on the panels that looks at
// a window -- the thirty-day growth cards, the daily activity chart, the coding streak -- was
// therefore correctly reporting nothing, because nothing had happened for nine months. The
// screens were right and useless at the same time, which is the hardest kind of problem to
// notice: there was nothing to fix in the code.
//
// This invents no activity. Every record keeps its own date, shifted by one offset, so the
// four-day burst of ten submissions stays a four-day burst of ten submissions and lands in
// the recent past instead of last spring. Relative order, gaps and durations are untouched,
// so a submission still falls inside its assessment's window.
//
// Only the old cluster moves. The dates in this database fall into two groups with a clean
// gap between them: a seeded set running January to April 2026, and a recent set from
// November and December -- the lab experiments, which the seed dates relative to the moment
// it runs, and the enrolments and notifications created in the last few days. Shifting those
// forward as well would push them into 2027, so anything dated after the cutoff is left
// exactly where it is.
//
// Three things are deliberately not shifted:
//
//   auditLogs     the record of who did what and when. Moving those timestamps would be
//                 falsifying the one thing on this system that exists to be relied on.
//   serverStarts  when this process actually started. It did not start then.
//   anything after the cutoff, as above.
//
// The shift is a whole number of days so weekday patterns survive it, and it is reversible:
// run it again with the negative of the same number.
//
// Run with the server stopped.
//   node scripts/shift-demo-dates.mjs            # report what it would do
//   node scripts/shift-demo-dates.mjs --apply    # do it
//   node scripts/shift-demo-dates.mjs --days 268 --apply
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import pg from 'pg';

const APPLY = process.argv.includes('--apply');
const daysArg = process.argv.indexOf('--days');
const EXPLICIT_DAYS = daysArg > -1 ? Number(process.argv[daysArg + 1]) : null;

// Where the most recent submission should land. Yesterday rather than today, so "today" is
// genuinely empty on the charts and a streak has to be earned rather than handed over.
const TARGET_DAYS_AGO = 1;

const SKIP = new Set(['auditLogs', 'audit_logs', 'serverStarts', 'server_starts']);

// Everything dated on or before this moves; everything after it stays. It sits in the gap
// between the two clusters, so neither is split.
const cutoffArg = process.argv.indexOf('--cutoff');
const CUTOFF = Date.parse(cutoffArg > -1 ? process.argv[cutoffArg + 1] : '2026-06-01T00:00:00Z');
const ISO = /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/;

const cs = process.env.DATABASE_URL;
if (!cs) { console.error('DATABASE_URL is not set.'); process.exit(1); }
const pool = new pg.Pool({
  connectionString: cs.replace('sslmode=require', 'sslmode=verify-full'),
  ssl: { rejectUnauthorized: false }, max: 2
});

const { rows: state } = await pool.query(`SELECT id, data FROM app_state`);
const main = state.find(r => r.id === 'main') || state[0];
if (!main) { console.error('No app_state row to read.'); process.exit(1); }

// The offset is chosen from the submissions, because they are what the windowed figures
// count. Everything else moves by the same amount so nothing comes loose from anything else.
const submissions = Array.isArray(main.data?.submissions) ? main.data.submissions : [];
const latest = submissions
  .map(s => Date.parse(s?.submittedAt))
  .filter(Number.isFinite)
  .sort((a, b) => b - a)[0];

let days = EXPLICIT_DAYS;
if (days === null) {
  if (!Number.isFinite(latest)) {
    console.error('No dated submissions to measure the shift from. Pass --days explicitly.');
    process.exit(1);
  }
  const target = Date.now() - TARGET_DAYS_AGO * 86400_000;
  days = Math.round((target - latest) / 86400_000);
}

if (!Number.isFinite(days) || days === 0) {
  console.log('Nothing to shift.');
  await pool.end();
  process.exit(0);
}

const offsetMs = days * 86400_000;
console.log(`Shifting every demonstration date forward by ${days} days.`);
if (Number.isFinite(latest)) {
  console.log(`  most recent submission: ${new Date(latest).toISOString().slice(0, 10)}`
    + ` -> ${new Date(latest + offsetMs).toISOString().slice(0, 10)}`);
}
console.log(`  cutoff: dates after ${new Date(CUTOFF).toISOString().slice(0, 10)} stay where they are`);
console.log(`  not shifted: ${[...SKIP].join(', ')}`);
console.log();

let moved = 0, kept = 0, examples = [];

function shift(value) {
  if (typeof value !== 'string' || !ISO.test(value)) return value;
  const at = Date.parse(value);
  if (!Number.isFinite(at)) return value;
  if (at > CUTOFF) { kept++; return value; }
  moved++;
  const next = new Date(at + offsetMs);
  // A date-only string stays date-only, so an academic year or a due date does not sprout a
  // time it never had.
  const out = value.length <= 10 ? next.toISOString().slice(0, 10) : next.toISOString();
  if (examples.length < 8) examples.push(`${value} -> ${out}`);
  return out;
}

function walk(node) {
  if (Array.isArray(node)) return node.map(walk);
  if (node && typeof node === 'object') {
    const out = {};
    for (const [key, value] of Object.entries(node)) out[key] = walk(value);
    return out;
  }
  return shift(node);
}

for (const row of state) {
  const doc = row.data;
  if (!doc || typeof doc !== 'object') continue;

  const next = {};
  for (const [key, value] of Object.entries(doc)) {
    next[key] = SKIP.has(key) ? value : walk(value);
  }

  if (APPLY) {
    await pool.query(`UPDATE app_state SET data = $2, updated_at = now() WHERE id = $1`,
      [row.id, JSON.stringify(next)]);
  }
  console.log(`app_state ${row.id}: ${moved} date(s) ${APPLY ? 'shifted' : 'would shift'},`
    + ` ${kept} left alone as already recent.`);
}

for (const line of examples) console.log(`    ${line}`);

// The collections with tables of their own keep their own copies of these dates, in real
// timestamp columns and in the jsonb the row carries.
const { rows: cols } = await pool.query(
  `SELECT table_name, column_name FROM information_schema.columns
   WHERE table_schema = 'public' AND data_type LIKE 'timestamp%' AND table_name <> 'app_state'`);

const byTable = new Map();
for (const { table_name, column_name } of cols) {
  if (SKIP.has(table_name)) continue;
  if (column_name === 'updated_at' || column_name === 'created_at_row') continue;
  if (!byTable.has(table_name)) byTable.set(table_name, []);
  byTable.get(table_name).push(column_name);
}

const cutoffIso = new Date(CUTOFF).toISOString();

for (const [table, columns] of byTable) {
  // Per column, because one row can hold both an old date and a recent one -- an assessment
  // starting in March and closing in December, say. Shifting the pair together would move
  // the close date into next year; shifting neither would leave the window in the past.
  const sets = columns
    .map(c => `${c} = CASE WHEN ${c} <= $2 THEN ${c} + ($1 || ' days')::interval ELSE ${c} END`)
    .join(', ');
  const where = columns.map(c => `${c} <= $1`).join(' OR ');
  const { rowCount } = APPLY
    ? await pool.query(`UPDATE ${table} SET ${sets} WHERE ${columns.map(c => `${c} <= $2`).join(' OR ')}`,
        [String(days), cutoffIso])
    : await pool.query(`SELECT 1 FROM ${table} WHERE ${where}`, [cutoffIso]);
  if (rowCount) {
    console.log(`${table}: ${rowCount} row(s) ${APPLY ? 'shifted' : 'would shift'} (${columns.join(', ')})`);
  }
}

// The jsonb each collection row carries is the record the server reads back, so it has to
// move with the columns. Rewritten from the shifted app_state copy would be wrong -- these
// tables are the source of truth for their collections -- so it is shifted in place.
if (APPLY) {
  for (const [table] of byTable) {
    const { rows } = await pool.query(`SELECT id, data FROM ${table}`);
    for (const row of rows) {
      if (!row.data || typeof row.data !== 'object') continue;
      moved = 0; examples = [];
      const next = walk(row.data);
      if (!moved) continue;
      await pool.query(`UPDATE ${table} SET data = $2 WHERE id = $1`, [row.id, JSON.stringify(next)]);
    }
  }
  console.log('\nThe jsonb each collection row carries has been shifted to match its columns.');
}

// A shift that inverts a window is worse than no shift, so it is checked rather than assumed.
const { rows: windows } = await pool.query(
  `SELECT id, starts_at, ends_at FROM assessments
   WHERE starts_at IS NOT NULL AND ends_at IS NOT NULL AND starts_at > ends_at`);
if (windows.length) {
  console.error(`\n${windows.length} assessment(s) now start after they end:`);
  for (const w of windows) console.error(`  ${w.id}: ${w.starts_at} -> ${w.ends_at}`);
  console.error(`Undo with: node scripts/shift-demo-dates.mjs --days ${-days} --apply`);
} else {
  console.log('\nChecked: no assessment starts after it ends.');
}

console.log(`\n${APPLY ? 'Done' : 'Re-run with --apply to make the changes'}.`);
console.log(`To undo: node scripts/shift-demo-dates.mjs --days ${-days} --apply`);

await pool.end();
