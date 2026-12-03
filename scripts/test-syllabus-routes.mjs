// Syllabus upload -> review -> confirm, through the real server (no AI key: parser only).
// Run: node --test scripts/test-syllabus-routes.mjs
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';

const servers = [];
after(() => servers.forEach(p => p.kill()));

async function startServer(port) {
  const proc = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATABASE_URL: '', NODE_ENV: 'development', JWT_SECRET: 'test-secret-for-syllabus-suite-0123456789', ALLOW_DEMO_LOGIN: 'true', ALLOW_LOCAL_CODE_EXECUTION: 'false', GROQ_API_KEY: '', OCR_API_KEY: '' },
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

const PAGES = [
  'PYTHON PROGRAMMING LAB\nCourse Objectives:\nLearn Python.\n',
  'List of Experiments:\nWeek 1:\nWrite a program to find the largest of three numbers.\nWeek 2:\nWrite a program to print the Fibonacci series up to n terms.\nWeek 3:\nWrite a program to check whether a string is a palindrome.\nText Books:\n1. Python, Someone.'
];

test('faculty upload, edit and confirm; students see the experiments locked; other faculty are kept out', async () => {
  const base = await startServer(3241);
  const fac = await token(base, 'faculty@gmail.com');
  const other = await token(base, 'faculty.raj@gmail.com');
  const student = await token(base, 'student@gmail.com');

  const ext = await call(base, '/api/faculty/syllabus/extract', { method: 'POST', token: fac, body: { labId: 'lab-1', pageTexts: PAGES, fileName: 'python.pdf', regulation: 'R23' } });
  assert.equal(ext.status, 201, JSON.stringify(ext.data));
  const syl = ext.data.syllabus;
  assert.equal(syl.experiments.length, 3);
  assert.equal(syl.experiments[1].statement, 'Write a program to print the Fibonacci series up to n terms.');
  assert.ok(syl.warnings.some(w => /AI is not configured/.test(w)));
  assert.equal('extractedText' in syl, false);

  assert.equal((await call(base, '/api/faculty/labs/lab-1/syllabi', { token: other })).status, 404, 'another faculty member cannot see this lab');
  assert.equal((await call(base, `/api/faculty/syllabus/${syl.id}/confirm`, { method: 'POST', token: other })).status, 404);
  assert.equal((await call(base, `/api/faculty/syllabus/${syl.id}/confirm`, { method: 'POST', token: student })).status, 403);

  const edited = await call(base, `/api/faculty/syllabus/${syl.id}`, { method: 'PUT', token: fac, body: { experiments: syl.experiments.slice(0, 2) } });
  assert.equal(edited.status, 200);
  assert.equal(edited.data.syllabus.experiments.length, 2);

  const conf = await call(base, `/api/faculty/syllabus/${syl.id}/confirm`, { method: 'POST', token: fac });
  assert.equal(conf.status, 200, JSON.stringify(conf.data));
  assert.equal(conf.data.experiments, 2);

  const lab = await call(base, '/api/student/labs/lab-1', { token: student });
  assert.equal(lab.status, 200);
  const mine = lab.data.experiments.filter(e => e.syllabusId === syl.id);
  assert.equal(mine.length, 2);
  assert.ok(mine.every(e => e.isOpen === false && e.status === 'LOCKED'), 'confirmed experiments stay locked until a lab session');

  const list = await call(base, '/api/faculty/labs/lab-1/syllabi', { token: fac });
  assert.equal(list.data.syllabi[0].status, 'CONFIRMED');
});

test('OCR without an AI key says so instead of failing silently', async () => {
  const base = await startServer(3242);
  const fac = await token(base, 'faculty@gmail.com');
  const r = await call(base, '/api/faculty/syllabus/ocr-page', { method: 'POST', token: fac, body: { image: 'data:image/png;base64,AAAA' } });
  assert.equal(r.status, 503);
  assert.match(r.data.error, /GROQ_API_KEY/);
});
