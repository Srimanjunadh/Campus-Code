// Autosave of student code, and the students who missed a lab session.
// Run: node --test scripts/test-autosave-makeup.mjs
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { missedStudents } from '../lib/lab-sessions.mjs';

const H = 3_600_000;
const NOW = Date.parse('2026-12-10T10:00:00Z');

test('a student who did not work in the session, and has no make-up, is listed as missed', () => {
  const experiments = [{ id: 'e1' }, { id: 'e2' }];
  const students = [{ id: 's1', classId: 'c1' }, { id: 's2', classId: 'c1' }, { id: 's3', classId: 'c1' }, { id: 's4', classId: 'c2' }];
  const at = t => new Date(t).toISOString();
  const sessions = [
    { experimentId: 'e1', kind: 'REGULAR', classId: 'c1', startsAt: at(NOW - 3 * H), endsAt: at(NOW - H) },
    { experimentId: 'e2', kind: 'REGULAR', classId: 'c1', startsAt: at(NOW + H), endsAt: at(NOW + 3 * H) },
    { experimentId: 'e1', kind: 'MAKEUP', studentIds: ['s3'], startsAt: at(NOW + H), endsAt: at(NOW + 3 * H) }
  ];
  const submissions = [
    { userId: 's1', experimentId: 'e1', stage: 'LAB' },
    { userId: 's2', experimentId: 'e1', stage: 'INTERNAL' }
  ];
  assert.deepEqual(missedStudents({ experiments, sessions, students, submissions, now: NOW }), { e1: ['s2'] },
    's1 worked, s3 has a make-up, s4 is another class, an exam run is not lab work, e2 has not happened');
});

const servers = [];
after(() => servers.forEach(p => p.kill()));

async function startServer(port) {
  const proc = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATABASE_URL: '', NODE_ENV: 'development', JWT_SECRET: 'test-secret-for-autosave-suite-0123456789', ALLOW_DEMO_LOGIN: 'true', ALLOW_LOCAL_CODE_EXECUTION: 'false', GROQ_API_KEY: '', OCR_API_KEY: '', JUDGE0_URL: '' },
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

test('a draft is saved per student, question, exam and language, and only its owner gets it back', async () => {
  const base = await startServer(3252);
  const student = await token(base, 'student@gmail.com');
  const faculty = await token(base, 'faculty@gmail.com');
  const q = 'questionId=exp%3Ae1&language=Python';

  assert.equal((await call(base, `/api/drafts?${q}`)).status, 401);
  assert.equal((await call(base, '/api/drafts', { method: 'PUT', token: student, body: { code: 'x' } })).status, 400);
  assert.deepEqual((await call(base, `/api/drafts?${q}`, { token: student })).data, { draft: null });

  const saved = await call(base, '/api/drafts', { method: 'PUT', token: student, body: { questionId: 'exp:e1', language: 'Python', code: 'print(1)' } });
  assert.equal(saved.status, 200);
  await call(base, '/api/drafts', { method: 'PUT', token: student, body: { questionId: 'exp:e1', language: 'Python', code: 'print(2)' } });
  assert.equal((await call(base, `/api/drafts?${q}`, { token: student })).data.draft.code, 'print(2)', 'the latest save wins');
  assert.equal((await call(base, `/api/drafts?${q}&labExamId=lx1`, { token: student })).data.draft, null, 'an exam keeps its own draft');
  assert.equal((await call(base, '/api/drafts?questionId=exp%3Ae1&language=C', { token: student })).data.draft, null, 'each language its own');
  assert.equal((await call(base, `/api/drafts?${q}`, { token: faculty })).data.draft, null, 'nobody else sees it');
  assert.equal((await call(base, '/api/drafts', { method: 'PUT', token: student, body: { questionId: 'exp:e1', language: 'Python', code: 'x'.repeat(100_001) } })).status, 413);
});
