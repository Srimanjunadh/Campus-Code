// The lab record and the JNTUK internal marks sheet.
// Run: node --test scripts/test-lab-record.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { labRecord, marksRow, marksCsv } from '../lib/lab-record.mjs';
import { recordHtml } from '../public/lab-record-screen.mjs';

const experiments = [{ id: 'e1', number: 1, title: 'Largest', aim: 'Find the largest of three numbers.' }, { id: 'e2', number: 2, title: 'Fibonacci' }, { id: 'e3', number: 3, title: 'Primes' }, { id: 'e4', number: 4, title: 'Sort' }];
const student = { id: 's1', fullName: 'Asha <b>', rollNumber: '23A91A0501' };
const viva = (experimentId, value) => ({ experimentId, studentId: 's1', mark: { value, outOf: 5 } });

test('the record shows the student\'s passing lab program, the outcome and the viva mark', () => {
  const submissions = [
    { userId: 's1', experimentId: 'e1', stage: 'LAB', sourceCode: 'first try', scorePct: 50, submittedAt: '2026-12-01T10:00:00Z' },
    { userId: 's1', experimentId: 'e1', stage: 'LAB', sourceCode: 'passing', scorePct: 100, submittedAt: '2026-12-01T10:10:00Z' },
    { userId: 's1', experimentId: 'e1', stage: 'LAB', sourceCode: 'later edit', scorePct: 50, submittedAt: '2026-12-01T10:20:00Z' },
    { userId: 's1', experimentId: 'e2', stage: 'INTERNAL', sourceCode: 'exam', scorePct: 100, submittedAt: '2026-12-01T10:00:00Z' },
    { userId: 's2', experimentId: 'e2', stage: 'LAB', sourceCode: 'someone else', scorePct: 100, submittedAt: '2026-12-01T10:00:00Z' }
  ];
  const r = labRecord({ lab: { id: 'l', code: 'CS101L', name: 'Python Lab' }, student, experiments, submissions, vivas: [viva('e1', 4.5)], statuses: { e1: 'COMPLETED' } });
  assert.deepEqual([r.entries[0].program.code, r.entries[0].status, r.entries[0].vivaMark], ['passing', 'COMPLETED', 4.5]);
  assert.equal(r.entries[1].program, null, 'exam work and other students\' work are not in the record');
  const html = recordHtml(r);
  assert.match(html, /Asha &lt;b&gt;/, 'names are escaped');
  assert.match(html, /window\.print\(\)/);
});

test('marks follow the R23 split, rounded halves up, with absent and not-yet-held exams told apart', () => {
  const statuses = { e1: 'COMPLETED', e2: 'COMPLETED', e3: 'COMPLETED', e4: 'REPRACTICE' };
  const row = marksRow({ student, experiments, statuses, vivas: [viva('e1', 5), viva('e2', 4), viva('e3', 3)], internal: { mark: 17, outOf: 20 }, external: { mark: 40, outOf: 50 } });
  // day-to-day: 10 * 3/4 = 7.5, plus 5 * (1 + 0.8 + 0.6)/4 = 3 -> 10.5 -> 11
  assert.deepEqual([row.dayToDay, row.internalTest, row.internalTotal, row.external, row.total], [11, 13, 24, 56, 80]);
  const absent = marksRow({ student, experiments, statuses, vivas: [], internal: 'ABSENT', external: null });
  assert.deepEqual([absent.internalTest, absent.external, absent.total], ['Absent', '', absent.dayToDay]);
  const csv = marksCsv([row, { ...absent, name: '=HYPERLINK("x")' }], { lab: { code: 'CS101L', name: 'Python Lab' } });
  const lines = csv.trim().split('\r\n');
  assert.equal(lines.length, 4);
  assert.match(lines[1], /Day-to-day \(15\).*Internal total \(30\).*External lab exam \(70\)/);
  assert.match(lines[2], /^23A91A0501,/);
  assert.match(lines[3], /"'=HYPERLINK\(""x""\)"/, 'no spreadsheet formulas');
});

import { spawn } from 'node:child_process';
import { after } from 'node:test';
const servers = [];
after(() => servers.forEach(p => p.kill()));
async function call(base, path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(base + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

test('students get their own record; faculty get any student\'s record and the marks sheet', async () => {
  const proc = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, PORT: '3253', HOST: '127.0.0.1', DATABASE_URL: '', NODE_ENV: 'development', JWT_SECRET: 'test-secret-for-lab-record-0123456789', ALLOW_DEMO_LOGIN: 'true', ALLOW_LOCAL_CODE_EXECUTION: 'false', GROQ_API_KEY: '', OCR_API_KEY: '', JUDGE0_URL: '' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  servers.push(proc);
  const base = 'http://127.0.0.1:3253';
  for (let i = 0; i < 50; i++) { try { await fetch(`${base}/api/health`); break; } catch { await new Promise(r => setTimeout(r, 200)); } }
  const token = async email => (await call(base, '/api/auth/login', { method: 'POST', body: { email, password: '1122' } })).data.token;
  const student = await token('student@gmail.com');
  const fac = await token('faculty@gmail.com');
  const other = await token('faculty.raj@gmail.com');

  const mine = await call(base, '/api/labs/lab-1/record', { token: student });
  assert.equal(mine.status, 200, JSON.stringify(mine.data));
  assert.equal(mine.data.record.student.id, 'usr-student');
  assert.equal((await call(base, '/api/labs/lab-1/record?studentId=usr-student', { token: fac })).data.record.student.id, 'usr-student');
  assert.equal((await call(base, '/api/labs/lab-1/record?studentId=usr-student', { token: other })).status, 404, 'not another faculty member\'s lab');
  assert.equal((await call(base, '/api/faculty/labs/lab-1/marks-sheet', { token: student })).status, 403);
  const sheet = await call(base, '/api/faculty/labs/lab-1/marks-sheet', { token: fac });
  assert.equal(sheet.status, 200);
  assert.ok(sheet.data.rows.some(r => r.rollNumber && r.dayToDay === 0));
  assert.match(sheet.data.csv, /JNTUK R23/);
  assert.match(sheet.data.fileName, /internal-marks\.csv$/);
});
