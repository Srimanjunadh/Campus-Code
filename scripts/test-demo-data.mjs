// REMOVE_DEMO_DATA=true removes the demonstration campus from a real site.
// Run: node --test scripts/test-demo-data.mjs
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { seedData } from '../lib/seed-data.mjs';
import { removeDemoData } from '../lib/demo-data.mjs';

test('every seeded record goes, except the super administrator', () => {
  const store = structuredClone(seedData);
  const result = removeDemoData(store);
  assert.ok(result.removed > 100, JSON.stringify(result));
  assert.deepEqual(store.users.map(u => u.id), ['usr-admin']);
  for (const [key, list] of Object.entries(store)) {
    if (key !== 'users' && Array.isArray(list)) assert.equal(list.length, 0, `${key} still has demo records`);
  }
});

test("a college's own records stay; anything pointing at demo records goes", () => {
  const store = structuredClone(seedData);
  store.tenants.push({ id: 'ten-real', name: 'Vignan' });
  store.users.push({ id: 'usr-real', tenantId: 'ten-real', role: 'FACULTY' });
  store.labs.push({ id: 'lab-real', tenantId: 'ten-real', enrolledClasses: ['cls-1', 'cls-real'] });
  store.submissions.push({ id: 'sub-demo-student', userId: 'usr-student-03' });
  removeDemoData(store);
  assert.deepEqual(store.tenants.map(t => t.id), ['ten-real']);
  assert.deepEqual(store.users.map(u => u.id).sort(), ['usr-admin', 'usr-real']);
  assert.deepEqual(store.labs[0].enrolledClasses, ['cls-real']);
  assert.equal(store.submissions.length, 0);
});

const servers = [];
after(() => servers.forEach(p => p.kill()));

test('the real server starts empty, and the super administrator can add a college', async () => {
  const port = 3271;
  const proc = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATABASE_URL: '', NODE_ENV: 'development',
      JWT_SECRET: 'test-secret-for-demo-data-suite-0123456789', ALLOW_DEMO_LOGIN: 'false', ALLOW_LOCAL_CODE_EXECUTION: 'false',
      OCR_API_KEY: '', JUDGE0_URL: '', REMOVE_DEMO_DATA: 'true', ADMIN_EMAIL: 'owner@example.com', ADMIN_PASSWORD: 'a-long-password-1' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  servers.push(proc);
  let stderr = '';
  proc.stderr.on('data', d => { stderr += d; });
  await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('server did not start: ' + stderr)), 30_000);
    proc.stdout.on('data', d => { if (String(d).includes('LISTENING_ON')) { clearTimeout(t); resolve(); } });
    proc.on('exit', code => reject(new Error(`server exited ${code}: ${stderr}`)));
  });
  const call = (path, { method = 'GET', body, token } = {}) => fetch(`http://127.0.0.1:${port}${path}`, {
    method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined
  }).then(async r => ({ status: r.status, data: await r.json().catch(() => ({})) }));

  const login = await call('/api/auth/login', { method: 'POST', body: { email: 'owner@example.com', password: 'a-long-password-1' } });
  assert.equal(login.status, 200, JSON.stringify(login.data));
  const token = login.data.token;
  const overview = await call('/api/superadmin/overview', { token });
  assert.equal(overview.status, 200, JSON.stringify(overview.data));
  assert.ok(!JSON.stringify(overview.data).includes('CampusCode University'), 'no demo college in the overview');
  const created = await call('/api/tenants', { method: 'POST', token, body: { name: 'Vignan University', officialEmail: 'office@vignan.example' } });
  assert.ok(created.status < 300, JSON.stringify(created.data));
  const options = await call('/api/auth/registration-options');
  assert.ok(options.status < 500, JSON.stringify(options.data));
  assert.equal((await call('/api/auth/login', { method: 'POST', body: { email: 'student@gmail.com', password: '1122' } })).status === 200, false);
});
