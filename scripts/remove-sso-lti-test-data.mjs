// One-off cleanup: removes what proving LTI 1.3 and single sign-on left behind.
//
// A genuine launch or sign-in creates a SmartCompile account, which is the whole point — but
// these belong to nobody, and they would show up in the student lists, the counts and the
// admin screens as real people. The pretend college's registration and provider go too.
//
// Matched on the exact addresses, domains and issuers the proofs used, so nothing real can
// be caught by mistake. Run with the server stopped, or it will write its copy back.
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import pg from 'pg';

const EMAILS = ['lti.test.student@vignan.test', 'lti.test.boss@vignan.test'];
const DOMAIN = 'sso.test';                       // the pretend identity provider's domain
const ISSUER = 'http://localhost:3188';          // the pretend Moodle
const IDP = 'http://localhost:3189';             // the pretend identity provider

const cs = process.env.DATABASE_URL;
if (!cs) { console.error('DATABASE_URL is not set.'); process.exit(1); }
const pool = new pg.Pool({
  connectionString: cs.replace('sslmode=require', 'sslmode=verify-full'),
  ssl: { rejectUnauthorized: false }, max: 2
});

const users = await pool.query(
  'DELETE FROM users WHERE email = ANY($1::text[]) OR email LIKE $2', [EMAILS, '%@' + DOMAIN]);
console.log(`Removed ${users.rowCount} account(s) from the users table.`);

try {
  const regs = await pool.query('DELETE FROM lti_registrations WHERE issuer = $1', [ISSUER]);
  console.log(`Removed ${regs.rowCount} VLE registration(s).`);
} catch (err) {
  console.log(`No lti_registrations table yet (${err.code || err.message}).`);
}

try {
  const providers = await pool.query('DELETE FROM sso_providers WHERE issuer = $1', [IDP]);
  console.log(`Removed ${providers.rowCount} sign-in provider(s).`);
} catch (err) {
  console.log(`No sso_providers table yet (${err.code || err.message}).`);
}

// The in-memory document the server writes back on every change holds its own copy.
const { rows } = await pool.query(`SELECT id, data FROM app_state`);
for (const row of rows) {
  const doc = typeof row.data === 'string' ? JSON.parse(row.data) : row.data;
  if (!doc) continue;
  let touched = 0;

  if (Array.isArray(doc.users)) {
    const before = doc.users.length;
    doc.users = doc.users.filter(u => {
      const email = (u.email || '').toLowerCase();
      return !EMAILS.includes(email) && !email.endsWith('@' + DOMAIN);
    });
    touched += before - doc.users.length;
  }
  if (Array.isArray(doc.ltiRegistrations)) {
    const before = doc.ltiRegistrations.length;
    doc.ltiRegistrations = doc.ltiRegistrations.filter(r => r.issuer !== ISSUER);
    touched += before - doc.ltiRegistrations.length;
  }
  if (Array.isArray(doc.ssoProviders)) {
    const before = doc.ssoProviders.length;
    doc.ssoProviders = doc.ssoProviders.filter(p => p.issuer !== IDP);
    touched += before - doc.ssoProviders.length;
  }

  if (touched) {
    await pool.query(`UPDATE app_state SET data = $2, updated_at = now() WHERE id = $1`, [row.id, JSON.stringify(doc)]);
    console.log(`Removed ${touched} from the app_state document (${row.id}).`);
  }
}

await pool.end();
