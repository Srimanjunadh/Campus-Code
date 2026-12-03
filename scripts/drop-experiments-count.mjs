// Removes the stored `experimentsCount` from the lab records.
//
// Nothing reads it any more: both lab cards, the student labs route and /api/labs all count
// the experiments that are actually set. But four of the five labs still carry the number six
// in their stored record while having no experiments at all, so the field sits in the database
// as a figure that disagrees with the records beside it, waiting for the next person to read
// it because it looks authoritative.
//
// Dry run by default. Pass --apply to write.
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import pg from 'pg';

const APPLY = process.argv.includes('--apply');
const { DATABASE_URL } = process.env;
if (!DATABASE_URL) {
  console.error('DATABASE_URL is not set, so there is nothing to clean up.');
  process.exit(1);
}

const pool = new pg.Pool({ connectionString: DATABASE_URL, ssl: { rejectUnauthorized: false } });

try {
  const { rows } = await pool.query(
    `SELECT id, name, code, experiments_count, data FROM labs ORDER BY code`
  );

  const experiments = await pool.query(`SELECT lab_id, count(*)::int AS n FROM experiments GROUP BY lab_id`);
  const actual = new Map(experiments.rows.map(r => [r.lab_id, r.n]));

  console.log(`${rows.length} lab${rows.length === 1 ? '' : 's'}:\n`);
  let stale = 0;
  for (const r of rows) {
    const claimed = r.experiments_count ?? (r.data || {}).experimentsCount ?? null;
    const have = actual.get(r.id) || 0;
    const disagrees = claimed !== null && claimed !== have;
    if (disagrees) stale += 1;
    console.log(
      `  ${String(r.code || r.id).padEnd(8)} claims ${claimed === null ? 'nothing' : claimed}` +
      `, has ${have}${disagrees ? '   <-- disagrees' : ''}`
    );
  }

  console.log(`\n${stale} record${stale === 1 ? '' : 's'} carry a count that disagrees with the experiments on record.`);

  if (!APPLY) {
    console.log('\nDry run. Pass --apply to drop the column and the jsonb key.');
  } else {
    // The jsonb key first, then the column: if the second fails, the first is still correct
    // and the field is simply absent from both places on the next write.
    const a = await pool.query(`UPDATE labs SET data = data - 'experimentsCount' WHERE data ? 'experimentsCount'`);
    console.log(`\nRemoved the jsonb key from ${a.rowCount} record${a.rowCount === 1 ? '' : 's'}.`);
    await pool.query(`ALTER TABLE labs DROP COLUMN IF EXISTS experiments_count`);
    console.log('Dropped the experiments_count column.');
  }
} finally {
  await pool.end();
}
