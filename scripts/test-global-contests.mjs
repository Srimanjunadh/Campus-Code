// Global Contests: set by the platform admin, open to every college, one leaderboard.
// Run: node --test scripts/test-global-contests.mjs
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import http from 'node:http';
import { snapshotProblems, publicProblem, boardForViewer } from '../lib/global-contests.mjs';

test('problems are copied with their tests, and entrants never see the hidden ones', () => {
  const [p] = snapshotProblems('ct-1', [{ title: 'Sum', problemDescription: 'Add two numbers.', testCases: [{ id: 'a', input: '1 2', expected: '3' }, { id: 'b', input: '5 5', expected: '10', hidden: true }] }]);
  assert.equal(p.id, 'ct-1-1');
  assert.equal(p.tests.length, 2);
  const shown = publicProblem(p);
  assert.equal(shown.questionId, 'gcq:ct-1-1');
  assert.deepEqual(shown.examples.map(t => t.expected), ['3']);
  assert.ok(!JSON.stringify(shown).includes('"10"'));
});

test('the leaderboard shows the college; roll numbers only to the admin and to staff of that college', () => {
  const users = [{ id: 'a', tenantId: 't1' }, { id: 'b', tenantId: 't2' }];
  const tenants = [{ id: 't1', name: 'One' }, { id: 't2', name: 'Two' }];
  const rows = [{ userId: 'a', name: 'A', rollNumber: 'R-A' }, { userId: 'b', name: 'B', rollNumber: 'R-B' }];
  const view = viewer => boardForViewer(rows, viewer, { users, tenants }).map(r => [r.college, r.rollNumber]);
  assert.deepEqual(view({ role: 'STUDENT', tenantId: 't1' }), [['One', undefined], ['Two', undefined]]);
  assert.deepEqual(view({ role: 'FACULTY', tenantId: 't1' }), [['One', 'R-A'], ['Two', undefined]]);
  assert.deepEqual(view({ role: 'SUPER_ADMIN', tenantId: null }), [['One', 'R-A'], ['Two', 'R-B']]);
});

const servers = [];
const fakes = [];
after(() => { servers.forEach(p => p.kill()); fakes.forEach(s => s.close()); });

// The fake sandbox runs a "program" by name: SUM adds the numbers on stdin.
const fakePiston = () => new Promise(resolve => {
  const srv = http.createServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    const { files, stdin } = JSON.parse(body);
    const ok = files[0].content.trim() === 'SUM';
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify(ok ? { run: { stdout: `${stdin.trim().split(/\s+/).map(Number).reduce((a, b) => a + b, 0)}\n`, stderr: '', code: 0 } } : { run: { stdout: '', stderr: 'NameError', code: 1 } }));
  });
  fakes.push(srv);
  srv.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${srv.address().port}`));
});

async function call(base, path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(base + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

test('the admin sets a Global Contest; students of two colleges enter, solve and share one leaderboard', async () => {
  const piston = await fakePiston();
  const proc = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, PORT: '3257', HOST: '127.0.0.1', DATABASE_URL: '', NODE_ENV: 'development', JWT_SECRET: 'test-secret-for-global-contests-0123456789', ALLOW_DEMO_LOGIN: 'true', ALLOW_LOCAL_CODE_EXECUTION: 'false', GROQ_API_KEY: '', OCR_API_KEY: '', JUDGE0_URL: '', PISTON_URL: piston },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  servers.push(proc);
  const base = 'http://127.0.0.1:3257';
  for (let i = 0; i < 50; i++) { try { await fetch(`${base}/api/health`); break; } catch { await new Promise(r => setTimeout(r, 200)); } }
  const token = async email => (await call(base, '/api/auth/login', { method: 'POST', body: { email, password: '1122' } })).data.token;
  const admin = await token('smn@gmail.com');
  const fac = await token('faculty@gmail.com');
  const mine = await token('student@gmail.com');
  const apex = await token('ananya.deshmukh@apex.edu');

  const body = { title: 'December Global Contest', startsAt: new Date(Date.now() - 60_000).toISOString(), endsAt: new Date(Date.now() + 3_600_000).toISOString(), freezeMinutes: 0, questionIds: ['q-1'] };
  assert.equal((await call(base, '/api/contests', { method: 'POST', token: fac, body })).status, 403, 'only the platform admin');
  assert.equal((await call(base, '/api/contests', { method: 'POST', token: admin, body: { ...body, questionIds: ['nope'] } })).status, 400);
  const made = await call(base, '/api/contests', { method: 'POST', token: admin, body });
  assert.equal(made.status, 201, JSON.stringify(made.data));
  const id = made.data.contest.id;

  // Both colleges see it; problems only once entered, and never the hidden tests.
  for (const t of [mine, apex]) assert.ok((await call(base, '/api/contests', { token: t })).data.contests.some(c => c.id === id && c.global));
  assert.deepEqual((await call(base, `/api/contests/${id}`, { token: apex })).data.questions, []);
  const qid = made.data.contest.questionIds[0];
  assert.match((await call(base, '/api/compiler/evaluate', { method: 'POST', token: apex, body: { questionId: qid, code: 'SUM', language: 'python', mode: 'CONTEST' } })).data.error, /Enter the contest/);
  for (const t of [mine, apex]) assert.equal((await call(base, `/api/contests/${id}/enter`, { method: 'POST', token: t })).status, 200);
  const seen = (await call(base, `/api/contests/${id}`, { token: apex })).data.questions;
  assert.equal(seen[0].questionId, qid);
  assert.ok(seen[0].examples.length >= 1 && !JSON.stringify(seen).includes('"hidden"'));

  const run = await call(base, '/api/compiler/evaluate', { method: 'POST', token: apex, body: { questionId: qid, code: 'SUM', language: 'python', mode: 'CONTEST' } });
  assert.equal(run.status, 200, JSON.stringify(run.data));
  await call(base, '/api/compiler/evaluate', { method: 'POST', token: mine, body: { questionId: qid, code: 'WRONG', language: 'python', mode: 'CONTEST' } });

  // One board across colleges: names and colleges, no roll numbers for students.
  const board = (await call(base, `/api/contests/${id}/standings`, { token: mine })).data;
  assert.deepEqual(board.rows.map(r => [r.name, r.college, r.solved]), [['Ananya Deshmukh', 'Apex Institute of Technology', 1], ['Arjun Sharma', 'CampusCode University', 0]]);
  assert.ok(board.rows.every(r => !('rollNumber' in r)));
  const facBoard = (await call(base, `/api/contests/${id}/standings`, { token: fac })).data.rows;
  assert.deepEqual(facBoard.map(r => r.rollNumber || null), [null, 'CS2026-001'], 'faculty see roll numbers of their own college only');
  assert.ok((await call(base, `/api/contests/${id}/standings`, { token: admin })).data.rows.every(r => r.rollNumber));
});
