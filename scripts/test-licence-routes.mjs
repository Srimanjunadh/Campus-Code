// Per-college licence keys through the server: the admin screen's routes and the cap at registration.
// Run: node --test scripts/test-licence-routes.mjs
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { newKeyPair, signLicence } from '../lib/licence.mjs';
import { LICENCE_PUBLIC_KEY } from '../lib/licence-public-key.mjs';

const servers = [];
after(() => servers.forEach(p => p.kill()));
const vendor = newKeyPair();

async function startServer(port, extraEnv = {}) {
  const proc = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATABASE_URL: '', NODE_ENV: 'development', JWT_SECRET: 'test-secret-for-licence-suite-0123456789abcd', ALLOW_DEMO_LOGIN: 'true', ALLOW_LOCAL_CODE_EXECUTION: 'false', GROQ_API_KEY: '', OCR_API_KEY: '', ...extraEnv },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  servers.push(proc);
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 50; i++) {
    try { await fetch(`${base}/api/health`); return base; } catch { await new Promise(r => setTimeout(r, 200)); }
  }
  throw new Error(`server on ${port} did not start`);
}
async function call(base, path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(base + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}
const token = async (base, email) => (await call(base, '/api/auth/login', { method: 'POST', body: { email, password: '1122' } })).data.token;
const register = (base, n) => call(base, '/api/auth/register-student', { method: 'POST', body: { fullName: `Licence Test ${n}`, rollNumber: `LIC-${n}`, email: `lic${n}@example.test`, password: 'password-123', tenantId: 'ten-1', departmentId: 'dept-cs', classId: 'cls-1' } });
const key = cap => signLicence({ id: 'TEST-1', institution: 'Test College', studentCap: cap, issuedAt: '2026-12-01', expiresAt: '2099-12-31' }, vendor.privateKeyPem);

test('admin enters a key; the student cap holds at sign-up; a top-up key lifts it', async () => {
  const base = await startServer(3251, { LICENCE_PUBLIC_KEY_FOR_TESTS: vendor.publicKeyPem });
  const admin = await token(base, 'smn@gmail.com');
  const fac = await token(base, 'faculty@gmail.com');

  assert.equal((await call(base, '/api/licence', { token: fac })).status, 403, 'platform admins only');
  assert.equal((await call(base, '/api/licence', { method: 'PUT', token: fac, body: { key: key(999) } })).status, 403);

  const before = await call(base, '/api/licence', { token: admin });
  assert.equal(before.status, 200);
  assert.equal(before.data.licence.state, 'MISSING');
  const used = before.data.licence.studentsUsed;

  const bad = await call(base, '/api/licence', { method: 'PUT', token: admin, body: { key: 'CCL1.abc.def' } });
  assert.equal(bad.status, 400);
  const foreign = signLicence({ institution: 'Forged', studentCap: 99999, expiresAt: '2099-01-01' }, newKeyPair().privateKeyPem);
  assert.equal((await call(base, '/api/licence', { method: 'PUT', token: admin, body: { key: foreign } })).status, 400);

  const put = await call(base, '/api/licence', { method: 'PUT', token: admin, body: { key: key(used + 1) } });
  assert.equal(put.status, 200, JSON.stringify(put.data));
  assert.equal(put.data.licence.state, 'ACTIVE');
  assert.equal(put.data.licence.institution, 'Test College');
  assert.equal(put.data.licence.key, undefined, 'the key is not sent back');

  assert.equal((await register(base, 1)).status, 201);
  const refused = await register(base, 2);
  assert.equal(refused.status, 403);
  assert.match(refused.data.error, /student places on Test College's SmartCompile licence are in use/);

  const single = await call(base, '/api/faculty/students/register-single', { method: 'POST', token: fac, body: { fullName: 'Licence Single', rollNumber: 'LIC-S1', email: 'lics1@example.test', classId: 'cls-1' } });
  assert.equal(single.status, 403);
  assert.match(single.data.error, /platform administrator/);

  assert.equal((await call(base, '/api/licence', { method: 'PUT', token: admin, body: { key: key(used + 5) } })).status, 200);
  assert.equal((await register(base, 3)).status, 201, 'a top-up key lets registrations continue');

  const logs = await call(base, '/api/audit-logs?search=LICENCE', { token: admin });
  if (logs.status === 200 && Array.isArray(logs.data.logs)) {
    assert.ok(logs.data.logs.some(l => l.action === 'LICENCE_KEY_INSTALLED'));
  }
});

test('without a public key nothing changes', { skip: LICENCE_PUBLIC_KEY ? 'this build has a public key' : false }, async () => {
  const base = await startServer(3252, { LICENCE_PUBLIC_KEY_FOR_TESTS: '' });
  const admin = await token(base, 'smn@gmail.com');
  const status = await call(base, '/api/licence', { token: admin });
  assert.equal(status.data.licence.state, 'UNENFORCED');
  assert.equal((await register(base, 9)).status, 201);
});
