// "Book a demo" requests: the form checks in lib/demo-requests.mjs, the routes, and the landing page.
// Run: node --test scripts/test-demo-requests.mjs
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { cleanDemoRequest, newDemoRequest, demoRequestList } from '../lib/demo-requests.mjs';
import { landingHtml, LANDING_CONTACT } from '../public/landing-screen.mjs';
import { demoRequestRow } from '../public/demo-requests-screen.mjs';

const good = { name: '  Dr. Rao ', college: 'Example Engineering College', email: 'Rao@Example.edu', phone: '+91 98765 43210', role: 'Principal', students: '1200', message: 'Please call after 3 PM.' };

test('a good request is cleaned', () => {
  const { request, error } = cleanDemoRequest(good);
  assert.equal(error, undefined);
  assert.equal(request.name, 'Dr. Rao');
  assert.equal(request.email, 'rao@example.edu');
  assert.equal(request.students, 1200);
  assert.equal(request.role, 'Principal');
});

test('missing or wrong fields get a plain message', () => {
  assert.match(cleanDemoRequest({ ...good, name: '' }).error, /name/);
  assert.match(cleanDemoRequest({ ...good, college: ' ' }).error, /college/);
  assert.match(cleanDemoRequest({ ...good, email: 'not-an-email' }).error, /email/);
  assert.match(cleanDemoRequest({ ...good, phone: 'call me' }).error, /phone/);
  assert.match(cleanDemoRequest({ ...good, students: '12.5' }).error, /students/);
  assert.equal(cleanDemoRequest({ ...good, role: 'King' }).request.role, '', 'an unknown role is dropped');
  assert.equal(cleanDemoRequest({ ...good, phone: '', students: '' }).request.students, null);
});

test('the hidden field marks spam', () => {
  assert.deepEqual(cleanDemoRequest({ ...good, website: 'http://spam.example' }), { spam: true });
});

test('the admin list is newest first and leaves out the network address', () => {
  const a = newDemoRequest(cleanDemoRequest(good).request, { id: 'a', ip: '1.2.3.4', now: new Date('2026-12-01') });
  const b = newDemoRequest(cleanDemoRequest(good).request, { id: 'b', ip: '1.2.3.4', now: new Date('2026-12-02') });
  const list = demoRequestList([a, b]);
  assert.deepEqual(list.map(r => r.id), ['b', 'a']);
  assert.equal(list[0].ip, undefined);
  assert.equal(list[0].status, 'NEW');
});

test('the admin row escapes what visitors typed', () => {
  const row = demoRequestRow({ id: 'x', name: '<script>alert(1)</script>', college: 'C', email: 'a@b.co', status: 'NEW', createdAt: '2026-12-01T00:00:00Z' });
  assert.ok(!row.includes('<script>'));
});

test('the landing page has every agreed section, the form and the contact details', () => {
  const html = landingHtml('<form id="login"></form>');
  for (const id of ['lp-problem', 'lp-steps', 'lp-features', 'lp-skills', 'lp-ai', 'lp-assess', 'lp-placement', 'lp-screens', 'lp-how', 'lp-trust', 'lp-faq', 'lp-demo', 'lp-demo-form']) {
    assert.ok(html.includes(`id="${id}"`), id);
  }
  assert.ok(html.includes(LANDING_CONTACT.email) && html.includes(LANDING_CONTACT.phone));
  assert.ok(!/pricing|₹/i.test(html), 'no pricing section');
});

const servers = [];
after(() => servers.forEach(p => p.kill()));
async function startServer(port) {
  const proc = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATABASE_URL: '', NODE_ENV: 'development', JWT_SECRET: 'test-secret-for-demo-suite-0123456789abcdef', ALLOW_DEMO_LOGIN: 'true', ALLOW_LOCAL_CODE_EXECUTION: 'false', GROQ_API_KEY: '', OCR_API_KEY: '', DEMO_REQUEST_WEBHOOK_URL: '' },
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

test('anyone can send a request; only platform admins read and update them', async () => {
  const base = await startServer(3261);
  assert.equal((await call(base, '/api/demo-requests', { method: 'POST', body: good })).status, 201);
  assert.equal((await call(base, '/api/demo-requests', { method: 'POST', body: { ...good, email: 'x' } })).status, 400);
  assert.equal((await call(base, '/api/demo-requests', { method: 'POST', body: { ...good, website: 'spam' } })).status, 201);

  assert.equal((await call(base, '/api/demo-requests')).status, 403);
  const fac = await token(base, 'faculty@gmail.com');
  assert.equal((await call(base, '/api/demo-requests', { token: fac })).status, 403);

  const admin = await token(base, 'smn@gmail.com');
  const list = await call(base, '/api/demo-requests', { token: admin });
  assert.equal(list.status, 200);
  assert.equal(list.data.requests.length, 1, 'the spam one was not kept');
  assert.equal(list.data.requests[0].college, good.college);
  assert.equal(list.data.requests[0].ip, undefined);

  const id = list.data.requests[0].id;
  assert.equal((await call(base, `/api/demo-requests/${id}`, { method: 'PUT', token: fac, body: { status: 'CONTACTED' } })).status, 403);
  assert.equal((await call(base, `/api/demo-requests/${id}`, { method: 'PUT', token: admin, body: { status: 'MAYBE' } })).status, 400);
  const put = await call(base, `/api/demo-requests/${id}`, { method: 'PUT', token: admin, body: { status: 'CONTACTED' } });
  assert.equal(put.status, 200);
  assert.equal(put.data.request.status, 'CONTACTED');
});
