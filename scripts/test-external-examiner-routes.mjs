// The external examiner and the lab audit log through the real server.
// Run: node --test scripts/test-external-examiner-routes.mjs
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
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATABASE_URL: '', NODE_ENV: 'development', JWT_SECRET: 'test-secret-for-external-examiner-0123456789', ALLOW_DEMO_LOGIN: 'true', ALLOW_LOCAL_CODE_EXECUTION: 'false', OCR_API_KEY: '', JUDGE0_URL: '', ...env },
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

test('an assigned external examiner reviews, changes with a reason, and finalises; the audit log shows it', async () => {
  const groq = await fakeGroq();
  const piston = await fakePiston();
  const base = await startServer(3249, { GROQ_API_KEY: 'test-key', GROQ_API_URL: `${groq}/chat`, PISTON_URL: piston });
  const fac = await token(base, 'faculty@gmail.com');
  const hod = await token(base, 'hod@gmail.com');
  const other = await token(base, 'faculty.raj@gmail.com');
  const student = await token(base, 'student@gmail.com');
  const examiner = await token(base, 'examiner@gmail.com');
  assert.ok(examiner, 'the examiner can sign in');

  const ext = await call(base, '/api/faculty/syllabus/extract', { method: 'POST', token: fac, body: { labId: 'lab-1', pageTexts: PAGES, fileName: 'p.pdf' } });
  await call(base, `/api/faculty/syllabus/${ext.data.syllabus.id}/confirm`, { method: 'POST', token: fac });
  const exps = (await call(base, '/api/faculty/labs/lab-1/answer-keys', { token: fac })).data.experiments;
  for (const e of exps) await call(base, `/api/faculty/experiments/${e.id}/answer-key/generate`, { method: 'POST', token: fac });

  // The syllabus was finished last week, and the internal exam was held after it.
  const weekAgo = Date.now() - 7 * 864e5;
  for (const [i, e] of exps.entries()) {
    const r = await call(base, '/api/faculty/labs/lab-1/sessions', { method: 'POST', token: fac, body: { mode: 'SINGLE', classId: 'cls-1', experimentId: e.id, startsAt: new Date(weekAgo + i * 864e5).toISOString(), durationMinutes: 120 } });
    assert.equal(r.status, 201, JSON.stringify(r.data));
  }
  const internal = await call(base, '/api/faculty/labs/lab-1/exams', { method: 'POST', token: fac, body: { kind: 'INTERNAL', startsAt: new Date(Date.now() - 3 * 864e5).toISOString(), durationMinutes: 60, marks: 20 } });
  assert.equal(internal.status, 201, JSON.stringify(internal.data));

  // An external exam whose window closes a few seconds from now.
  const closesAt = Date.now() + 5000;
  const made = await call(base, '/api/faculty/labs/lab-1/exams', { method: 'POST', token: fac, body: { kind: 'EXTERNAL', startsAt: new Date(closesAt - 30 * 60_000).toISOString(), durationMinutes: 30, marks: 20 } });
  assert.equal(made.status, 201, JSON.stringify(made.data));
  const examId = made.data.exam.id;

  const listed = await call(base, '/api/faculty/labs/lab-1/exams', { token: fac });
  assert.deepEqual(listed.data.examinerChoices.map(c => c.id), ['usr-examiner']);
  assert.equal((await call(base, `/api/faculty/lab-exams/${internal.data.exam.id}/examiners`, { method: 'PUT', token: fac, body: { examinerIds: ['usr-examiner'] } })).status, 400, 'internal exams have no examiner');
  assert.equal((await call(base, `/api/faculty/lab-exams/${examId}/examiners`, { method: 'PUT', token: fac, body: { examinerIds: ['usr-faculty2'] } })).status, 400, 'a faculty account is not an examiner');
  assert.equal((await call(base, `/api/faculty/lab-exams/${examId}/examiners`, { method: 'PUT', token: other, body: { examinerIds: ['usr-examiner'] } })).status, 404, 'only the lab\'s own faculty');
  assert.equal((await call(base, `/api/faculty/lab-exams/${examId}/examiners`, { method: 'PUT', token: fac, body: { examinerIds: ['usr-examiner'] } })).status, 200);

  // The student sits it.
  const started = await call(base, `/api/student/lab-exams/${examId}/start`, { method: 'POST', token: student });
  assert.equal(started.status, 200, JSON.stringify(started.data));
  const run = await call(base, '/api/compiler/evaluate', { method: 'POST', token: student, body: { experimentId: started.data.attempt.experimentId, code: CODE_OK, labExamId: examId, mode: 'LAB_EXAM' } });
  assert.equal(run.data.scorePct, 100, JSON.stringify(run.data));
  await call(base, '/api/exam/log-activity', { method: 'POST', token: student, body: { assessmentId: `labexam:${examId}`, eventType: 'PASTE_ATTEMPT' } });
  const progress = await call(base, '/api/faculty/labs/lab-1/progress', { token: fac });
  assert.equal(progress.data.students.find(s => s.id === 'usr-student').statuses[started.data.attempt.experimentId], 'LOCKED', 'an exam run does not wait for a lab review');

  // While it runs, the examiner sees the exam but no results, and cannot change marks.
  let mine = await call(base, '/api/examiner/exams', { token: examiner });
  assert.deepEqual([mine.data.exams.length, mine.data.exams[0].closed, mine.data.exams[0].results.length], [1, false, 0]);
  assert.match((await call(base, `/api/examiner/lab-exams/${examId}/marks`, { method: 'POST', token: examiner, body: { studentId: 'usr-student', mark: 10, reason: 'too early' } })).data.error, /after the exam closes/);
  assert.equal((await call(base, '/api/examiner/exams', { token: student })).status, 403);

  await new Promise(r => setTimeout(r, Math.max(0, closesAt - Date.now()) + 300));
  mine = await call(base, '/api/examiner/exams', { token: examiner });
  const row = mine.data.exams[0].results[0];
  assert.deepEqual([row.studentId, row.mark, row.events.PASTE_ATTEMPT], ['usr-student', 20, 1]);

  assert.match((await call(base, `/api/examiner/lab-exams/${examId}/marks`, { method: 'POST', token: examiner, body: { studentId: 'usr-student', mark: 16 } })).data.error, /reason/);
  const changed = await call(base, `/api/examiner/lab-exams/${examId}/marks`, { method: 'POST', token: examiner, body: { studentId: 'usr-student', mark: 16, reason: 'Could not explain the loop' } });
  assert.deepEqual([changed.data.result.mark, changed.data.result.autoMark], [16, 20]);

  // The changed mark is the one faculty and the student see.
  const facRow = (await call(base, '/api/faculty/labs/lab-1/exams', { token: fac })).data.exams.find(x => x.id === examId).results[0];
  assert.deepEqual([facRow.mark, facRow.moderated, facRow.moderationReason], [16, true, 'Could not explain the loop']);
  const stages = await call(base, '/api/student/labs/lab-1/stages', { token: student });
  assert.equal(stages.data.exams.find(x => x.id === examId).result.mark, 16);

  assert.equal((await call(base, `/api/examiner/lab-exams/${examId}/finalize`, { method: 'POST', token: examiner })).status, 200);
  assert.match((await call(base, `/api/examiner/lab-exams/${examId}/marks`, { method: 'POST', token: examiner, body: { studentId: 'usr-student', mark: 18, reason: 'second thoughts' } })).data.error, /locked/);
  assert.equal((await call(base, `/api/faculty/lab-exams/${examId}/examiners`, { method: 'PUT', token: fac, body: { examinerIds: [] } })).status, 400);

  // The audit log: the lab's faculty and the HOD see it; other faculty do not.
  for (const t of [fac, hod]) {
    const log = await call(base, '/api/lab-audit-logs?labId=lab-1', { token: t });
    const actions = log.data.logs.map(l => l.action);
    for (const a of ['LAB_EXAM_FINALIZED', 'LAB_EXAM_MARK_CHANGED', 'LAB_EXAMINERS_ASSIGNED', 'LAB_EXAM_STARTED', 'SYLLABUS_UPLOADED']) assert.ok(actions.includes(a), `${a} in ${actions}`);
  }
  const searched = await call(base, '/api/lab-audit-logs?search=explain%20the%20loop', { token: fac });
  assert.deepEqual(searched.data.logs.map(l => l.action), ['LAB_EXAM_MARK_CHANGED']);
  assert.equal((await call(base, '/api/lab-audit-logs?labId=lab-1', { token: other })).status, 404);
  assert.equal((await call(base, '/api/lab-audit-logs', { token: student })).status, 403);
});
