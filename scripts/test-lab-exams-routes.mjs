// Internal and external lab exams through the real server.
// Run: node --test scripts/test-lab-exams-routes.mjs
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
  const prompt = body.messages.at(-1).content;
  const content = /test inputs/.test(prompt)
    ? JSON.stringify({ inputFormat: 'three integers', outputFormat: 'the largest', needsInput: true, multipleCorrectAnswers: false, inputs: INPUTS })
    : /viva questions/.test(prompt)
      ? JSON.stringify({ questions: Array.from({ length: 6 }, (_, i) => ({ text: `Viva question ${i + 1}?` })) })
      : /Viva transcript/.test(prompt)
        ? JSON.stringify({ scores: [1, 1, 1, 0.5, 0.5, 0].map(score => ({ score, feedback: 'Good thinking.' })), overall: 'You explained your approach clearly.' })
        : JSON.stringify({ code: 'MAX' });
  return { choices: [{ message: { content } }] };
});
const fakePiston = () => listen(body => {
  const code = body.files[0].content.trim().split('\n')[0];
  const fn = IMPL[code];
  return fn ? { run: { stdout: fn(body.stdin) + '\n', stderr: '', code: 0 } } : { run: { stdout: '', stderr: 'NameError', code: 1 } };
});

async function startServer(port, env) {
  const proc = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATABASE_URL: '', NODE_ENV: 'development', JWT_SECRET: 'test-secret-for-lab-exams-suite-0123456789', ALLOW_DEMO_LOGIN: 'true', ALLOW_LOCAL_CODE_EXECUTION: 'false', OCR_API_KEY: '', JUDGE0_URL: '', ...env },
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



const CODE_OK = 'MAX\n# reads three numbers and prints the largest';

test('the internal exam opens for every student on its date, with its own clock and proctoring', async () => {
  const groq = await fakeGroq();
  const piston = await fakePiston();
  const base = await startServer(3248, { GROQ_API_KEY: 'test-key', GROQ_API_URL: `${groq}/chat`, PISTON_URL: piston });
  const fac = await token(base, 'faculty@gmail.com');
  const student = await token(base, 'student@gmail.com');

  const ext = await call(base, '/api/faculty/syllabus/extract', { method: 'POST', token: fac, body: { labId: 'lab-1', pageTexts: PAGES, fileName: 'p.pdf' } });
  await call(base, `/api/faculty/syllabus/${ext.data.syllabus.id}/confirm`, { method: 'POST', token: fac });
  const exps = (await call(base, '/api/faculty/labs/lab-1/answer-keys', { token: fac })).data.experiments;
  for (const e of exps) assert.equal((await call(base, `/api/faculty/experiments/${e.id}/answer-key/generate`, { method: 'POST', token: fac })).data.key.status, 'READY');

  // Before the sessions have happened, nothing is open.
  assert.equal((await call(base, '/api/compiler/evaluate', { method: 'POST', token: student, body: { experimentId: exps[0].id, code: CODE_OK } })).status, 403);

  // Both sessions are over (they were last week). Experiments stay closed after their
  // session: practice now happens in the weekly challenges.
  const weekAgo = Date.now() - 7 * 864e5;
  for (const [i, e] of exps.entries()) {
    const r = await call(base, '/api/faculty/labs/lab-1/sessions', { method: 'POST', token: fac, body: { mode: 'SINGLE', classId: 'cls-1', experimentId: e.id, startsAt: new Date(weekAgo + i * 864e5).toISOString(), durationMinutes: 120 } });
    assert.equal(r.status, 201, JSON.stringify(r.data));
  }
  assert.equal((await call(base, '/api/compiler/evaluate', { method: 'POST', token: student, body: { experimentId: exps[0].id, code: CODE_OK } })).status, 403);

  // The external exam comes after the internal one.
  const tooSoon = await call(base, '/api/faculty/labs/lab-1/exams', { method: 'POST', token: fac, body: { kind: 'EXTERNAL', startsAt: new Date(Date.now() + 864e5).toISOString(), durationMinutes: 180, marks: 50 } });
  assert.match(tooSoon.data.error, /internal exam first/);

  // An internal exam open now opens for every student, with no practice condition.
  const internal = await call(base, '/api/faculty/labs/lab-1/exams', { method: 'POST', token: fac, body: { kind: 'INTERNAL', startsAt: new Date(Date.now() - 60_000).toISOString(), durationMinutes: 60, marks: 20, partialMarks: true } });
  assert.equal(internal.status, 201, JSON.stringify(internal.data));
  const examId = internal.data.exam.id;
  const stages = await call(base, '/api/student/labs/lab-1/stages', { token: student });
  assert.equal(stages.data.exams[0].state, 'OPEN');

  const started = await call(base, `/api/student/lab-exams/${examId}/start`, { method: 'POST', token: student });
  assert.equal(started.status, 200, JSON.stringify(started.data));
  const drawn = started.data.attempt.experimentId;
  assert.ok(started.data.remainingSeconds > 3000);
  const other = exps.find(e => e.id !== drawn).id;
  assert.equal((await call(base, '/api/compiler/evaluate', { method: 'POST', token: student, body: { experimentId: other, code: CODE_OK, labExamId: examId, mode: 'LAB_EXAM' } })).status, 403);

  const detail = await call(base, `/api/student/labs/lab-1/experiments/${drawn}?labExamId=${examId}`, { token: student });
  const labPair = await call(base, `/api/student/labs/lab-1/experiments/${drawn}`, { token: student });
  assert.notDeepEqual(detail.data.question.testCases.map(t => t.id), labPair.data.question.testCases.map(t => t.id), 'the exam uses a different pair of cases');

  const run = await call(base, '/api/compiler/evaluate', { method: 'POST', token: student, body: { experimentId: drawn, code: CODE_OK, labExamId: examId, mode: 'LAB_EXAM' } });
  assert.equal(run.status, 200, JSON.stringify(run.data));
  await call(base, '/api/exam/log-activity', { method: 'POST', token: student, body: { assessmentId: `labexam:${examId}`, eventType: 'TAB_SWITCH' } });
  await call(base, `/api/student/lab-exams/${examId}/hand-in`, { method: 'POST', token: student });
  assert.equal((await call(base, '/api/compiler/evaluate', { method: 'POST', token: student, body: { experimentId: drawn, code: CODE_OK, labExamId: examId } })).status, 403, 'no runs after handing in');

  const results = await call(base, '/api/faculty/labs/lab-1/exams', { token: fac });
  const row = results.data.exams[0].results[0];
  assert.deepEqual([row.mark, row.outOf, row.events.TAB_SWITCH], [20, 20, 1]);

  // The external exam finishes before the end semester exams.
  const endSem = (startsAt) => call(base, '/api/faculty/labs/lab-1/end-semester', { method: 'PUT', token: fac, body: { startsAt } });
  assert.equal((await endSem(new Date(Date.now() + 864e5 + 3_600_000).toISOString())).status, 200);
  const clash = await call(base, '/api/faculty/labs/lab-1/exams', { method: 'POST', token: fac, body: { kind: 'EXTERNAL', startsAt: new Date(Date.now() + 864e5).toISOString(), durationMinutes: 180, marks: 50 } });
  assert.match(clash.data.error, /before the end semester exams/);
  assert.equal((await endSem(new Date(Date.now() + 3 * 864e5).toISOString())).status, 200);

  // The external exam opens on its date, for everyone.
  const later = await call(base, '/api/faculty/labs/lab-1/exams', { method: 'POST', token: fac, body: { kind: 'EXTERNAL', startsAt: new Date(Date.now() + 864e5).toISOString(), durationMinutes: 180, marks: 50 } });
  assert.match((await call(base, `/api/student/lab-exams/${later.data.exam.id}/start`, { method: 'POST', token: student })).data.error, /opens at/);
  assert.equal((await call(base, `/api/faculty/lab-exams/${later.data.exam.id}`, { method: 'DELETE', token: fac })).status, 200);
  assert.equal((await call(base, `/api/faculty/lab-exams/${examId}`, { method: 'DELETE', token: fac })).status, 409);
});
