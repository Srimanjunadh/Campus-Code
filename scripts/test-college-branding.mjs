// The college name and logo printed on the lab record's cover page.
// Run: node --test scripts/test-college-branding.mjs
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { cleanBranding, brandingOf, MAX_LOGO_BYTES } from '../lib/college-branding.mjs';

const PNG = 'data:image/png;base64,' + Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]).toString('base64');

test('a name and a PNG or JPG logo are accepted; anything else is refused', () => {
  assert.deepEqual(cleanBranding({ name: '  ABC   College ', logo: PNG }).branding, { name: 'ABC College', logo: PNG });
  assert.deepEqual(cleanBranding({ name: 'ABC College' }).branding, { name: 'ABC College' }, 'no logo sent keeps the old one');
  assert.equal(cleanBranding({ name: 'ABC College', logo: null }).branding.logo, null, 'null removes the logo');
  assert.match(cleanBranding({ name: '' }).error, /college name/);
  assert.match(cleanBranding({ name: 'x'.repeat(151) }).error, /at most/);
  assert.match(cleanBranding({ name: 'ABC', logo: 'data:image/svg+xml;base64,PHN2Zz4=' }).error, /PNG or JPG/);
  assert.match(cleanBranding({ name: 'ABC', logo: 'data:image/png;base64,' + Buffer.from('not an image').toString('base64') }).error, /PNG or JPG/, 'the bytes must really be an image');
  assert.match(cleanBranding({ name: 'ABC', logo: 'javascript:alert(1)' }).error, /PNG or JPG/);
  const big = 'data:image/png;base64,' + Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, 0]), Buffer.alloc(MAX_LOGO_BYTES)]).toString('base64');
  assert.match(cleanBranding({ name: 'ABC', logo: big }).error, /300 KB/);
});

test('accreditation badges are optional: added, kept, removed, and checked like the logo', () => {
  assert.equal(cleanBranding({ name: 'ABC College', badges: PNG }).branding.badges, PNG);
  assert.equal('badges' in cleanBranding({ name: 'ABC College' }).branding, false, 'no badges sent keeps the old ones');
  assert.equal(cleanBranding({ name: 'ABC College', badges: null }).branding.badges, null, 'null removes them');
  assert.match(cleanBranding({ name: 'ABC', badges: 'data:image/svg+xml;base64,PHN2Zz4=' }).error, /accreditation badges must be a PNG or JPG/);
});

test('the printed name falls back to the university\'s own name', () => {
  assert.deepEqual(brandingOf({ name: 'Uni' }), { name: 'Uni', logo: null, badges: null });
  assert.deepEqual(brandingOf({ name: 'Uni', recordName: 'Uni College of Engineering', logo: PNG }), { name: 'Uni College of Engineering', logo: PNG, badges: null });
});

const servers = [];
after(() => servers.forEach(p => p.kill()));
async function call(base, path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(base + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

test('faculty set their own university\'s name and logo, and the lab record cover shows them', async () => {
  const proc = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, PORT: '3254', HOST: '127.0.0.1', DATABASE_URL: '', NODE_ENV: 'development', JWT_SECRET: 'test-secret-for-college-branding-0123', ALLOW_DEMO_LOGIN: 'true', ALLOW_LOCAL_CODE_EXECUTION: 'false', GROQ_API_KEY: '', OCR_API_KEY: '', JUDGE0_URL: '' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  servers.push(proc);
  const base = 'http://127.0.0.1:3254';
  for (let i = 0; i < 50; i++) { try { await fetch(`${base}/api/health`); break; } catch { await new Promise(r => setTimeout(r, 200)); } }
  const token = async email => (await call(base, '/api/auth/login', { method: 'POST', body: { email, password: '1122' } })).data.token;
  const fac = await token('faculty@gmail.com');
  const student = await token('student@gmail.com');

  assert.equal((await call(base, '/api/college-branding', { token: student })).status, 403, 'students cannot change it');
  const before = await call(base, '/api/college-branding', { token: fac });
  assert.equal(before.status, 200, JSON.stringify(before.data));
  assert.deepEqual(before.data.tenants, [], 'faculty see only their own university');

  const put = await call(base, '/api/college-branding', { method: 'PUT', token: fac, body: { name: 'Sample College of Engineering', logo: PNG, tenantId: 'some-other-university' } });
  assert.equal(put.status, 200, JSON.stringify(put.data));
  assert.equal((await call(base, '/api/college-branding', { token: fac })).data.tenantId, before.data.tenantId, 'a faculty member cannot pick another university');
  assert.equal((await call(base, '/api/college-branding', { method: 'PUT', token: fac, body: { name: 'X College', logo: 'data:image/gif;base64,R0lGOD' } })).status, 400);

  const rec = await call(base, '/api/labs/lab-1/record?studentId=usr-student', { token: fac });
  assert.equal(rec.status, 200, JSON.stringify(rec.data));
  assert.equal(rec.data.record.cover.college, 'Sample College of Engineering');
  assert.equal(rec.data.record.cover.logo, PNG);
  assert.equal(rec.data.record.cover.badges, null, 'no badges until someone uploads them');
  assert.equal((await call(base, '/api/college-branding', { method: 'PUT', token: fac, body: { name: 'Sample College of Engineering', badges: PNG } })).status, 200);
  const withBadges = (await call(base, '/api/labs/lab-1/record?studentId=usr-student', { token: fac })).data.record.cover;
  assert.equal(withBadges.badges, PNG);
  assert.equal(withBadges.logo, PNG, 'saving badges keeps the logo');

  // The signature: only the faculty member's own, and nobody else can set it.
  const hod = await token('hod@gmail.com');
  assert.equal((await call(base, '/api/faculty/signature', { method: 'PUT', token: hod, body: { signature: PNG } })).status, 403, 'a HOD cannot upload a signature');
  assert.equal((await call(base, '/api/faculty/signature', { method: 'PUT', token: student, body: { signature: PNG } })).status, 403);
  assert.equal((await call(base, '/api/faculty/signature', { method: 'PUT', token: fac, body: { signature: 'data:image/png;base64,AAAA' } })).status, 400);
  assert.equal((await call(base, '/api/faculty/signature', { method: 'PUT', token: fac, body: { signature: PNG } })).status, 200);
  assert.equal((await call(base, '/api/college-branding', { token: fac })).data.signature, PNG);
  assert.equal((await call(base, '/api/college-branding', { token: hod })).data.signature, null, 'nobody else is shown it');
  assert.equal((await call(base, '/api/labs/lab-1/record?studentId=usr-student', { token: fac })).data.record.cover.faculty.signature, PNG);
  assert.equal((await call(base, '/api/faculty/signature', { method: 'PUT', token: fac, body: { signature: null } })).status, 200);
  assert.equal((await call(base, '/api/labs/lab-1/record?studentId=usr-student', { token: fac })).data.record.cover.faculty.signature, null);
});
