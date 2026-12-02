// One-off cleanup: removes the records left behind by two runs of the university-onboarding
// proof, on 2026-12-02 at 05:03:12 and 05:03:57.
//
// Each run created a university called Metropolitan Tech University with its own departments,
// classes, courses, a head of department and a candidate account, plus a contest assessment.
// Nothing about them was wrong, but they are fixtures, and they were distorting the figures
// they sat in: the super admin overview reported "2 new universities" in the last thirty days
// (the same fixture twice), "4 new users" (two fixtures and one person's account created
// twice), and a duplicate CS501 appeared on the Computer Science course list.
//
// I had reported the duplicate Metropolitan Tech as pre-existing demo data. It was not. Both
// copies are mine, and so is everything this removes. The seed has four universities --
// CampusCode, Apex, Rivermount and Lakeside -- and that is what the data goes back to.
//
// Matched on the millisecond timestamps those two runs put in every id they generated, so
// nothing else can be caught by accident, and on the two tenant ids for records that
// reference them without carrying the timestamp themselves.
//
// Run with the server stopped. Pass --apply to make the changes; without it, it only reports.
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import pg from 'pg';

const APPLY = process.argv.includes('--apply');
const STAMPS = process.argv.filter(a => /^\d{13}$/.test(a));
const stamps = STAMPS.length ? STAMPS : ['1796187792', '1796187837'];

const cs = process.env.DATABASE_URL;
if (!cs) { console.error('DATABASE_URL is not set.'); process.exit(1); }
const pool = new pg.Pool({
  connectionString: cs.replace('sslmode=require', 'sslmode=verify-full'),
  ssl: { rejectUnauthorized: false }, max: 2
});

const hasStamp = value => stamps.some(stamp => String(value ?? '').includes(stamp));

// The audit log is not cleaned up, deliberately. Those 37 entries are the record of what I
// did on this system and when, and they are the one thing here that nobody should be able to
// tidy away -- least of all the party they are about. They also distort nothing: the growth
// figures count universities and users, not log entries. A fixture university disappearing
// with no trace of its ever having been created is exactly what an audit log exists to
// prevent, so the entries stay and now refer to records that are gone, which is the truth.
const KEEP = new Set(['auditLogs', 'audit_logs', 'auditLog', 'audit_log']);

// A record belongs to a proof run if its own id carries one of the timestamps, or if it
// points at a tenant, user, course or department that does.
function isFixture(record, doomedIds) {
  if (!record || typeof record !== 'object') return false;
  if (hasStamp(record.id)) return true;
  for (const field of ['tenantId', 'tenant_id', 'departmentId', 'department_id',
                       'courseId', 'course_id', 'userId', 'user_id', 'classId', 'class_id',
                       'assessmentId', 'assessment_id', 'facultyId', 'createdBy']) {
    if (record[field] && (hasStamp(record[field]) || doomedIds.has(record[field]))) return true;
  }
  return false;
}

const { rows: state } = await pool.query(`SELECT id, data FROM app_state`);
let plannedTotal = 0;

for (const row of state) {
  const doc = row.data;
  if (!doc || typeof doc !== 'object') continue;

  // Two passes, so a record pointing at a doomed record through an id with no timestamp of
  // its own -- a class under a fixture department, say -- is caught as well.
  const doomedIds = new Set();
  for (const key of Object.keys(doc)) {
    if (!Array.isArray(doc[key])) continue;
    for (const rec of doc[key]) if (rec && hasStamp(rec.id)) doomedIds.add(rec.id);
  }

  const plan = [];
  for (const key of Object.keys(doc)) {
    if (!Array.isArray(doc[key]) || KEEP.has(key)) continue;
    const doomed = doc[key].filter(rec => isFixture(rec, doomedIds));
    if (doomed.length) plan.push([key, doomed]);
  }

  if (!plan.length) { console.log(`app_state ${row.id}: nothing to remove.`); continue; }

  console.log(`\napp_state ${row.id}:`);
  for (const [key, doomed] of plan) {
    console.log(`  ${key}: ${doomed.length}`);
    for (const rec of doomed.slice(0, 6)) {
      const label = rec.name || rec.title || rec.code || rec.fullName || rec.email || rec.id;
      console.log(`    - ${rec.id} ${label === rec.id ? '' : `(${label})`}`);
    }
    if (doomed.length > 6) console.log(`    ... and ${doomed.length - 6} more`);
    plannedTotal += doomed.length;
  }

  if (!APPLY) continue;

  for (const [key, doomed] of plan) {
    const ids = new Set(doomed.map(r => r.id));
    doc[key] = doc[key].filter(rec => !ids.has(rec.id));
  }
  await pool.query(`UPDATE app_state SET data = $2, updated_at = now() WHERE id = $1`,
    [row.id, JSON.stringify(doc)]);
  console.log(`  written.`);
}

// The collections that have tables of their own keep their rows there too.
const { rows: tables } = await pool.query(
  `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'`);

for (const { table_name: table } of tables) {
  if (table === 'app_state' || KEEP.has(table)) continue;
  const { rows: cols } = await pool.query(
    `SELECT column_name FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = $1`, [table]);
  const names = cols.map(c => c.column_name);
  const idish = names.filter(n => n === 'id' || n.endsWith('_id'));
  if (!idish.length) continue;

  const where = idish.map((n, i) => `${n} LIKE $${i + 1}`).join(' OR ');
  const patterns = idish.flatMap(() => stamps.map(s => `%${s}%`));
  // One LIKE per column per stamp.
  const clauses = [];
  const values = [];
  for (const n of idish) {
    for (const stamp of stamps) {
      values.push(`%${stamp}%`);
      clauses.push(`${n} LIKE $${values.length}`);
    }
  }

  const { rows: found } = await pool.query(
    `SELECT id FROM ${table} WHERE ${clauses.join(' OR ')}`, values);
  if (!found.length) continue;

  console.log(`\n${table}: ${found.length} row(s)`);
  for (const r of found.slice(0, 6)) console.log(`    - ${r.id}`);
  if (found.length > 6) console.log(`    ... and ${found.length - 6} more`);
  plannedTotal += found.length;

  if (APPLY) {
    await pool.query(`DELETE FROM ${table} WHERE ${clauses.join(' OR ')}`, values);
    console.log(`  deleted.`);
  }
}

console.log(`\n${plannedTotal} record(s) ${APPLY ? 'removed' : 'would be removed'}.`);
if (!plannedTotal) console.log('Nothing matched; there is nothing to clean up.');
else if (!APPLY) console.log('Re-run with --apply to make the changes.');

await pool.end();
