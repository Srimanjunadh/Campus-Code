// The uploaded timetable and slot-wise exams through the real server.
// Run: node --test scripts/test-timetable-routes.mjs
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
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATABASE_URL: '', NODE_ENV: 'development', JWT_SECRET: 'test-secret-for-timetable-suite-0123456789', ALLOW_DEMO_LOGIN: 'true', ALLOW_LOCAL_CODE_EXECUTION: 'false', OCR_API_KEY: '', JUDGE0_URL: '', ...env },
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
const day = d => new Date(Date.now() + d * 864e5 + 330 * 60_000).toISOString().slice(0, 10);

test('the uploaded timetable makes each batch its sessions, and exams run slot-wise per batch', async () => {
  const groq = await fakeGroq();
  const piston = await fakePiston();
  const base = await startServer(3262, { GROQ_API_KEY: 'test-key', GROQ_API_URL: `${groq}/chat`, PISTON_URL: piston });
  const fac = await token(base, 'faculty@gmail.com');
  const batchA = await token(base, 'student@gmail.com');           // CS Section A (cls-1)
  const batchB = await token(base, 'aditya.verma@campuscode.edu'); // CS Section B (cls-2)

  const ext = await call(base, '/api/faculty/syllabus/extract', { method: 'POST', token: fac, body: { labId: 'lab-1', pageTexts: PAGES, fileName: 'p.pdf' } });
  await call(base, `/api/faculty/syllabus/${ext.data.syllabus.id}/confirm`, { method: 'POST', token: fac });
  const exps = (await call(base, '/api/faculty/labs/lab-1/answer-keys', { token: fac })).data.experiments;
  for (const e of exps) assert.equal((await call(base, `/api/faculty/experiments/${e.id}/answer-key/generate`, { method: 'POST', token: fac })).data.key.status, 'READY');

  // Mistakes are named by row.
  const bad = await call(base, '/api/faculty/labs/lab-1/timetable', { method: 'POST', token: fac, body: { csv: 'CS Section Z,Mon,09:00,12:00', fromDate: day(-21) } });
  assert.equal(bad.status, 400);
  assert.match(bad.data.error, /Row 1/);

  // Students cannot upload a timetable.
  assert.equal((await call(base, '/api/faculty/labs/lab-1/timetable', { method: 'POST', token: batchA, body: { csv: '' } })).status, 403);

  // Section A on Mondays, Section B on Wednesdays, three weeks ago: both experiments are done.
  const csv = 'batch,day,start,end\nCS Section A,Mon,09:00,12:00\nCS Section B,Wed,13:00,15:00';
  const up = await call(base, '/api/faculty/labs/lab-1/timetable', { method: 'POST', token: fac, body: { csv, fromDate: day(-21) } });
  assert.equal(up.status, 201, JSON.stringify(up.data));
  assert.equal(up.data.sessions, 4, 'two experiments for each of two batches');
  const info = (await call(base, '/api/faculty/labs/lab-1/sessions', { token: fac })).data;
  assert.deepEqual(info.timetable.slots.map(s => [s.day, s.start, s.end, s.batches]), [['Mon', '09:00', '12:00', ['CS Section A']], ['Wed', '13:00', '15:00', ['CS Section B']]]);
  assert.ok(info.sessions.every(s => Date.parse(s.endsAt) < Date.now()));
  // Uploading again adds nothing: every experiment already has its session.
  assert.equal((await call(base, '/api/faculty/labs/lab-1/timetable', { method: 'POST', token: fac, body: { csv, fromDate: day(-21) } })).status, 400);

  // Slot-wise internal exam: one exam per batch, at that batch's own slot.
  const slotWise = await call(base, '/api/faculty/labs/lab-1/exams', { method: 'POST', token: fac, body: { kind: 'INTERNAL', byTimetable: true, fromDate: day(1), marks: 20 } });
  assert.equal(slotWise.status, 201, JSON.stringify(slotWise.data));
  assert.deepEqual(slotWise.data.exams.map(x => [x.classId, x.durationMinutes]), [['cls-1', 180], ['cls-2', 120]]);
  const seen = async t => (await call(base, '/api/student/labs/lab-1/stages', { token: t })).data.exams.map(x => x.id);
  assert.deepEqual(await seen(batchA), [slotWise.data.exams[0].id], 'each batch sees only its own exam');
  assert.deepEqual(await seen(batchB), [slotWise.data.exams[1].id]);
  for (const x of slotWise.data.exams) assert.equal((await call(base, `/api/faculty/lab-exams/${x.id}`, { method: 'DELETE', token: fac })).status, 200);

  // A batch exam open now: only that batch can start it.
  const now = await call(base, '/api/faculty/labs/lab-1/exams', { method: 'POST', token: fac, body: { kind: 'INTERNAL', classId: 'cls-1', startsAt: new Date(Date.now() - 60_000).toISOString(), durationMinutes: 60, marks: 20 } });
  assert.equal(now.status, 201, JSON.stringify(now.data));
  const examId = now.data.exam.id;
  assert.equal((await call(base, `/api/student/lab-exams/${examId}/start`, { method: 'POST', token: batchB })).status, 404);
  const started = await call(base, `/api/student/lab-exams/${examId}/start`, { method: 'POST', token: batchA });
  assert.equal(started.status, 200, JSON.stringify(started.data));
  const run = await call(base, '/api/compiler/evaluate', { method: 'POST', token: batchA, body: { experimentId: started.data.attempt.experimentId, code: CODE_OK, labExamId: examId, mode: 'LAB_EXAM' } });
  assert.equal(run.data.scorePct, 100);
  const listed = (await call(base, '/api/faculty/labs/lab-1/exams', { token: fac })).data;
  assert.equal(listed.exams[0].className, 'CS Section A');
  assert.equal(listed.hasTimetable, true);

  // Section B has not had its internal exam, so its external exam cannot come yet.
  const early = await call(base, '/api/faculty/labs/lab-1/exams', { method: 'POST', token: fac, body: { kind: 'EXTERNAL', classId: 'cls-2', startsAt: new Date(Date.now() + 2 * 864e5).toISOString(), durationMinutes: 60, marks: 50 } });
  assert.match(early.data.error, /internal exam first/);
});
