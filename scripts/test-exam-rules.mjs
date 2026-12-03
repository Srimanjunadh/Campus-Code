// Unit tests for lib/exam-rules.mjs.
// Run: node --test scripts/test-exam-rules.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normaliseOutput, outputMatches, checkAttempt, clampScore, certificateStanding, attemptDeadline, remainingSeconds, checkClock } from '../lib/exam-rules.mjs';

test('output is compared the way a person marking it would', () => {
  assert.ok(outputMatches('42\n', '42'), 'a trailing newline is not a mistake');
  assert.ok(outputMatches('42', '42\n'));
  assert.ok(outputMatches('1 2 3   ', '1 2 3'), 'trailing spaces are not a mistake');
  assert.ok(outputMatches('a\r\nb', 'a\nb'), 'Windows line endings are not a mistake');
  assert.ok(outputMatches('done\n\n\n', 'done'), 'blank lines at the end are not a mistake');
  assert.ok(outputMatches('', ''));
  assert.ok(outputMatches(undefined, ''), 'a program that printed nothing matches nothing');

  assert.equal(outputMatches('42', '43'), false);
  assert.equal(outputMatches('1 2', '1  2'), false, 'spacing inside a line still matters');
  assert.equal(outputMatches('a\nb', 'b\na'), false, 'the order of lines still matters');
  assert.equal(outputMatches(' 42', '42'), false, 'a leading space still matters');
});

test('normalising leaves the inside of a line alone', () => {
  assert.equal(normaliseOutput('  keep   this  \n'), '  keep   this');
});

const student = { id: 'u1', role: 'STUDENT', tenant_id: 't1' };
const question = { id: 'q1', marks: 10 };
const open = {
  id: 'a1', tenantId: 't1', published: true, questionIds: ['q1'],
  startsAt: '2026-01-01T00:00:00Z', endsAt: '2026-12-31T23:59:59Z', attemptsAllowed: 2
};
const store = () => ({ submissions: [] });
const now = new Date('2026-06-01T10:00:00Z');

test('an open assessment in the right campus accepts a submission', () => {
  assert.deepEqual(checkAttempt(store(), { user: student, assessment: open, question, now }), { ok: true });
});

test('an unknown assessment or question is refused rather than swapped for another', () => {
  assert.equal(checkAttempt(store(), { user: student, assessment: undefined, question, now }).status, 404);
  assert.equal(checkAttempt(store(), { user: student, assessment: open, question: undefined, now }).status, 404);
});

test('another campus cannot submit, and the question must belong to the assessment', () => {
  const outsider = { ...student, tenant_id: 't2' };
  assert.equal(checkAttempt(store(), { user: outsider, assessment: open, question, now }).status, 403);

  const other = checkAttempt(store(), { user: student, assessment: open, question: { id: 'q9' }, now });
  assert.equal(other.status, 400);
  assert.match(other.error, /not part of this assessment/);
});

test('an unpublished, unopened or closed assessment is refused', () => {
  assert.match(checkAttempt(store(), { user: student, assessment: { ...open, published: false }, question, now }).error, /not been published/);
  assert.match(checkAttempt(store(), { user: student, assessment: { ...open, startsAt: '2026-09-01T00:00:00Z' }, question, now }).error, /opens at/);
  assert.match(checkAttempt(store(), { user: student, assessment: { ...open, endsAt: '2026-02-01T00:00:00Z' }, question, now }).error, /has closed/);
});

test('attempts run out, counting only this student on this question', () => {
  const s = { submissions: [
    { userId: 'u1', assessmentId: 'a1', questionId: 'q1' },
    { userId: 'u2', assessmentId: 'a1', questionId: 'q1' },
    { userId: 'u1', assessmentId: 'a1', questionId: 'q2' }
  ] };
  assert.equal(checkAttempt(s, { user: student, assessment: open, question, now }).ok, true, 'one attempt used of two');

  s.submissions.push({ userId: 'u1', assessmentId: 'a1', questionId: 'q1' });
  const spent = checkAttempt(s, { user: student, assessment: open, question, now });
  assert.equal(spent.status, 403);
  assert.match(spent.error, /all 2 attempts/);
});

test('faculty and a super administrator are not held to the student rules', () => {
  const shut = { ...open, published: false, endsAt: '2026-02-01T00:00:00Z' };
  assert.equal(checkAttempt(store(), { user: { id: 'f1', role: 'FACULTY', tenant_id: 't1' }, assessment: shut, question, now }).ok, true);
  assert.equal(checkAttempt(store(), { user: { id: 's1', role: 'SUPER_ADMIN', tenant_id: null }, assessment: shut, question, now }).ok, true);
});

test('a mark cannot pass what the question is worth, or go below zero', () => {
  assert.equal(clampScore(7, 10), 7);
  assert.equal(clampScore(9999, 10), 10);
  assert.equal(clampScore(-5, 10), 0);
  assert.equal(clampScore('8', 10), 8);
  assert.equal(clampScore('not a number', 10), null);
  assert.equal(clampScore(7.5, 10), 7.5, 'half marks are allowed');
});

const courseStore = () => ({
  questions: [{ id: 'q1', courseId: 'crs1' }, { id: 'q2', courseId: 'crs1' }, { id: 'q3', courseId: 'crs2' }],
  assessments: [{ id: 'a1', courseId: 'crs1' }],
  submissions: []
});

test('a certificate needs graded work on that course', () => {
  const standing = certificateStanding(courseStore(), { userId: 'u1', courseId: 'crs1' });
  assert.equal(standing.eligible, false);
  assert.match(standing.reason, /No graded work/);
});

test('the grade comes from the average of the work actually done', () => {
  const s = courseStore();
  s.submissions = [
    { userId: 'u1', assessmentId: 'a1', questionId: 'q1', scorePct: 100 },
    { userId: 'u1', assessmentId: 'a1', questionId: 'q2', scorePct: 80 },
    { userId: 'u2', assessmentId: 'a1', questionId: 'q1', scorePct: 10 },
    { userId: 'u1', questionId: 'q3', scorePct: 5 }
  ];
  const standing = certificateStanding(s, { userId: 'u1', courseId: 'crs1' });
  assert.deepEqual(
    { eligible: standing.eligible, pct: standing.pct, grade: standing.grade, attempts: standing.attempts },
    { eligible: true, pct: 90, grade: 'Distinction', attempts: 2 },
    "another student's marks and another course's marks are left out"
  );
});

test('a score below the pass mark is refused, with the figure in the reason', () => {
  const s = courseStore();
  s.submissions = [{ userId: 'u1', assessmentId: 'a1', questionId: 'q1', score: 4, maxScore: 10 }];
  const standing = certificateStanding(s, { userId: 'u1', courseId: 'crs1' });
  assert.equal(standing.eligible, false);
  assert.equal(standing.pct, 40);
  assert.equal(standing.grade, null);
  assert.match(standing.reason, /50% is required; this one is 40%/);
});

test('the grade bands run from a pass to a distinction', () => {
  const grade = pct => {
    const s = courseStore();
    s.submissions = [{ userId: 'u1', assessmentId: 'a1', questionId: 'q1', scorePct: pct }];
    return certificateStanding(s, { userId: 'u1', courseId: 'crs1' }).grade;
  };
  assert.equal(grade(95), 'Distinction');
  assert.equal(grade(80), 'First class');
  assert.equal(grade(65), 'Second class');
  assert.equal(grade(50), 'Pass');
  assert.equal(grade(49), null);
});

test('tests passed out of total counts when there is no percentage', () => {
  const s = courseStore();
  s.submissions = [{ userId: 'u1', assessmentId: 'a1', questionId: 'q1', score: 8, passCount: 4, totalCount: 5 }];
  assert.equal(certificateStanding(s, { userId: 'u1', courseId: 'crs1' }).pct, 80);
});

test('the deadline is the sooner of the duration and the closing time', () => {
  const started = '2026-06-01T10:00:00.000Z';
  assert.equal(attemptDeadline({ durationMinutes: 60, endsAt: '2026-12-31T00:00:00Z' }, started), '2026-06-01T11:00:00.000Z');
  assert.equal(attemptDeadline({ durationMinutes: 600, endsAt: '2026-06-01T10:30:00.000Z' }, started), '2026-06-01T10:30:00.000Z',
    'an exam that closes first closes the attempt');
  assert.equal(attemptDeadline({ endsAt: '2026-06-01T12:00:00.000Z' }, started), '2026-06-01T12:00:00.000Z',
    'with no duration, the closing time stands');
  assert.equal(attemptDeadline({ durationMinutes: 45 }, started), '2026-06-01T10:45:00.000Z',
    'with no closing time, the duration stands');
  assert.equal(attemptDeadline({}, started), null, 'an assessment with neither has no deadline');
  assert.equal(attemptDeadline({ durationMinutes: 60 }, 'not a date'), null);
});

test('the time left counts down and never goes negative', () => {
  const attempt = { expiresAt: '2026-06-01T11:00:00.000Z' };
  assert.equal(remainingSeconds(attempt, new Date('2026-06-01T10:30:00Z')), 1800);
  assert.equal(remainingSeconds(attempt, new Date('2026-06-01T11:30:00Z')), 0);
  assert.equal(remainingSeconds({ expiresAt: null }), null);
});

test('an expired or handed-in attempt is refused', () => {
  const attempt = { status: 'IN_PROGRESS', expiresAt: '2026-06-01T11:00:00.000Z' };
  assert.equal(checkClock(attempt, new Date('2026-06-01T10:59:00Z')).ok, true);

  const late = checkClock(attempt, new Date('2026-06-01T11:00:01Z'));
  assert.equal(late.status, 403);
  assert.match(late.error, /time for this assessment has run out/);

  const done = checkClock({ status: 'SUBMITTED', expiresAt: '2026-12-31T00:00:00Z' }, new Date('2026-06-01T10:00:00Z'));
  assert.equal(done.status, 403);
  assert.match(done.error, /already handed this assessment in/);

  assert.equal(checkClock(null).ok, true, 'practice work has no clock');
});
