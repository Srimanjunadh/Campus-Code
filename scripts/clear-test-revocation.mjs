// One-off cleanup: clears the withdrawal flags set on CERT-CC-2026-SP020 while testing the
// public verification path. Run with the server stopped.
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import pg from 'pg';

const NUMBER = 'CERT-CC-2026-SP020';
const cs = process.env.DATABASE_URL;
if (!cs) { console.error('DATABASE_URL is not set.'); process.exit(1); }
const pool = new pg.Pool({
  connectionString: cs.replace('sslmode=require', 'sslmode=verify-full'),
  ssl: { rejectUnauthorized: false }, max: 2
});

const { rows } = await pool.query(
  `SELECT id, data FROM certificates WHERE upper(certificate_id) = $1`, [NUMBER]
);
if (!rows.length) { console.log(`${NUMBER} is not in the certificates table.`); await pool.end(); process.exit(0); }

for (const row of rows) {
  const data = { ...row.data };
  delete data.revokedAt;
  delete data.revokedReason;
  data.revokedAt = null;
  data.revokedReason = null;
  await pool.query(`UPDATE certificates SET data = $2, revoked_at = NULL, updated_at = now() WHERE id = $1`,
    [row.id, JSON.stringify(data)]);
  console.log(`Cleared the withdrawal on ${NUMBER} (row ${row.id}).`);
}

// The app_state document still holds a copy of every collection, so clear it there too.
const { rows: state } = await pool.query(`SELECT data FROM app_state WHERE id = 'singleton'`);
if (state.length) {
  const doc = state[0].data;
  let touched = 0;
  for (const cert of doc.certificates || []) {
    if (String(cert.certificateId || '').toUpperCase() === NUMBER && cert.revokedAt) {
      cert.revokedAt = null; cert.revokedReason = null; touched++;
    }
  }
  if (touched) {
    await pool.query(`UPDATE app_state SET data = $1, updated_at = now() WHERE id = 'singleton'`, [JSON.stringify(doc)]);
    console.log(`Cleared it in the app_state document as well (${touched} record).`);
  } else {
    console.log('The app_state document held no withdrawal for it.');
  }
}

await pool.end();
