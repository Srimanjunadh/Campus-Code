// Seat-limited registration: a full class keeps a waitlist; more seats admit it in order.
// Run: node --test scripts/test-class-seats-routes.mjs
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';

const servers = [];
after(() => servers.forEach(p => p.kill()));

async function startServer(port) {
  const proc = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATABASE_URL: '', NODE_ENV: 'development', JWT_SECRET: 'test-secret-for-class-seats-suite-0123456789', ALLOW_DEMO_LOGIN: 'true', ALLOW_LOCAL_CODE_EXECUTION: 'false', GROQ_API_KEY: '', OCR_API_KEY: '' },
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


const register = (base, n, classId) => call(base, '/api/auth/register-student', { method: 'POST', body: { fullName: `Seat Test ${n}`, rollNumber: `SEAT-${n}`, email: `seat${n}@example.test`, password: 'password-123', tenantId: 'ten-1', departmentId: 'dept-cs', classId } });

test('a full class waitlists new students; more seats admit them in order', async () => {
  const base = await startServer(3244);
  const fac = await token(base, 'faculty@gmail.com');
  const other = await token(base, 'faculty.raj@gmail.com');
  const student = await token(base, 'student@gmail.com');

  const seats = await call(base, '/api/faculty/class-seats', { token: fac });
  assert.equal(seats.status, 200);
  const a = seats.data.classes.find(c => c.id === 'cls-1');
  assert.ok(a, 'faculty see the class they teach');

  assert.equal(seats.data.classes.some(c => c.id === 'cls-3'), false, 'not a class she teaches');
  assert.equal((await call(base, '/api/faculty/classes/cls-3/seats', { method: 'PUT', token: fac, body: { seats: 99 } })).status, 404);
  assert.equal((await call(base, '/api/faculty/classes/cls-3/seats', { method: 'PUT', token: other, body: { seats: 99 } })).status, 200, 'her assigned section');
  assert.equal((await call(base, '/api/faculty/classes/cls-1/seats', { method: 'PUT', token: student, body: { seats: 99 } })).status, 403);
  assert.equal((await call(base, '/api/faculty/classes/cls-1/seats', { method: 'PUT', token: fac, body: { seats: a.used - 1 } })).status, 400);
  assert.equal((await call(base, '/api/faculty/classes/cls-1/seats', { method: 'PUT', token: fac, body: { seats: a.used } })).status, 200);

  // The university is named because this route no longer hands any anonymous caller every
  // university's departments and classes. Without one it answers with the universities only.
  const opts = await call(base, '/api/auth/registration-options?tenantId=ten-1');
  assert.equal(opts.data.classes.find(c => c.id === 'cls-1').full, true);

  const r1 = await register(base, 1, 'cls-1');
  assert.equal(r1.status, 201, JSON.stringify(r1.data));
  assert.deepEqual(r1.data.seat, { status: 'WAITLISTED', className: 'CS Section A', position: 1 });
  const r2 = await register(base, 2, 'cls-1');
  assert.equal(r2.data.seat.position, 2);

  const more = await call(base, '/api/faculty/classes/cls-1/seats', { method: 'PUT', token: fac, body: { seats: a.used + 1 } });
  assert.equal(more.data.admitted, 1);
  const after = (await call(base, '/api/faculty/class-seats', { token: fac })).data.classes.find(c => c.id === 'cls-1');
  assert.deepEqual(after.waitlist.map(s => s.rollNumber), ['SEAT-2']);
  assert.equal(after.left, 0);

  assert.equal((await register(base, 3, 'cls-nope')).status, 400);
});
