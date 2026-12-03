// Tests for lib/teaching-analytics.mjs.
//
// GET /api/faculty/analytics returned a whole screen written into the route: 184 enrolled,
// 78.4% average, 91.2% pass rate, 84.6% completion, three sections with figures to a decimal
// place, five invented "units", and a Monday-to-Sunday week of submission counts. Nothing read
// the store, so every lecturer at every university saw the same numbers.
//
// Run: node --test scripts/test-teaching-analytics.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyticsFor, topicPerformance, submissionTrends } from '../lib/teaching-analytics.mjs';

const COURSES = [
  { id: 'crs-1', tenantId: 'ten-1', departmentId: 'dep-cs', code: 'CS101', title: 'Programming' },
  { id: 'crs-2', tenantId: 'ten-1', departmentId: 'dep-cs', code: 'CS201', title: 'Data Structures' }
];

const TEACHER = { id: 'f1', role: 'FACULTY', tenantId: 'ten-1' };

function fixture() {
  return {
    departments: [{ id: 'dep-cs', tenantId: 'ten-1', name: 'Computer Science' },
                  { id: 'dep-me', tenantId: 'ten-1', name: 'Mechanical' }],
    classes: [
      { id: 'c-a', tenantId: 'ten-1', departmentId: 'dep-cs', name: 'Section A', academicYear: '2025-2026', semester: 3, maxCapacity: 60 },
      { id: 'c-b', tenantId: 'ten-1', departmentId: 'dep-cs', name: 'Section B', academicYear: '2025-2026', semester: 3, maxCapacity: 60 }
    ],
    users: [
      { id: 'u1', tenantId: 'ten-1', role: 'STUDENT', classId: 'c-a', fullName: 'A' },
      { id: 'u2', tenantId: 'ten-1', role: 'STUDENT', classId: 'c-a', fullName: 'B' },
      { id: 'u3', tenantId: 'ten-1', role: 'STUDENT', classId: 'c-b', fullName: 'C' },
      { id: 'x1', tenantId: 'ten-2', role: 'STUDENT', classId: 'x-a', fullName: 'Other' }
    ],
    questions: [
      { id: 'q1', topic: 'Recursion', difficulty: 'Hard' },
      { id: 'q2', topic: 'Recursion', difficulty: 'Hard' },
      { id: 'q3', topic: 'Arrays', difficulty: 'Easy' },
      { id: 'q4', topic: null, difficulty: 'Easy' }
    ],
    assessments: [
      { id: 'a1', tenantId: 'ten-1', courseId: 'crs-1', classId: 'c-a' },
      { id: 'a2', tenantId: 'ten-1', courseId: 'crs-2', classId: 'c-b' },
      // Another university's, and one for a subject this person does not teach.
      { id: 'ax', tenantId: 'ten-2', courseId: 'crs-9', classId: 'x-a' },
      { id: 'a9', tenantId: 'ten-1', courseId: 'crs-7', classId: 'c-a' }
    ],
    submissions: [
      { id: 's1', assessmentId: 'a1', userId: 'u1', questionId: 'q1', score: 80, maxScore: 100, submittedAt: '2026-03-02T09:00:00Z' },
      { id: 's2', assessmentId: 'a1', userId: 'u2', questionId: 'q2', score: 40, maxScore: 100, submittedAt: '2026-03-02T11:00:00Z' },
      { id: 's3', assessmentId: 'a2', userId: 'u3', questionId: 'q3', score: 60, maxScore: 100, submittedAt: '2026-03-05T09:00:00Z' },
      // Ungraded: recorded, but it contributes to no average.
      { id: 's4', assessmentId: 'a1', userId: 'u1', questionId: 'q4', score: null, maxScore: null, submittedAt: '2026-03-05T10:00:00Z' },
      // Must not be counted.
      { id: 'sx', assessmentId: 'ax', userId: 'x1', questionId: 'q1', score: 100, maxScore: 100, submittedAt: '2026-03-02T09:00:00Z' },
      { id: 's9', assessmentId: 'a9', userId: 'u1', questionId: 'q1', score: 100, maxScore: 100, submittedAt: '2026-03-02T09:00:00Z' }
    ]
  };
}

test('the headline figures are computed from the records', () => {
  const a = analyticsFor(fixture(), TEACHER, COURSES);

  // 80, 40 and 60 -- the other university's 100 and the unrelated subject's 100 are out.
  assert.equal(a.gradedSubmissions, 3, "only this person's own graded submissions");
  assert.equal(a.averageClassScore, 60, 'was the literal 78.4');
  assert.equal(a.overallPassRate, 66.7, 'two of three at or above the pass mark; was 91.2');
  assert.equal(a.submissionsRecorded, 4, 'the ungraded one is recorded but not averaged');
  assert.equal(a.passMark, 50, 'and the mark those figures are against is stated');
});

test('the cohort counts people, once each, and not another university', () => {
  const a = analyticsFor(fixture(), TEACHER, COURSES);
  assert.equal(a.totalEnrolled, 3, 'was the literal 184');
});

test('a student taking two of this lecturer subjects is one person', () => {
  // The obvious implementation sums each subject's cohort, which double-counts.
  const store = fixture();
  store.classes.push({ id: 'c-a2', tenantId: 'ten-1', departmentId: 'dep-cs', name: 'Section A', academicYear: '2025-2026', semester: 3 });
  const a = analyticsFor(store, TEACHER, COURSES);
  assert.equal(a.totalEnrolled, 3, 'still three people, however many subjects they take');
});

test('nothing graded yet reports null, not zero', () => {
  // This is the counter-check. Every assertion above is also satisfied by a module that
  // returns null for everything, and every assertion here is satisfied by one that returns
  // zero. Both directions have to be pinned or neither is tested.
  const store = fixture();
  store.submissions = store.submissions.filter(s => s.score === null);
  const a = analyticsFor(store, TEACHER, COURSES);

  assert.equal(a.averageClassScore, null, 'an unmarked class has no average, it is not 0%');
  assert.equal(a.overallPassRate, null, 'and no pass rate');
  assert.equal(a.gradedSubmissions, 0, 'but the count of graded work is a measured zero');
  assert.equal(a.totalEnrolled, 3, 'and the cohort is still counted');
});

test('a measured zero is reported as zero, not suppressed as missing', () => {
  const store = fixture();
  store.submissions = [
    { id: 's1', assessmentId: 'a1', userId: 'u1', questionId: 'q1', score: 0, maxScore: 100, submittedAt: '2026-03-02T09:00:00Z' }
  ];
  const a = analyticsFor(store, TEACHER, COURSES);
  assert.equal(a.averageClassScore, 0, 'everybody scored nothing, which is a finding');
  assert.equal(a.overallPassRate, 0, 'and nobody passed, which is also a finding');
  assert.notEqual(a.averageClassScore, null);
});

test('the department is named only where the subjects agree on one', () => {
  const store = fixture();
  assert.equal(analyticsFor(store, TEACHER, COURSES).department, 'Computer Science');

  const mixed = [...COURSES, { id: 'crs-3', tenantId: 'ten-1', departmentId: 'dep-me', code: 'ME101', title: 'Statics' }];
  assert.equal(analyticsFor(store, TEACHER, mixed).department, null,
    "was 'Computer Science & Engineering' for everybody, whatever they taught");
});

test('topics come from the questions, not from five invented units', () => {
  const a = analyticsFor(fixture(), TEACHER, COURSES);

  assert.deepEqual(a.topicPerformance, [
    { topic: 'Recursion', accuracy: 60, difficulty: 'Hard', submissions: 2 },
    { topic: 'Arrays', accuracy: 60, difficulty: 'Easy', submissions: 1 }
  ]);
  assert.equal(a.topicPerformance.some(t => /Foundations|File I\/O/.test(t.topic)), false,
    'the invented unit names are gone');
});

test('difficulty is what the questions record, not inferred from the scores', () => {
  const q = new Map([
    ['q1', { id: 'q1', topic: 'Mixed', difficulty: 'Easy' }],
    ['q2', { id: 'q2', topic: 'Mixed', difficulty: 'Hard' }]
  ]);
  const rows = topicPerformance([
    { sub: { questionId: 'q1' }, pct: 90 },
    { sub: { questionId: 'q2' }, pct: 90 }
  ], q);

  assert.equal(rows[0].difficulty, null,
    'two difficulties under one topic is not resolved by picking one');
  assert.equal(rows[0].accuracy, 90, 'the accuracy is still measured');
});

test('a question with no topic recorded is left out rather than filed under one', () => {
  const rows = topicPerformance(
    [{ sub: { questionId: 'q4' }, pct: 70 }],
    new Map([['q4', { id: 'q4', topic: null, difficulty: 'Easy' }]])
  );
  assert.deepEqual(rows, [], "was never 'Unit 1: Foundations'");
});

test('trends are the days that have submissions, with their dates', () => {
  const a = analyticsFor(fixture(), TEACHER, COURSES);
  assert.deepEqual(a.submissionTrends, [
    { date: '2026-03-02', submissions: 2 },
    { date: '2026-03-05', submissions: 2 }
  ]);
});

test('a gap in the trend is a gap, not a smooth week', () => {
  // The old response was Mon 48, Tue 62, Wed 85, Thu 94, Fri 78, Sat 32, Sun 40 -- a shape
  // with a midweek hump that nobody had observed. Real submission dates are lumpy.
  const rows = submissionTrends([
    { submittedAt: '2026-03-02T09:00:00Z' },
    { submittedAt: '2026-03-09T09:00:00Z' },
    { submittedAt: null },
    { submittedAt: 'not a date' }
  ]);
  assert.deepEqual(rows, [
    { date: '2026-03-02', submissions: 1 },
    { date: '2026-03-09', submissions: 1 }
  ], 'a week with nothing in it is absent, not filled in');
  assert.equal(rows.length, 2, 'and an unparseable date is dropped rather than bucketed');
});

test('completion is reported as not recorded, because nothing records it', () => {
  const a = analyticsFor(fixture(), TEACHER, COURSES);
  assert.equal(a.completionRate, null, 'was the literal 84.6');
  assert.ok(a.notRecorded.includes('completionRate'),
    'and the screen is told why, so it can say so rather than draw an empty bar');
});

test('sections are the real classes with their own measured figures', () => {
  const a = analyticsFor(fixture(), TEACHER, COURSES);
  const names = a.sectionPerformance.map(s => s.section);
  assert.deepEqual(names, ['Section A', 'Section B']);
  assert.equal(a.sectionPerformance.length, 2,
    'was always three sections with counts of 64, 62 and 58');

  const a1 = a.sectionPerformance.find(s => s.section === 'Section A');
  assert.equal(a1.count, 2, 'the cohort actually in it');
  assert.equal(a1.gradedSubmissions, 2);
});

test('an empty store yields an empty screen rather than a specimen one', () => {
  const a = analyticsFor({}, TEACHER, COURSES);
  assert.equal(a.totalEnrolled, 0);
  assert.equal(a.averageClassScore, null);
  assert.deepEqual(a.topicPerformance, []);
  assert.deepEqual(a.submissionTrends, []);
  assert.deepEqual(a.sectionPerformance, []);
  assert.equal(a.department, null);

  const none = analyticsFor(fixture(), TEACHER, []);
  assert.equal(none.totalEnrolled, 0, "a lecturer with no subjects sees nobody else's cohort");
  assert.equal(none.gradedSubmissions, 0);
});

test('a platform administrator is not bound to one university', () => {
  const admin = { id: 'a', role: 'SUPER_ADMIN', tenantId: null };
  const all = [...COURSES, { id: 'crs-9', tenantId: 'ten-2', departmentId: 'dep-x', code: 'CE210', title: 'Civil' }];
  const a = analyticsFor(fixture(), admin, all);
  assert.equal(a.gradedSubmissions, 4, "the other university's submission is included for them");
});
