// Answer keys through the real server, with a fake AI and a fake Piston sandbox.
// Run: node --test scripts/test-answer-key-routes.mjs
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import http from 'node:http';

const servers = [];
const fakes = [];
after(() => { servers.forEach(p => p.kill()); fakes.forEach(s => s.close()); });

// "Programs" are names of functions; the fake sandbox runs the function on stdin.
const IMPL = {
  MAX: s => String(Math.max(...s.trim().split(/\s+/).map(Number))),
  FIRST: s => String(Number(s.trim().split(/\s+/)[0])),
  WRONG: () => '0'
};
const INPUTS = Array.from({ length: 12 }, (_, i) => `${i} ${i * 3} ${i + 1}`);
let programsToReturn = [];

function listen(handler) {
  return new Promise(resolve => {
    const srv = http.createServer(async (req, res) => {
      let body = '';
      for await (const chunk of req) body += chunk;
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify(handler(JSON.parse(body || '{}'))));
    });
    fakes.push(srv);
    srv.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${srv.address().port}`));
  });
}

const fakeGroq = () => listen(body => {
  const asksForInputs = /test inputs/.test(body.messages.at(-1).content);
  const content = asksForInputs
    ? JSON.stringify({ inputFormat: 'three integers', outputFormat: 'the largest', needsInput: true, multipleCorrectAnswers: false, inputs: INPUTS })
    : JSON.stringify({ code: programsToReturn.shift() });
  return { choices: [{ message: { content } }] };
});
const fakePiston = () => listen(body => {
  const code = body.files[0].content.trim();
  const fn = IMPL[code];
  return fn ? { run: { stdout: fn(body.stdin) + '\n', stderr: '', code: 0 } } : { run: { stdout: '', stderr: 'NameError', code: 1 } };
});

async function startServer(port, env) {
  const proc = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATABASE_URL: '', NODE_ENV: 'development', JWT_SECRET: 'test-secret-for-answer-key-suite-0123456789', ALLOW_DEMO_LOGIN: 'true', ALLOW_LOCAL_CODE_EXECUTION: 'false', OCR_API_KEY: '', JUDGE0_URL: '', ...env },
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
const PAGES = ['List of Experiments:\nWeek 1:\nWrite a program to find the largest of three numbers.\nWeek 2:\nWrite a program to print the Fibonacci series up to n terms.\nText Books:\n1. Python, Someone.'];

test('the AI builds the key, faculty settle a disagreement, students get their own cases and automatic marks', async () => {
  const groq = await fakeGroq();
  const piston = await fakePiston();
  const base = await startServer(3245, { GROQ_API_KEY: 'test-key', GROQ_API_URL: `${groq}/chat`, PISTON_URL: piston });
  const fac = await token(base, 'faculty@gmail.com');
  const student = await token(base, 'student@gmail.com');
  const admin = await token(base, 'smn@gmail.com');

  const ext = await call(base, '/api/faculty/syllabus/extract', { method: 'POST', token: fac, body: { labId: 'lab-1', pageTexts: PAGES, fileName: 'p.pdf' } });
  await call(base, `/api/faculty/syllabus/${ext.data.syllabus.id}/confirm`, { method: 'POST', token: fac });
  const [e1, e2] = (await call(base, '/api/faculty/labs/lab-1/answer-keys', { token: fac })).data.experiments;
  assert.equal(e1.key.status, 'NOT_STARTED');

  const pending = await call(base, '/api/automation/answer-keys/pending', { token: admin });
  assert.ok(pending.data.pending.some(p => p.id === e1.id));
  assert.equal((await call(base, '/api/automation/answer-keys/pending', { token: fac })).status, 403);

  // Experiment 1: all three agree. Experiment 2: they disagree.
  programsToReturn = ['MAX', 'MAX', 'MAX'];
  const g1 = await call(base, `/api/faculty/experiments/${e1.id}/answer-key/generate`, { method: 'POST', token: fac });
  assert.equal(g1.status, 200, JSON.stringify(g1.data));
  assert.equal(g1.data.key.status, 'READY');
  assert.equal('programs' in g1.data.key, false);

  programsToReturn = ['MAX', 'FIRST', 'WRONG'];
  const g2 = await call(base, `/api/faculty/experiments/${e2.id}/answer-key/generate`, { method: 'POST', token: fac });
  assert.equal(g2.data.key.status, 'NEEDS_FACULTY');
  assert.equal(g2.data.key.examples[0].outputs.length, 3);
  const chosen = await call(base, `/api/faculty/experiments/${e2.id}/answer-key/choose`, { method: 'POST', token: fac, body: { version: 0 } });
  assert.equal(chosen.data.key.status, 'READY');

  // Open experiment 1 now, and check the student's own cases and marks.
  await call(base, '/api/faculty/labs/lab-1/sessions', { method: 'POST', token: fac, body: { mode: 'SINGLE', classId: 'cls-1', experimentId: e1.id, startsAt: new Date(Date.now() - 60_000).toISOString(), durationMinutes: 120 } });
  const detail = await call(base, `/api/student/labs/lab-1/experiments/${e1.id}`, { token: student });
  assert.equal(detail.data.question.testsReady, true);
  assert.equal(detail.data.question.testCases.length, 2);
  assert.equal(detail.data.question.hiddenTestCount, 4);
  assert.equal(JSON.stringify(detail.data).includes('MAX'), false, 'the answer program never reaches a student');

  const right = await call(base, '/api/compiler/evaluate', { method: 'POST', token: student, body: { experimentId: e1.id, language: 'python', code: 'MAX' } });
  assert.equal(right.status, 200, JSON.stringify(right.data));
  assert.equal(right.data.totalTests, 6);
  assert.equal(right.data.scorePct, 100);
  const wrong = await call(base, '/api/compiler/evaluate', { method: 'POST', token: student, body: { experimentId: e1.id, language: 'python', code: 'WRONG' } });
  assert.ok(wrong.data.scorePct < 100);

  assert.equal((await call(base, `/api/faculty/experiments/${e1.id}/answer-key/generate`, { method: 'POST', token: fac })).status, 409, 'a key in use is not rebuilt');
});

test('without an AI key the server says so', async () => {
  const base = await startServer(3246, { GROQ_API_KEY: '' });
  const fac = await token(base, 'faculty@gmail.com');
  const ext = await call(base, '/api/faculty/syllabus/extract', { method: 'POST', token: fac, body: { labId: 'lab-1', pageTexts: PAGES, fileName: 'p.pdf' } });
  await call(base, `/api/faculty/syllabus/${ext.data.syllabus.id}/confirm`, { method: 'POST', token: fac });
  const [e1] = (await call(base, '/api/faculty/labs/lab-1/answer-keys', { token: fac })).data.experiments;
  const r = await call(base, `/api/faculty/experiments/${e1.id}/answer-key/generate`, { method: 'POST', token: fac });
  assert.equal(r.status, 503);
  assert.match(r.data.error, /GROQ_API_KEY/);
});
