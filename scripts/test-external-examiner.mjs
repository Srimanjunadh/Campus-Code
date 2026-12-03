import { test } from 'node:test';
import assert from 'node:assert/strict';
import { examinerOf, assignExaminers, finalMark, moderate, finalize } from '../lib/external-examiner.mjs';

const NOW = Date.parse('2026-12-10T10:00:00Z');
const closedExam = () => ({ id: 'x1', kind: 'EXTERNAL', marks: 20, endsAt: new Date(NOW - 60_000).toISOString(), examinerIds: ['ex1'] });
const users = [
  { id: 'ex1', role: 'EXTERNAL_EXAMINER', tenantId: 't1' },
  { id: 'ex2', role: 'EXTERNAL_EXAMINER', tenantId: 't2' },
  { id: 'f1', role: 'FACULTY', tenantId: 't1' }
];

test('only an assigned examiner of an external exam is its examiner', () => {
  const exam = closedExam();
  assert.equal(examinerOf(exam, { id: 'ex1', role: 'EXTERNAL_EXAMINER' }), true);
  assert.equal(examinerOf(exam, { id: 'ex2', role: 'EXTERNAL_EXAMINER' }), false);
  assert.equal(examinerOf({ ...exam, kind: 'INTERNAL' }, { id: 'ex1', role: 'EXTERNAL_EXAMINER' }), false);
  assert.equal(examinerOf(exam, { id: 'ex1', role: 'FACULTY' }), false);
});

test('examiners must be examiner accounts of the same college, on an external exam', () => {
  const exam = closedExam();
  assert.deepEqual(assignExaminers(exam, ['ex1', 'ex1'], users, 't1'), { examinerIds: ['ex1'] });
  assert.match(assignExaminers(exam, ['f1'], users, 't1').error, /examiner accounts/);
  assert.match(assignExaminers(exam, ['ex2'], users, 't1').error, /examiner accounts/);
  assert.match(assignExaminers({ ...exam, kind: 'INTERNAL' }, ['ex1'], users, 't1').error, /only for the external/);
  assert.match(assignExaminers({ ...exam, finalizedAt: 'x' }, ['ex1'], users, 't1').error, /finalised/);
});

test('a changed mark needs a reason, counts instead of the automatic one, and can be undone', () => {
  const exam = closedExam();
  const attempt = {};
  const auto = { bestPct: 100, mark: 20, outOf: 20 };
  assert.match(moderate({ exam, attempt, auto, mark: 15, reason: '', examinerId: 'ex1', now: NOW }).error, /reason/);
  assert.match(moderate({ exam, attempt, auto, mark: 21, reason: 'too high', examinerId: 'ex1', now: NOW }).error, /between 0 and 20/);
  assert.match(moderate({ exam, attempt, auto, mark: 14.3, reason: 'odd step', examinerId: 'ex1', now: NOW }).error, /0.5/);
  assert.ok(moderate({ exam, attempt, auto, mark: 15, reason: 'Hard-coded the outputs', examinerId: 'ex1', now: NOW }).moderation);
  assert.deepEqual(finalMark(auto, attempt), { bestPct: 100, mark: 15, outOf: 20, autoMark: 20, moderated: true });
  assert.deepEqual(moderate({ exam, attempt, auto, mark: 20, reason: '', examinerId: 'ex1', now: NOW }), { cleared: true });
  assert.deepEqual(finalMark(auto, attempt), { ...auto, moderated: false });
});

test('nothing changes before the exam closes or after it is finalised', () => {
  const open = { ...closedExam(), endsAt: new Date(NOW + 60_000).toISOString() };
  const auto = { bestPct: 0, mark: 0, outOf: 20 };
  assert.match(moderate({ exam: open, attempt: {}, auto, mark: 5, reason: 'partly right', examinerId: 'ex1', now: NOW }).error, /after the exam closes/);
  assert.match(finalize({ exam: open, examinerId: 'ex1', now: NOW }).error, /after it closes/);
  const exam = closedExam();
  assert.ok(finalize({ exam, examinerId: 'ex1', now: NOW }).finalizedAt);
  assert.match(finalize({ exam, examinerId: 'ex1', now: NOW }).error, /already/);
  assert.match(moderate({ exam, attempt: {}, auto, mark: 5, reason: 'partly right', examinerId: 'ex1', now: NOW }).error, /locked/);
});
