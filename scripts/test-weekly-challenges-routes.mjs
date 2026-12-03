// Weekly coding challenges through the real server.
// Run: node --test scripts/test-weekly-challenges-routes.mjs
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
  WRONG: () => '0'
};
const INPUTS = Array.from({ length: 12 }, (_, i) => `${i} ${i * 3} ${i + 1}`);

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

let problemsWritten = 0;
const fakeGroq = () => listen(body => {
  const prompt = body.messages.at(-1).content;
  let content;
  if (prompt.includes('JSON shape: {"title"')) {
    problemsWritten++;
    content = JSON.stringify({ title: `Largest again ${problemsWritten}`, statement: 'Read three integers and print the largest.', inputFormat: 'Three integers.', outputFormat: 'The largest.' });
  } else if (/test inputs/.test(prompt)) {
    content = JSON.stringify({ inputFormat: 'three integers', outputFormat: 'the largest', needsInput: true, multipleCorrectAnswers: false, inputs: INPUTS });
  } else {
    content = JSON.stringify({ code: 'MAX' });
  }
  return { choices: [{ message: { content } }] };
});
const fakePiston = () => listen(body => {
  const code = body.files[0].content.trim().split('\n')[0];
  const fn = IMPL[code];
  return fn ? { run: { stdout: fn(body.stdin) + '\n', stderr: '', code: 0 } } : { run: { stdout: '', stderr: 'NameError', code: 1 } };
});

async function startServer(port, env) {
  const proc = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATABASE_URL: '', NODE_ENV: 'development', JWT_SECRET: 'test-secret-for-weekly-challenges-0123456789', ALLOW_DEMO_LOGIN: 'true', ALLOW_LOCAL_CODE_EXECUTION: 'false', OCR_API_KEY: '', JUDGE0_URL: '', ...env },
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

/** A slot that started this minute, in India time. */
function slotNow() {
  const ist = new Date(Date.now() + 330 * 60_000);
  return { day: ist.getUTCDay(), time: `${String(ist.getUTCHours()).padStart(2, '0')}:${String(ist.getUTCMinutes()).padStart(2, '0')}`, minutes: 60 };
}

test('faculty set the weekly slot, the AI writes three problems, students enter, solve and see the leaderboard', async () => {
  const groq = await fakeGroq();
  const piston = await fakePiston();
  const base = await startServer(3251, { GROQ_API_KEY: 'test-key', GROQ_API_URL: `${groq}/chat`, PISTON_URL: piston });
  const fac = await token(base, 'faculty@gmail.com');
  const student = await token(base, 'student@gmail.com');
  const admin = await token(base, 'smn@gmail.com');

  const ext = await call(base, '/api/faculty/syllabus/extract', { method: 'POST', token: fac, body: { labId: 'lab-1', pageTexts: PAGES, fileName: 'p.pdf' } });
  await call(base, `/api/faculty/syllabus/${ext.data.syllabus.id}/confirm`, { method: 'POST', token: fac });
  const exps = (await call(base, '/api/faculty/labs/lab-1/answer-keys', { token: fac })).data.experiments;

  // Before any lab session there is nothing to base a challenge on.
  let info = await call(base, '/api/faculty/labs/lab-1/challenge', { token: fac });
  assert.deepEqual([info.status, info.data.current, info.data.covered.length, info.data.slotText], [200, null, 0, 'Saturday 10:00, 120 minutes']);
  assert.equal((await call(base, '/api/faculty/labs/lab-1/challenge/prepare', { method: 'POST', token: fac })).status, 409);
  assert.equal((await call(base, '/api/faculty/labs/lab-1/challenge', { token: student })).status, 403);

  // The first experiment had its session last week.
  const r = await call(base, '/api/faculty/labs/lab-1/sessions', { method: 'POST', token: fac, body: { mode: 'SINGLE', classId: 'cls-1', experimentId: exps[0].id, startsAt: new Date(Date.now() - 7 * 864e5).toISOString(), durationMinutes: 120 } });
  assert.equal(r.status, 201, JSON.stringify(r.data));

  // Faculty move this week's slot to now, and prepare it.
  assert.match((await call(base, '/api/faculty/labs/lab-1/challenge/slot', { method: 'PUT', token: fac, body: { day: 1, time: '9:00', minutes: 60 } })).data.error, /start time/);
  assert.equal((await call(base, '/api/faculty/labs/lab-1/challenge/slot', { method: 'PUT', token: fac, body: slotNow() })).status, 200);
  const prepared = await call(base, '/api/faculty/labs/lab-1/challenge/prepare', { method: 'POST', token: fac });
  assert.equal(prepared.status, 200, JSON.stringify(prepared.data));
  const ch = prepared.data.challenge;
  assert.equal(ch.state, 'RUNNING');
  assert.deepEqual(ch.problems.map(p => [p.difficulty, p.status, p.experimentId]), [['EASY', 'READY', exps[0].id], ['MEDIUM', 'READY', exps[0].id], ['HARD', 'READY', exps[0].id]]);
  assert.equal(JSON.stringify(prepared.data).includes('"key"'), false, 'the answer programs never leave the server');
  // Preparing again does not write a second challenge.
  assert.equal((await call(base, '/api/faculty/labs/lab-1/challenge/prepare', { method: 'POST', token: fac })).data.challenge.id, ch.id);
  assert.equal((await call(base, `/api/faculty/challenges/${ch.id}/problems/${ch.problems[0].id}/swap`, { method: 'POST', token: fac, body: {} })).status, 409, 'no swaps once it has started');

  // Challenge problems are not in the question bank or the old contests.
  assert.equal((await call(base, '/api/questions', { token: student })).data.questions.some(q => String(q.id).startsWith('chq:')), false);
  assert.equal((await call(base, '/api/contests', { token: student })).data.contests.some(c => c.id === ch.id), false);

  // The student sees it but must enter before the problems show or answers count.
  let mine = await call(base, '/api/student/challenges', { token: student });
  const lab = mine.data.labs.find(l => l.labId === 'lab-1');
  assert.deepEqual([lab.current.id, lab.current.entered, lab.current.problems.length], [ch.id, false, 0]);
  const qid = ch.problems[0].questionId;
  assert.match((await call(base, '/api/compiler/evaluate', { method: 'POST', token: student, body: { questionId: qid, code: 'MAX', mode: 'CONTEST' } })).data.error, /Enter the challenge/);
  assert.equal((await call(base, `/api/challenges/${ch.id}/enter`, { method: 'POST', token: student })).status, 200);
  const view = await call(base, `/api/challenges/${ch.id}`, { token: student });
  assert.equal(view.data.challenge.problems.length, 3);
  assert.equal(view.data.challenge.problems[0].examples.length, 2);

  // A wrong try, then a right one.
  assert.equal((await call(base, '/api/compiler/evaluate', { method: 'POST', token: student, body: { questionId: qid, code: 'WRONG', mode: 'CONTEST' } })).data.status, 'Wrong Answer');
  const ok = await call(base, '/api/compiler/evaluate', { method: 'POST', token: student, body: { questionId: qid, code: 'MAX', mode: 'CONTEST' } });
  assert.deepEqual([ok.status, ok.data.scorePct, ok.data.status], [200, 100, 'Accepted']);
  assert.equal((await call(base, '/api/compiler/evaluate', { method: 'POST', token: student, body: { questionId: 'chq:nope', code: 'MAX', mode: 'CONTEST' } })).status, 404);

  const board = await call(base, `/api/challenges/${ch.id}/standings`, { token: student });
  const row = board.data.rows[0];
  assert.deepEqual([board.data.rows.length, row.solved, row.problems[qid].wrongBefore, 'rollNumber' in row], [1, 1, 1, false]);
  assert.equal(board.data.me.solved, 1);
  const staffBoard = await call(base, `/api/challenges/${ch.id}/standings`, { token: fac });
  assert.ok('rollNumber' in staffBoard.data.rows[0], 'faculty see roll numbers');

  // Challenge runs never wait for a lab review, and the dashboard counts who took part.
  const progress = await call(base, '/api/faculty/labs/lab-1/progress', { token: fac });
  assert.notEqual(progress.data.students.find(s => s.id === 'usr-student').statuses[exps[0].id], 'AWAITING_REVIEW');
  const dash = await call(base, '/api/lab-dashboard', { token: fac });
  assert.equal(dash.data.labs.find(l => l.labId === 'lab-1').challengeStudents, 1);

  // The student's lab journey shows the challenge running.
  const stages = await call(base, '/api/student/labs/lab-1/stages', { token: student });
  assert.deepEqual([stages.data.challenge.current.state, stages.data.challenge.current.entered], ['RUNNING', true]);

  // The Monday automation is for the super admin only, and does not write a second challenge.
  assert.equal((await call(base, '/api/automation/challenges/weekly', { method: 'POST', token: fac })).status, 403);
  const weekly = await call(base, '/api/automation/challenges/weekly', { method: 'POST', token: admin });
  assert.equal(weekly.status, 200, JSON.stringify(weekly.data));
  assert.equal(weekly.data.results.find(x => x.labId === 'lab-1').ready, true);
  assert.equal(problemsWritten, 3, 'no problems written again');
  const reminders = await call(base, '/api/automation/challenges/reminders', { token: admin });
  assert.deepEqual(reminders.data.reminders, [], 'it has already started');
});
