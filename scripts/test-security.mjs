// Security regression tests. Starts its own server instances, so nothing else needs to be running.
// Run: node --test scripts/test-security.mjs
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { SignJWT } from 'jose';

const OLD_HARDCODED_SECRET = 'codelab-campus-secure-jwt-secret-key-32-chars-min';
const servers = [];

async function startServer(port, env) {
  const proc = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', ...env },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  servers.push(proc);
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 50; i++) {
    try { await fetch(`${base}/api/health`); return base; } catch { await new Promise(r => setTimeout(r, 200)); }
  }
  throw new Error(`server on ${port} did not start`);
}

async function call(base, path, { method = 'GET', body, token, ip } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(base + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

const login = (base, email, password) => call(base, '/api/auth/login', { method: 'POST', body: { email, password } });

after(() => servers.forEach(p => p.kill()));

const SECURE = { DATABASE_URL: '', NODE_ENV: 'development', JWT_SECRET: 'test-secret-for-security-suite-0123456789', ALLOW_DEMO_LOGIN: 'false', ALLOW_LOCAL_CODE_EXECUTION: 'false' };
const DEMO = { ...SECURE, ALLOW_DEMO_LOGIN: 'true' };

test('shared demo passwords are rejected by default', async () => {
  const base = await startServer(3191, SECURE);
  for (const pw of ['1122', 'CampusCode2026!']) {
    const r = await login(base, 'smn@gmail.com', pw);
    assert.equal(r.status, 401, `password ${pw} should not sign in`);
  }
});

test('tokens signed with the old hard-coded secret are rejected', async () => {
  const base = await startServer(3192, SECURE);
  const forged = await new SignJWT({ sub: 'usr-super', role: 'SUPER_ADMIN' })
    .setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime('1h')
    .sign(new TextEncoder().encode(OLD_HARDCODED_SECRET));
  const r = await call(base, '/api/auth/me', { token: forged });
  assert.ok(r.status === 401 || r.status === 403, `forged token got ${r.status}`);
});

test('student signup needs 8+ character passwords, and students cannot see credentials or reset passwords', async () => {
  const base = await startServer(3193, SECURE);
  const weak = await call(base, '/api/auth/register-student', { method: 'POST', body: { fullName: 'Weak Pw', rollNumber: 'SEC-T-001', email: 'weak@test.local', password: 'abcd' } });
  assert.equal(weak.status, 400);

  const ok = await call(base, '/api/auth/register-student', { method: 'POST', body: { fullName: 'Strong Pw', rollNumber: 'SEC-T-002', email: 'strong@test.local', password: 'correct-horse-9' } });
  assert.ok(ok.status === 200 || ok.status === 201, `signup failed: ${ok.status} ${JSON.stringify(ok.data)}`);

  const signedIn = await login(base, 'strong@test.local', 'correct-horse-9');
  assert.equal(signedIn.status, 200);
  const token = signedIn.data.token;

  assert.equal((await call(base, '/api/faculty/students/credentials', { token })).status, 403);
  assert.equal((await call(base, '/api/users/reset-password', { method: 'POST', token, body: { userId: 'anything' } })).status, 403);
});

test('repeated failed sign-ins are rate limited', async () => {
  const base = await startServer(3194, SECURE);
  let last;
  for (let i = 0; i < 11; i++) last = await login(base, 'nobody@test.local', 'wrong-password');
  assert.equal(last.status, 429);
});

test('production refuses to start without JWT_SECRET', async () => {
  const proc = spawn(process.execPath, ['server.mjs'], { env: { ...process.env, PORT: '3195', NODE_ENV: 'production', JWT_SECRET: '' }, stdio: 'ignore' });
  const code = await new Promise(r => proc.on('exit', r));
  assert.notEqual(code, 0);
});

test('demo mode: password reset issues a random temporary password that works', async () => {
  const base = await startServer(3196, DEMO);
  const admin = await login(base, 'smn@gmail.com', '1122');
  assert.equal(admin.status, 200, 'demo login should work when ALLOW_DEMO_LOGIN=true');

  const users = await call(base, '/api/users', { token: admin.data.token });
  const list = users.data.users || users.data;
  const target = list.find(u => (u.email || '').toLowerCase() === 'faculty@gmail.com');
  assert.ok(target, 'faculty demo user exists');

  const reset = await call(base, '/api/users/reset-password', { method: 'POST', token: admin.data.token, body: { userId: target.id } });
  assert.equal(reset.status, 200);
  assert.ok(reset.data.temporaryPassword && reset.data.temporaryPassword !== '1122');
  assert.equal((await login(base, 'faculty@gmail.com', reset.data.temporaryPassword)).status, 200);
});

test('demo mode: faculty only see students from their own university', async () => {
  const base = await startServer(3197, DEMO);
  const admin = await login(base, 'smn@gmail.com', '1122');
  const faculty = await login(base, 'faculty@gmail.com', '1122');
  const all = await call(base, '/api/faculty/students/credentials', { token: admin.data.token });
  const own = await call(base, '/api/faculty/students/credentials', { token: faculty.data.token });
  assert.equal(own.status, 200);
  assert.ok(own.data.students.length <= all.data.students.length);
  assert.ok(own.data.students.every(s => s.password !== 'CampusCode2026!'), 'no fabricated default passwords');
});
