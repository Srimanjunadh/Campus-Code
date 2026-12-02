// The pass mark, the grade bands and how a submission becomes a percentage. These three
// rules decide whether a certificate is issued and what every dashboard reports, so the point
// of these tests is less that the arithmetic is right than that there is exactly one copy of
// it: the last two tests assert that the certificate logic and the department report both
// read this module rather than carrying their own.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PASS_MARK, GRADES, submissionPct, gradeFor } from '../lib/grading-scale.mjs';
import { certificateStanding } from '../lib/exam-rules.mjs';
import { scoreSummary, PASS_MARK as REPORT_PASS_MARK } from '../lib/department-report.mjs';

test('an explicit percentage is taken as given', () => {
  assert.equal(submissionPct({ scorePct: 73.5 }), 73.5);
});

test('a score out of a maximum becomes a percentage of it', () => {
  assert.equal(submissionPct({ score: 15, maxScore: 20 }), 75);
});

test('an explicit percentage wins over a score and maximum that disagree', () => {
  assert.equal(submissionPct({ scorePct: 40, score: 20, maxScore: 20 }), 40);
});

test('passed test cases become a percentage when there is no maximum mark', () => {
  assert.equal(submissionPct({ score: 3, passCount: 3, totalCount: 4 }), 75);
});

test('a score with no maximum is not graded, because there is nothing to be a percentage of', () => {
  assert.equal(submissionPct({ score: 15 }), null);
});

test('a maximum of zero cannot be divided by', () => {
  assert.equal(submissionPct({ score: 0, maxScore: 0 }), null);
});

test('no test cases recorded is not a pass rate of nothing', () => {
  assert.equal(submissionPct({ score: 0, passCount: 0, totalCount: 0 }), null);
});

test('an unmarked submission is ungraded, not a zero', () => {
  assert.equal(submissionPct({ sourceCode: 'print(1)' }), null);
  assert.equal(submissionPct({}), null);
  assert.equal(submissionPct(null), null);
});

test('a genuine zero is a grade of zero, not an absent one', () => {
  assert.equal(submissionPct({ scorePct: 0 }), 0);
  assert.equal(submissionPct({ score: 0, maxScore: 20 }), 0);
});

test('a score that is not a number is ignored rather than coerced', () => {
  assert.equal(submissionPct({ score: '15', maxScore: 20 }), null);
  assert.equal(submissionPct({ scorePct: null }), null);
  assert.equal(submissionPct({ scorePct: NaN }), null);
});

test('the grade bands run from the pass mark upwards', () => {
  assert.equal(gradeFor(95), 'Distinction');
  assert.equal(gradeFor(90), 'Distinction');
  assert.equal(gradeFor(80), 'First class');
  assert.equal(gradeFor(75), 'First class');
  assert.equal(gradeFor(65), 'Second class');
  assert.equal(gradeFor(60), 'Second class');
  assert.equal(gradeFor(55), 'Pass');
  assert.equal(gradeFor(PASS_MARK), 'Pass');
});

test('below the pass mark there is no grade, rather than a grade called Fail', () => {
  assert.equal(gradeFor(PASS_MARK - 0.1), null);
  assert.equal(gradeFor(0), null);
});

test('a percentage that is not a number earns no grade', () => {
  assert.equal(gradeFor(null), null);
  assert.equal(gradeFor(undefined), null);
  assert.equal(gradeFor(NaN), null);
});

test('the lowest band starts at the pass mark, so no percentage passes without a grade', () => {
  const floors = GRADES.map(([floor]) => floor);
  assert.equal(Math.min(...floors), PASS_MARK);
});

test('the bands are listed highest first, so the first match is the right one', () => {
  const floors = GRADES.map(([floor]) => floor);
  assert.deepEqual(floors, [...floors].sort((a, b) => b - a));
});

test('a raised pass mark withholds a grade that the default would have given', () => {
  assert.equal(gradeFor(55), 'Pass');
  assert.equal(gradeFor(55, { passMark: 60 }), null);
});

// --- the rules are shared, not duplicated ---------------------------------------------

test('the department report measures against this pass mark, not its own copy', () => {
  assert.equal(REPORT_PASS_MARK, PASS_MARK);
  assert.equal(scoreSummary([{ scorePct: 10 }]).passMark, PASS_MARK);
});

test('a certificate is issued against this pass mark, not its own copy', () => {
  const store = {
    questions: [{ id: 'q1', courseId: 'c1' }],
    assessments: [],
    submissions: [{ userId: 'u1', questionId: 'q1', scorePct: PASS_MARK }]
  };
  const standing = certificateStanding(store, { userId: 'u1', courseId: 'c1' });
  assert.equal(standing.eligible, true, 'exactly the pass mark should pass');
  assert.equal(standing.grade, gradeFor(PASS_MARK));
});

test('a certificate and the department report agree on one student’s percentage', () => {
  // Scored by test cases, which is the branch the two copies were most likely to drift on.
  const sub = { userId: 'u1', questionId: 'q1', score: 3, passCount: 3, totalCount: 4 };
  const store = { questions: [{ id: 'q1', courseId: 'c1' }], assessments: [], submissions: [sub] };
  const standing = certificateStanding(store, { userId: 'u1', courseId: 'c1' });
  assert.equal(standing.pct, 75);
  assert.equal(scoreSummary([sub]).averagePct, 75);
});

test('a certificate reports what was graded, ignoring unmarked attempts', () => {
  const store = {
    questions: [{ id: 'q1', courseId: 'c1' }],
    assessments: [],
    submissions: [
      { userId: 'u1', questionId: 'q1', scorePct: 80 },
      { userId: 'u1', questionId: 'q1', sourceCode: 'print(1)' }
    ]
  };
  const standing = certificateStanding(store, { userId: 'u1', courseId: 'c1' });
  assert.equal(standing.attempts, 1, 'the unmarked attempt is not an average of zero');
  assert.equal(standing.pct, 80);
});

test('no graded work earns no certificate and says why', () => {
  const store = { questions: [{ id: 'q1', courseId: 'c1' }], assessments: [], submissions: [] };
  const standing = certificateStanding(store, { userId: 'u1', courseId: 'c1' });
  assert.equal(standing.eligible, false);
  assert.equal(standing.grade, null);
  assert.match(standing.reason, /no graded work/i);
});
