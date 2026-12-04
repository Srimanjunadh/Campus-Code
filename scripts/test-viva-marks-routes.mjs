// Lab viva through the real server: pass the tests, answer the AI's questions, faculty confirm the mark.
// Run: node --test scripts/test-viva-marks-routes.mjs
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
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATABASE_URL: '', NODE_ENV: 'development', JWT_SECRET: 'test-secret-for-viva-marks-suite-0123456789', ALLOW_DEMO_LOGIN: 'true', ALLOW_LOCAL_CODE_EXECUTION: 'false', OCR_API_KEY: '', JUDGE0_URL: '', ...env },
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


test('passing writes the viva at once; take it, faculty confirm the mark out of 5', async () => {
  const groq = await fakeGroq();
  const piston = await fakePiston();
  const base = await startServer(3247, { GROQ_API_KEY: 'test-key', GROQ_API_URL: `${groq}/chat`, PISTON_URL: piston });
  const fac = await token(base, 'faculty@gmail.com');
  const student = await token(base, 'student@gmail.com');

  const ext = await call(base, '/api/faculty/syllabus/extract', { method: 'POST', token: fac, body: { labId: 'lab-1', pageTexts: PAGES, fileName: 'p.pdf' } });
  await call(base, `/api/faculty/syllabus/${ext.data.syllabus.id}/confirm`, { method: 'POST', token: fac });
  const [e1] = (await call(base, '/api/faculty/labs/lab-1/answer-keys', { token: fac })).data.experiments;
  assert.equal((await call(base, `/api/faculty/experiments/${e1.id}/answer-key/generate`, { method: 'POST', token: fac })).data.key.status, 'READY');
  await call(base, '/api/faculty/labs/lab-1/sessions', { method: 'POST', token: fac, body: { mode: 'SINGLE', classId: 'cls-1', experimentId: e1.id, startsAt: new Date(Date.now() - 60_000).toISOString(), durationMinutes: 120 } });
  assert.equal((await call(base, '/api/faculty/labs/lab-1/viva-settings', { method: 'PUT', token: fac, body: { questions: 6 } })).status, 200);

  const half = await call(base, '/api/compiler/evaluate', { method: 'POST', token: student, body: { experimentId: e1.id, language: 'python', code: 'WRONG\n# reads three numbers and prints one' } });
  assert.equal((await call(base, '/api/viva/start', { method: 'POST', token: student, body: { submissionId: half.data.submissionId } })).status, 409, 'no viva before passing');
  const lab0 = await call(base, '/api/student/labs/lab-1', { token: student });
  assert.equal(lab0.data.experiments.find(e => e.id === e1.id).viva.status, 'NOT_DUE');

  const pass = await call(base, '/api/compiler/evaluate', { method: 'POST', token: student, body: { experimentId: e1.id, language: 'python', code: 'MAX\n# reads three numbers and prints the largest' } });
  assert.equal(pass.data.scorePct, 100);
  assert.equal(pass.data.viva.status, 'READY', 'passing the experiment brings the viva straight away');
  assert.equal(half.data.viva, null, 'no viva for a run that did not pass');

  // The questions are written in the background, without the student pressing anything.
  let state;
  for (let i = 0; i < 50; i++) {
    state = (await call(base, '/api/student/labs/lab-1', { token: student })).data.experiments.find(e => e.id === e1.id).viva;
    if (state.status !== 'DUE') break;
    await new Promise(r => setTimeout(r, 100));
  }
  assert.equal(state.status, 'READY');
  assert.ok(state.vivaId);

  const start = await call(base, '/api/viva/start', { method: 'POST', token: student, body: { submissionId: pass.data.submissionId } });
  assert.equal(start.status, 200, JSON.stringify(start.data));
  const viva = start.data.viva;
  assert.equal(viva.id, state.vivaId, 'opening the viva uses the questions already written');
  assert.equal(viva.autoGenerated, true);

  // Passing again does not write a second viva.
  const again = await call(base, '/api/compiler/evaluate', { method: 'POST', token: student, body: { experimentId: e1.id, language: 'python', code: 'MAX\n# reads three numbers and prints the largest one' } });
  assert.equal(again.data.viva.vivaId, viva.id);
  assert.equal(viva.questions.length, 6);
  assert.equal(viva.questions[0].text, 'Viva question 1?');
  for (const q of viva.questions) {
    await call(base, `/api/viva/${viva.id}/answer`, { method: 'POST', token: student, body: { questionId: q.id, text: `I used max over the three numbers for ${q.id}` } });
  }
  const fin = await call(base, `/api/viva/${viva.id}/finish`, { method: 'POST', token: student });
  assert.equal(fin.data.feedback, 'You explained your approach clearly.');
  const mine = await call(base, `/api/viva/${viva.id}`, { token: student });
  assert.equal(mine.data.viva.marking.suggestedMark, undefined, 'students do not see the suggestion before faculty confirm');
  assert.equal((await call(base, '/api/viva/start', { method: 'POST', token: student, body: { submissionId: pass.data.submissionId } })).data.viva.id, viva.id, 'one viva per experiment');

  const list = await call(base, '/api/faculty/labs/lab-1/vivas', { token: fac });
  const row = list.data.vivas.find(v => v.id === viva.id);
  assert.equal(row.suggestedMark, 3.5);
  assert.equal(row.transcript[0].score, 1);
  assert.match((await call(base, `/api/faculty/vivas/${viva.id}/mark`, { method: 'POST', token: fac, body: { mark: 4 } })).data.error, /reason/);
  assert.equal((await call(base, '/api/faculty/labs/lab-1/vivas/accept', { method: 'POST', token: fac })).data.accepted, 1);

  const lab2 = await call(base, '/api/student/labs/lab-1', { token: student });
  assert.deepEqual(lab2.data.experiments.find(e => e.id === e1.id).viva.mark, 3.5);
});
