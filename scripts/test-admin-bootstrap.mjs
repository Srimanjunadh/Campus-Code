// ADMIN_EMAIL + ADMIN_PASSWORD set the super administrator's sign-in on a new site.
// Run: node --test scripts/test-admin-bootstrap.mjs
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import bcrypt from 'bcryptjs';
import { applyAdminBootstrap } from '../lib/admin-bootstrap.mjs';

const store = () => ({ users: [
  { id: 'usr-admin', email: 'smn@gmail.com', role: 'SUPER_ADMIN', active: true },
  { id: 'usr-faculty', email: 'faculty@gmail.com', role: 'FACULTY', active: true }
] });

test('nothing happens when neither setting is there', () => {
  const s = store();
  assert.deepEqual(applyAdminBootstrap(s, {}), { applied: false });
  assert.equal(s.users[0].passwordHash, undefined);
});

test('the super administrator gets the new email and a hashed password', () => {
  const s = store();
  const r = applyAdminBootstrap(s, { ADMIN_EMAIL: ' Owner@NeuralTrixAI.com ', ADMIN_PASSWORD: 'a-long-password-1' });
  assert.equal(r.applied, true);
  assert.equal(s.users[0].email, 'owner@neuraltrixai.com');
  assert.ok(bcrypt.compareSync('a-long-password-1', s.users[0].passwordHash));
  assert.equal(s.users[1].passwordHash, undefined, 'no other account is touched');
  assert.deepEqual(applyAdminBootstrap(s, { ADMIN_EMAIL: 'owner@neuraltrixai.com', ADMIN_PASSWORD: 'a-long-password-1' }),
    { applied: false, unchanged: true, email: 'owner@neuraltrixai.com' }, 'a restart with the same settings changes nothing');
});

test('half-set, short or clashing settings are refused, not half applied', () => {
  for (const env of [
    { ADMIN_EMAIL: 'owner@x.com' },
    { ADMIN_PASSWORD: 'a-long-password-1' },
    { ADMIN_EMAIL: 'not-an-email', ADMIN_PASSWORD: 'a-long-password-1' },
    { ADMIN_EMAIL: 'owner@x.com', ADMIN_PASSWORD: 'short' },
    { ADMIN_EMAIL: 'faculty@gmail.com', ADMIN_PASSWORD: 'a-long-password-1' }
  ]) {
    const s = store();
    const r = applyAdminBootstrap(s, env);
    assert.equal(r.applied, false);
    assert.ok(r.error, JSON.stringify(env));
    assert.equal(s.users[0].email, 'smn@gmail.com');
    assert.equal(s.users[0].passwordHash, undefined);
  }
});

const servers = [];
after(() => servers.forEach(p => p.kill()));

test('the real server lets the new super administrator sign in, with the demo password off', async () => {
  const port = 3270;
  const proc = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATABASE_URL: '', NODE_ENV: 'development',
      JWT_SECRET: 'test-secret-for-admin-bootstrap-0123456789', ALLOW_DEMO_LOGIN: 'false', ALLOW_LOCAL_CODE_EXECUTION: 'false',
      OCR_API_KEY: '', JUDGE0_URL: '', ADMIN_EMAIL: 'owner@neuraltrixai.com', ADMIN_PASSWORD: 'a-long-password-1' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  servers.push(proc);
  await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('server did not start')), 30_000);
    proc.stdout.on('data', d => { if (String(d).includes('LISTENING_ON')) { clearTimeout(t); resolve(); } });
  });
  const login = (email, password) => fetch(`http://127.0.0.1:${port}/api/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password })
  }).then(async r => ({ status: r.status, data: await r.json() }));

  const ok = await login('owner@neuraltrixai.com', 'a-long-password-1');
  assert.equal(ok.status, 200, JSON.stringify(ok.data));
  assert.equal(ok.data.user.role, 'SUPER_ADMIN');
  assert.notEqual((await login('owner@neuraltrixai.com', 'wrong-password-123')).status, 200);
  assert.notEqual((await login('smn@gmail.com', 'a-long-password-1')).status, 200, 'the old email no longer signs in');
});
