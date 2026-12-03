// Regulations per university: the JNTUK presets, a university's own, and the marks they give.
// Run: node --test scripts/test-regulations.mjs
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { PRESETS, cleanRegulation, gradeFor, combineInternal } from '../lib/regulations.mjs';
import { marksRow, marksCsv } from '../lib/lab-record.mjs';

const r23 = PRESETS.find(r => r.id === 'jntuk-r23');
const r20 = PRESETS.find(r => r.id === 'jntuk-r20');

test('every preset is a valid regulation whose parts add up', () => {
  for (const p of PRESETS) assert.equal(cleanRegulation(p).error, undefined, p.name);
  assert.deepEqual([r23.lab.internal, r23.lab.external, r20.lab.internal, r20.lab.external], [30, 70, 15, 35]);
});

test('a regulation is refused in plain words when its parts do not add up', () => {
  const bad = { ...r23, lab: { ...r23.lab, internalExam: 10 } };
  assert.match(cleanRegulation(bad).error, /add up to 25, but internal marks are 30/);
  assert.match(cleanRegulation({ ...r23, name: '' }).error, /name/);
  assert.match(cleanRegulation({ ...r23, grades: [{ grade: 'P', min: 40, points: 5 }] }).error, /lowest grade must start at 0%/);
  const own = cleanRegulation({ ...r23, name: 'Deemed 2025', lab: { ...r23.lab, internal: 40, external: 60, dayToDay: { experiments: 10, viva: 5, record: 5 }, internalExam: 20, internalExams: 2, internalCombine: 'AVERAGE' } });
  assert.equal(own.regulation.lab.internalExams, 2);
});

test('grades, and internal exams combined by latest, best or average', () => {
  assert.deepEqual([gradeFor(r23, 95).grade, gradeFor(r23, 80).grade, gradeFor(r23, 39.9).grade], ['S', 'A', 'F']);
  const results = [{ mark: 10, outOf: 20 }, 'ABSENT', { mark: 18, outOf: 20 }];
  const with_ = rule => ({ ...r23, lab: { ...r23.lab, internalCombine: rule } });
  assert.deepEqual(combineInternal(with_('LATEST'), results), { mark: 18, outOf: 20 });
  assert.deepEqual(combineInternal(with_('BEST'), [results[2], results[0]]), { mark: 18, outOf: 20 });
  assert.equal(combineInternal(with_('AVERAGE'), results).mark, (0.5 + 0 + 0.9) / 3);
  assert.equal(combineInternal(r23, ['ABSENT']), 'ABSENT');
  assert.equal(combineInternal(r23, []), null);
});

test('the marks sheet follows the regulation: its split, record marks, result and grade', () => {
  const experiments = [{ id: 'e1' }, { id: 'e2' }];
  const student = { id: 's1', rollNumber: 'R1' };
  const statuses = { e1: 'COMPLETED', e2: 'COMPLETED' };
  const own = { ...r23, name: 'Deemed 2025', lab: { ...r23.lab, internal: 40, external: 60, dayToDay: { experiments: 10, viva: 5, record: 5 }, internalExam: 20 } };
  const submissions = [{ userId: 's1', experimentId: 'e1', stage: 'LAB', scorePct: 100 }];
  const row = marksRow({ student, experiments, statuses, vivas: [], submissions, internal: { mark: 10, outOf: 10 }, external: { mark: 30, outOf: 50 }, reg: own });
  // day-to-day 10 + 0 viva + 5 * 1/2 record = 12.5 -> 13; internal exam 20; external 36; total 69 of 100
  assert.deepEqual([row.dayToDay, row.internalTest, row.external, row.total, row.result, row.grade], [13, 20, 36, 69, 'Pass', 'C']);
  const failed = marksRow({ student, experiments, statuses, vivas: [], submissions, internal: { mark: 10, outOf: 10 }, external: { mark: 10, outOf: 50 }, reg: own });
  assert.deepEqual([failed.external, failed.result, failed.grade], [12, 'Fail', 'F'], '12 of 60 is under 35% of the external marks');
  assert.equal(marksRow({ student, experiments, statuses, vivas: [], internal: null, external: null, reg: own }).result, '', 'no result before the external exam');
  const csv = marksCsv([row], { lab: { code: 'X' }, reg: own });
  assert.match(csv, /Deemed 2025 laboratory marks/);
  assert.match(csv, /Day-to-day \(20\).*Internal lab exam \(20\).*Internal total \(40\).*External lab exam \(60\).*Total \(100\),Result,Grade/);
});

const servers = [];
after(() => servers.forEach(p => p.kill()));
async function call(base, path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(base + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

test('a head of department adds a regulation, makes it the default, and a lab follows it', async () => {
  const proc = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, PORT: '3255', HOST: '127.0.0.1', DATABASE_URL: '', NODE_ENV: 'development', JWT_SECRET: 'test-secret-for-regulations-0123456789', ALLOW_DEMO_LOGIN: 'true', ALLOW_LOCAL_CODE_EXECUTION: 'false', GROQ_API_KEY: '', OCR_API_KEY: '', JUDGE0_URL: '' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  servers.push(proc);
  const base = 'http://127.0.0.1:3255';
  for (let i = 0; i < 50; i++) { try { await fetch(`${base}/api/health`); break; } catch { await new Promise(r => setTimeout(r, 200)); } }
  const token = async email => (await call(base, '/api/auth/login', { method: 'POST', body: { email, password: '1122' } })).data.token;
  const hod = await token('hod@gmail.com');
  const fac = await token('faculty@gmail.com');
  const student = await token('student@gmail.com');

  const list = await call(base, '/api/regulations', { token: hod });
  assert.equal(list.status, 200);
  assert.deepEqual(list.data.regulations.map(r => r.id), ['jntuk-r23', 'jntuk-r20']);
  assert.equal(list.data.defaultId, 'jntuk-r23');
  assert.equal((await call(base, '/api/regulations', { token: student })).status, 403);

  assert.equal((await call(base, '/api/regulations/jntuk-r23', { method: 'PUT', token: hod, body: r23 })).status, 400, 'presets cannot change');
  assert.equal((await call(base, '/api/regulations', { method: 'POST', token: fac, body: r23 })).status, 403, 'faculty only choose');
  const own = { ...r23, name: 'Deemed 2025', lab: { ...r23.lab, internal: 40, external: 60, internalExam: 25 } };
  const made = await call(base, '/api/regulations', { method: 'POST', token: hod, body: own });
  assert.equal(made.status, 201, JSON.stringify(made.data));
  const id = made.data.regulation.id;

  assert.equal((await call(base, `/api/regulations/${id}/default`, { method: 'PUT', token: hod, body: {} })).status, 200);
  const exams = await call(base, '/api/faculty/labs/lab-1/exams', { token: fac });
  assert.equal(exams.data.regulation.id, id, 'the lab follows the university default');
  assert.match((await call(base, '/api/faculty/labs/lab-1/marks-sheet', { token: fac })).data.csv, /Deemed 2025.*\r\n.*Internal total \(40\)/);
  assert.equal((await call(base, `/api/regulations/${id}`, { method: 'DELETE', token: hod })).status, 409, 'a lab still follows it');

  assert.equal((await call(base, '/api/faculty/labs/lab-1/regulation', { method: 'PUT', token: fac, body: { regulationId: 'nope' } })).status, 400);
  assert.equal((await call(base, '/api/faculty/labs/lab-1/regulation', { method: 'PUT', token: fac, body: { regulationId: 'jntuk-r20' } })).status, 200);
  assert.match((await call(base, '/api/faculty/labs/lab-1/marks-sheet', { token: fac })).data.csv, /JNTUK R20.*\r\n.*External lab exam \(35\)/);
  const edited = await call(base, `/api/regulations/${id}`, { method: 'PUT', token: hod, body: { ...own, name: 'Deemed 2026' } });
  assert.equal(edited.data.regulation.name, 'Deemed 2026');
});
