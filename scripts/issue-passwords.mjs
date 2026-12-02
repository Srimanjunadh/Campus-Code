// Issues a one-off temporary password for every active account that has none of its own,
// and writes them to a CSV for distribution. Seeded accounts can only sign in through the
// demo password, which is off in production, so without this they are locked out.
//
//   ADMIN_EMAIL=smn@gmail.com ADMIN_PASSWORD=... node scripts/issue-passwords.mjs
//
// Options:
//   --url=http://127.0.0.1:3101   the server to talk to (default)
//   --out=path.csv                where to write the passwords (default temp-passwords-<date>.csv)
//   --tenant=ten-1                limit to one campus
//   --everyone                    re-issue for every account, not only those without a password
//
// The CSV holds live credentials. It is covered by .gitignore; delete it once the
// passwords have been handed out.
import { writeFileSync } from 'node:fs';

const arg = (name, fallback) => {
  const hit = process.argv.find(a => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
};
const base = arg('url', 'http://127.0.0.1:3101').replace(/\/$/, '');
const tenantId = arg('tenant', null);
const everyone = process.argv.includes('--everyone');
const out = arg('out', `temp-passwords-${new Date().toISOString().slice(0, 10)}.csv`);

const email = process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;
if (!email || !password) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD to a super administrator account.');
  process.exit(1);
}

const post = async (path, body, token) => {
  const res = await fetch(base + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${path} returned ${res.status}: ${data.error || 'unknown error'}`);
  return data;
};

const login = await post('/api/auth/login', { email, password });
if (login.user?.role !== 'SUPER_ADMIN') {
  console.error(`${email} is a ${login.user?.role || 'unknown role'}, not a super administrator.`);
  process.exit(1);
}

const result = await post('/api/users/reset-passwords-bulk', { tenantId, everyone }, login.token);
if (!result.count) {
  console.log(result.message);
  process.exit(0);
}

const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
const csv = [
  'email,roll_number,role,tenant_id,temporary_password',
  ...result.issued.map(u => [u.email, u.rollNumber, u.role, u.tenantId, u.temporaryPassword].map(esc).join(','))
].join('\n') + '\n';
writeFileSync(out, csv, 'utf8');

console.log(`${result.count} temporary passwords issued and written to ${out}`);
console.log('Each account must change its password at first sign-in. Delete the file once they are handed out.');
