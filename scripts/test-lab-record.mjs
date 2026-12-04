// The lab record and the JNTUK internal marks sheet.
// Run: node --test scripts/test-lab-record.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { labRecord, marksRow, marksCsv, setCodingMark, cleanRecordMarks } from '../lib/lab-record.mjs';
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

test('the printed record has a cover page, an index and numbered experiment pages', () => {
  const exps = [
    { id: 'e1', number: 1, title: 'Largest', statement: 'Write a program to print the largest of three numbers.' },
    { id: 'e2', number: 2, title: 'Fibonacci', statement: 'Write a program to print the Fibonacci series.' }
  ];
  const submissions = [{ userId: 's1', experimentId: 'e1', stage: 'LAB', sourceCode: 'print(max(a, b, c))', language: 'python', scorePct: 100, submittedAt: '2027-01-05T10:00:00Z' }];
  const cover = { college: 'Test College', department: 'CSE', className: 'CS Section A', semester: 'Semester 2', academicYear: '2026-2027' };
  const r = labRecord({ lab: { id: 'l', code: 'CS101L', name: 'Python Lab' }, student, experiments: exps, submissions, vivas: [viva('e1', 5)], statuses: { e1: 'COMPLETED' }, cover });
  assert.equal(r.entries[0].question, 'Write a program to print the largest of three numbers.');
  const html = recordHtml(r);
  assert.match(html, />CERTIFICATE</);
  assert.match(html, /Test College/);
  assert.match(html, /This is to certify that Mr\.\/Ms\./);
  assert.match(html, /student of <span class="fill"[^>]*>I<\/span> B\.Tech\.\/M\.Tech\. <span class="fill"[^>]*>II<\/span> Semester/, 'semester 2 is I B.Tech. II Semester');
  assert.match(html, /completed <span class="fill"[^>]*>1<\/span> experiments in <span class="fill"[^>]*>Python<\/span> Lab/);
  assert.match(html, /academic Year <span class="fill"[^>]*>2026<\/span> - <span class="fill"[^>]*>2027<\/span>/);
  assert.match(html, />INDEX</);
  assert.match(html, /Fibonacci/, 'the index lists every experiment, done or not');
  assert.match(html, /Experiment No\. : <span class="box">1</);
  assert.match(html, /1\. Write a program to print the largest of three numbers\./, 'the question is numbered');
  assert.doesNotMatch(html, /Experiment No\. : <span class="box">2</, 'only experiments done get a page');
  assert.match(html, /05-01-2027/);
  assert.match(html, /size:A4 portrait/);
});

test('an experiment enters the record after its viva, with execution status, evaluation and viva marks and the signature', () => {
  const exps = [{ id: 'e1', number: 1, title: 'A' }, { id: 'e2', number: 2, title: 'B' }, { id: 'e3', number: 3, title: 'C' }];
  const run = (experimentId, scorePct) => ({ userId: 's1', experimentId, stage: 'LAB', sourceCode: `code ${experimentId}`, language: 'c', scorePct, submittedAt: '2027-01-05T10:00:00Z', outputs: [{ input: '4 12 9', output: 'OUT_<12>' }] });
  const SIG = 'data:image/png;base64,iVBORw0KGgo=';
  const base = { lab: { id: 'l', name: 'C Lab' }, student, experiments: exps, submissions: [run('e1', 100), run('e2', 100)], experimentMarks: 10, cover: { faculty: { name: 'Prof. X', employeeId: 'EMP-1', signature: SIG } } };
  const before = labRecord({ ...base, vivas: [], statuses: { e1: 'AWAITING_REVIEW', e2: 'AWAITING_REVIEW' } });
  assert.equal(before.ready, false, 'passing alone does not open the record: the viva comes first');
  const after = labRecord({ ...base, vivas: [viva('e1', 4)], statuses: { e1: 'COMPLETED', e2: 'AWAITING_REVIEW' } });
  assert.equal(after.ready, true);
  assert.deepEqual(after.entries.map(e => e.inRecord), [true, false, false]);
  assert.deepEqual(after.entries[0].evaluation.map(x => [x.label, x.max, x.scored]), [['Preparedness', 5, 5], ['Coding', 5, null], ['Testing', 5, 5], ['Viva', 5, 4]]);
  setCodingMark(after.entries[0], 3.7);
  assert.equal(after.entries[0].evaluation[1].scored, 3.5, 'the AI coding mark, in halves');

  // A make-up session lowers preparedness; a faculty mark wins over both automatic marks.
  const makeup = { experimentId: 'e1', kind: 'MAKEUP', studentIds: ['s1'], startsAt: '2027-01-05T09:00:00Z', endsAt: '2027-01-05T12:00:00Z' };
  const late = labRecord({ ...base, vivas: [viva('e1', 4)], statuses: { e1: 'COMPLETED' }, sessions: [makeup] });
  assert.equal(late.entries[0].evaluation[0].scored, 3);
  const changed = labRecord({ ...base, vivas: [viva('e1', 4)], statuses: { e1: 'COMPLETED' }, overrides: [{ experimentId: 'e1', studentId: 's1', preparedness: 4, coding: 2 }] });
  setCodingMark(changed.entries[0], 5);
  assert.deepEqual(changed.entries[0].evaluation.map(x => x.scored), [4, 2, 5, 4]);
  assert.equal(changed.entries[0].evaluation[1].auto, 5, 'the automatic mark is still shown to faculty');
  assert.deepEqual(cleanRecordMarks({ preparedness: '4.5', coding: '' }).marks, { preparedness: 4.5, coding: null });
  assert.match(cleanRecordMarks({ coding: 6 }).error, /0 to 5/);
  assert.match(cleanRecordMarks({ coding: 2.3 }).error, /halves/);
  const html = recordHtml(after);
  assert.match(html, /LABORATORY CONTINUOUS EVALUATION/);
  assert.match(html, /Testing<\/td><td class="n">5<\/td><td class="n">5<\/td>/);
  assert.match(html, /Viva<\/td><td class="n">5<\/td><td class="n">4<\/td>/);
  assert.match(html, /executed successfully/);
  assert.ok(html.indexOf('Result:') < html.indexOf('OUT_&lt;12&gt;'), 'the program\'s output is printed under the result, escaped');
  assert.match(html, /4 12 9/);
  assert.match(html, /code e1/);
  assert.doesNotMatch(html, /code e2/, 'no page until that experiment\'s viva');
  assert.match(html, /EMP-1/);
  assert.ok(html.includes(`src="${SIG}"`), 'the faculty signature is printed');
  const forged = recordHtml(labRecord({ ...base, cover: { faculty: { signature: 'javascript:alert(1)' } }, vivas: [viva('e1', 4)], statuses: { e1: 'COMPLETED' } }));
  assert.doesNotMatch(forged, /javascript:/);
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
  assert.equal(mine.status, 403, 'the record opens only after the first experiment\'s viva');
  assert.match(mine.data.error, /first experiment/);
  const theirs = await call(base, '/api/labs/lab-1/record?studentId=usr-student', { token: fac });
  assert.equal(theirs.data.record.student.id, 'usr-student');
  assert.equal(theirs.data.record.ready, false);
  assert.equal(theirs.data.record.cover.faculty.employeeId, 'EMP-FAC-01', 'the cover names the lab\'s faculty member');
  const exp1 = (await call(base, '/api/faculty/labs/lab-1/record-marks', { method: 'PUT', token: fac, body: { studentId: 'usr-student', experimentId: 'nope', coding: 3 } }));
  assert.equal(exp1.status, 404);
  assert.equal((await call(base, '/api/faculty/labs/lab-1/record-marks', { method: 'PUT', token: student, body: { studentId: 'usr-student' } })).status, 403);
  assert.equal((await call(base, '/api/faculty/labs/lab-1/record-marks', { method: 'PUT', token: other, body: { studentId: 'usr-student' } })).status, 404, 'not another faculty member\'s lab');
  assert.equal((await call(base, '/api/labs/lab-1/record?studentId=usr-student', { token: other })).status, 404, 'not another faculty member\'s lab');
  assert.equal((await call(base, '/api/faculty/labs/lab-1/marks-sheet', { token: student })).status, 403);
  const sheet = await call(base, '/api/faculty/labs/lab-1/marks-sheet', { token: fac });
  assert.equal(sheet.status, 200);
  assert.ok(sheet.data.rows.some(r => r.rollNumber && r.dayToDay === 0));
  assert.match(sheet.data.csv, /JNTUK R23/);
  assert.match(sheet.data.fileName, /-marks\.csv$/);
});
