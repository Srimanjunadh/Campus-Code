import { test } from 'node:test';
import assert from 'node:assert/strict';
import { practiceState, makeExam, examState, drawExperiment, startAttempt, recordEvent, examMark } from '../lib/lab-exams.mjs';

const H = 3_600_000;
const NOW = Date.parse('2026-12-10T10:00:00Z');
const exps = [{ id: 'e1' }, { id: 'e2' }, { id: 'e3' }];
const student = { id: 's1', classId: 'c1' };
const ended = id => ({ experimentId: id, kind: 'REGULAR', classId: 'c1', endsAt: new Date(NOW - H).toISOString() });

test('practice unlocks when every experiment has had its session, or by hand', () => {
  const lab = {};
  assert.equal(practiceState({ lab, experiments: exps, sessions: [ended('e1'), ended('e2')], student, submissions: [], now: NOW }).unlocked, false);
  const all = [ended('e1'), ended('e2'), ended('e3')];
  assert.equal(practiceState({ lab, experiments: exps, sessions: all, student, submissions: [], now: NOW }).unlocked, true);
  assert.equal(practiceState({ lab, experiments: exps, sessions: all, student: { id: 's2', classId: 'c2' }, submissions: [], now: NOW }).unlocked, false, 'per class');
  assert.equal(practiceState({ lab: { practiceMode: 'OPEN' }, experiments: exps, sessions: [], student, submissions: [], now: NOW }).unlocked, true);
  assert.equal(practiceState({ lab: { practiceMode: 'CLOSED' }, experiments: exps, sessions: all, student, submissions: [], now: NOW }).unlocked, false);
});

test('practice is done when every experiment is passed in practice', () => {
  const subs = ['e1', 'e2', 'e3'].map(e => ({ userId: 's1', experimentId: e, stage: 'PRACTICE', scorePct: 100 }));
  subs[2].scorePct = 50;
  const lab = { practiceMode: 'OPEN' };
  assert.deepEqual(practiceState({ lab, experiments: exps, sessions: [], student, submissions: subs }).passed, 2);
  subs.push({ userId: 's1', experimentId: 'e3', stage: 'LAB', scorePct: 100 });
  assert.equal(practiceState({ lab, experiments: exps, sessions: [], student, submissions: subs }).done, false, 'lab-session runs are not practice');
  subs.push({ userId: 's1', experimentId: 'e3', stage: 'PRACTICE', scorePct: 100 });
  assert.equal(practiceState({ lab, experiments: exps, sessions: [], student, submissions: subs }).done, true);
});

test('exams validate and follow their window; the internal one needs practice', () => {
  assert.match(makeExam({ lab: { id: 'l' }, kind: 'MID', startsAt: NOW, durationMinutes: 60, marks: 20 }).error, /internal or external/);
  assert.match(makeExam({ lab: { id: 'l' }, kind: 'INTERNAL', startsAt: NOW, durationMinutes: 10, marks: 20 }).error, /30 and 240/);
  const { exam } = makeExam({ lab: { id: 'l' }, kind: 'INTERNAL', startsAt: new Date(NOW), durationMinutes: 120, marks: 20 });
  assert.equal(examState(exam, { practiceDone: false, now: NOW + H }), 'NOT_ELIGIBLE');
  assert.equal(examState(exam, { practiceDone: true, now: NOW - H }), 'UPCOMING');
  assert.equal(examState(exam, { practiceDone: true, now: NOW + H }), 'OPEN');
  assert.equal(examState(exam, { practiceDone: true, now: NOW + 3 * H }), 'MISSED');
  const ext = makeExam({ lab: { id: 'l' }, kind: 'EXTERNAL', startsAt: new Date(NOW), durationMinutes: 120, marks: 50 }).exam;
  assert.equal(examState(ext, { practiceDone: false, now: NOW + H }), 'OPEN', 'external is for everyone');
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
