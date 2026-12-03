import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeExam, examState, drawExperiment, startAttempt, recordEvent, examMark } from '../lib/lab-exams.mjs';

const H = 3_600_000;
const NOW = Date.parse('2026-12-10T10:00:00Z');
const exps = [{ id: 'e1' }, { id: 'e2' }, { id: 'e3' }];
test('exams validate and follow their window; both open for every student', () => {
  assert.match(makeExam({ lab: { id: 'l' }, kind: 'MID', startsAt: NOW, durationMinutes: 60, marks: 20 }).error, /internal or external/);
  assert.match(makeExam({ lab: { id: 'l' }, kind: 'INTERNAL', startsAt: NOW, durationMinutes: 10, marks: 20 }).error, /30 and 240/);
  const { exam } = makeExam({ lab: { id: 'l' }, kind: 'INTERNAL', startsAt: new Date(NOW), durationMinutes: 120, marks: 20 });
  assert.equal(examState(exam, { now: NOW - H }), 'UPCOMING');
  assert.equal(examState(exam, { now: NOW + H }), 'OPEN');
  assert.equal(examState(exam, { now: NOW + 3 * H }), 'MISSED');
  const ext = makeExam({ lab: { id: 'l' }, kind: 'EXTERNAL', startsAt: new Date(NOW), durationMinutes: 120, marks: 50 }).exam;
  assert.equal(examState(ext, { now: NOW + H }), 'OPEN', 'external is for everyone');
});

test('students draw different experiments and keep their attempt', () => {
  const { exam } = makeExam({ lab: { id: 'l' }, kind: 'EXTERNAL', startsAt: new Date(NOW), durationMinutes: 120, marks: 50 });
  const attempts = [];
  for (const id of ['a', 'b', 'c']) attempts.push(startAttempt({ exam, student: { id }, experiments: exps, attempts, now: NOW }).attempt);
  assert.equal(new Set(attempts.map(a => a.experimentId)).size, 3, 'three students, three experiments');
  assert.equal(startAttempt({ exam, student: { id: 'a' }, experiments: exps, attempts }).attempt, attempts[0]);
  assert.equal(attempts[0].expiresAt, exam.endsAt);
  assert.equal(examState(exam, { attempt: attempts[0], now: NOW + H }), 'IN_PROGRESS');
  assert.equal(examState(exam, { attempt: attempts[0], now: NOW + 3 * H }), 'SUBMITTED', 'time up counts as handed in');
  assert.ok(drawExperiment(exam, exps, []));
});

test('proctoring events and marks', () => {
  const a = { events: [] };
  assert.equal(recordEvent(a, 'TAB_SWITCH'), true);
  assert.equal(recordEvent(a, 'HACKED'), false);
  assert.equal(a.events.length, 1);
  const subs = [{ scorePct: 50 }, { scorePct: 75 }];
  assert.deepEqual(examMark({ marks: 20, partialMarks: true }, subs), { bestPct: 75, mark: 15, outOf: 20 });
  assert.equal(examMark({ marks: 20, partialMarks: false }, subs).mark, 0);
  assert.equal(examMark({ marks: 20, partialMarks: false }, [{ scorePct: 100 }]).mark, 20);
  assert.equal(examMark({ marks: 20, partialMarks: true }, []).mark, 0);
});

test('the internal exam follows the syllabus, and the external exam follows the internal one', async () => {
  const { examOrderError } = await import('../lib/lab-exams.mjs');
  const sessions = [{ experimentId: 'e1', kind: 'REGULAR', endsAt: new Date(NOW).toISOString() }, { experimentId: 'e2', kind: 'REGULAR', endsAt: new Date(NOW + H).toISOString() }];
  const two = [{ id: 'e1' }, { id: 'e2' }];
  const at = t => new Date(t).toISOString();
  assert.match(examOrderError({ kind: 'INTERNAL', startsAt: at(NOW + 2 * H) }, { experiments: exps, sessions }), /every experiment/);
  assert.match(examOrderError({ kind: 'INTERNAL', startsAt: at(NOW) }, { experiments: two, sessions }), /after the last lab session/);
  assert.equal(examOrderError({ kind: 'INTERNAL', startsAt: at(NOW + 2 * H) }, { experiments: two, sessions }), null);
  assert.match(examOrderError({ kind: 'EXTERNAL', startsAt: at(NOW + 9 * H) }, { experiments: two, sessions, exams: [] }), /internal exam first/);
  const internal = { kind: 'INTERNAL', endsAt: at(NOW + 4 * H) };
  assert.match(examOrderError({ kind: 'EXTERNAL', startsAt: at(NOW + 3 * H) }, { experiments: two, sessions, exams: [internal] }), /after the internal exam ends/);
  assert.equal(examOrderError({ kind: 'EXTERNAL', startsAt: at(NOW + 5 * H) }, { experiments: two, sessions, exams: [internal] }), null);
});

test('the external exam finishes before the end semester exams, when their date is known', async () => {
  const { examOrderError } = await import('../lib/lab-exams.mjs');
  const at = t => new Date(t).toISOString();
  const exams = [{ kind: 'INTERNAL', endsAt: at(NOW) }];
  const ext = { kind: 'EXTERNAL', startsAt: at(NOW + 2 * H), endsAt: at(NOW + 5 * H) };
  assert.match(examOrderError(ext, { experiments: [], sessions: [], exams, endSemesterStartsAt: at(NOW + 4 * H) }), /before the end semester exams/);
  assert.equal(examOrderError(ext, { experiments: [], sessions: [], exams, endSemesterStartsAt: at(NOW + 6 * H) }), null);
});
