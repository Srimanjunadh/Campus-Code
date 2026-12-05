// A faculty-checked (MANUAL) experiment has no test cases, so its viva starts when faculty
// mark the student Completed.
// Run: node --test scripts/test-manual-viva.mjs
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';

const servers = [];
after(() => servers.forEach(p => p.kill()));

async function startServer(port) {
  const proc = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATABASE_URL: '', NODE_ENV: 'development', JWT_SECRET: 'test-secret-for-manual-viva-suite-0123456789', ALLOW_DEMO_LOGIN: 'true', ALLOW_LOCAL_CODE_EXECUTION: 'false', GROQ_API_KEY: '', OCR_API_KEY: '' },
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

const PAGES = ['List of Experiments:\nWeek 1:\nImplement a chat application using client server sockets.\nWeek 2:\nWrite a program to print the Fibonacci series up to n terms.\nText Books:\n1. Networks, Someone.'];

test('marking a faculty-checked experiment Completed starts the viva on the work handed in', async () => {
  const base = await startServer(3272);
  const fac = await token(base, 'faculty@gmail.com');
  const student = await token(base, 'student@gmail.com');

  const ext = await call(base, '/api/faculty/syllabus/extract', { method: 'POST', token: fac, body: { labId: 'lab-1', pageTexts: PAGES, fileName: 'cn.pdf' } });
  assert.equal(ext.status, 201, JSON.stringify(ext.data));
  assert.equal((await call(base, `/api/faculty/syllabus/${ext.data.syllabus.id}/confirm`, { method: 'POST', token: fac })).status, 200);
  const [manual, coded] = (await call(base, '/api/faculty/labs/lab-1/sessions', { token: fac })).data.experiments;

  const started = new Date(Date.now() - 10 * 60_000).toISOString();
  for (const e of [manual, coded]) {
    const s = await call(base, '/api/faculty/labs/lab-1/sessions', { method: 'POST', token: fac, body: { mode: 'SINGLE', classId: 'cls-1', experimentId: e.id, startsAt: started, durationMinutes: 180 } });
    if (e === manual) assert.equal(s.status, 201, JSON.stringify(s.data));
  }

  const work = 'import socket\nserver = socket.socket()\nserver.bind(("", 5000))\nserver.listen(1)\nconn, addr = server.accept()\nprint(conn.recv(1024))';
  const handed = await call(base, '/api/compiler/evaluate', { method: 'POST', token: student, body: { questionId: `exp:${manual.id}`, code: work, experimentId: manual.id, language: 'python' } });
  assert.equal(handed.status, 200, JSON.stringify(handed.data));
  assert.equal(handed.data.manual, true, 'it is a faculty-checked experiment');
  assert.equal((await call(base, '/api/viva', { token: student })).data.vivas.filter(v => v.experimentId === manual.id).length, 0, 'no viva before faculty check it');

  const re = await call(base, '/api/faculty/labs/lab-1/approvals', { method: 'POST', token: fac, body: { experimentId: manual.id, studentIds: ['usr-student'], decision: 'REPRACTICE' } });
  assert.equal(re.data.vivasStarted, 0, 'Re-practice starts no viva');

  const done = await call(base, '/api/faculty/labs/lab-1/approvals', { method: 'POST', token: fac, body: { experimentId: manual.id, studentIds: ['usr-student'], decision: 'COMPLETED' } });
  assert.equal(done.status, 201, JSON.stringify(done.data));
  assert.equal(done.data.vivasStarted, 1);

  let viva = null;
  for (let i = 0; i < 30 && !viva; i++) {
    viva = (await call(base, '/api/viva', { token: student })).data.vivas.find(v => v.experimentId === manual.id);
    if (!viva) await new Promise(r => setTimeout(r, 200));
  }
  assert.ok(viva, 'the viva is there for the student');
  assert.ok(viva.questions.length >= 5);

  const again = await call(base, '/api/faculty/labs/lab-1/approvals', { method: 'POST', token: fac, body: { experimentId: manual.id, studentIds: ['usr-student'], decision: 'COMPLETED' } });
  assert.equal(again.data.vivasStarted || 0, 0, 'a second Completed does not start a second viva');
});
