// Tests for lib/student-progress.mjs.
//
// The dashboard this replaces told every student they were roll number 23BCSE104 in section
// CSE-A with a cumulative GPA of 9.18, ranked 3rd of 126, having solved 48 of 60 problems at
// a 96.8% test case pass rate on a 7 day streak. None of it was read from their work.
//
// So these tests are mostly about refusal: no figure unless the student's own submissions
// produce it, and no grade or rank at all.
//
// Run: node --test scripts/test-student-progress.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as progress from '../lib/student-progress.mjs';
import {
  isSolved, problemsSolved, testCasePassRate, codingStreak, labProgress, studentSnapshot,
  labsAssignedTo, assignedQuestionIds
} from '../lib/student-progress.mjs';

const NOW = Date.parse('2026-12-02T12:00:00Z');
const daysAgo = n => new Date(NOW - n * 86400_000).toISOString();

// ---------------------------------------------------------------------------
// Solved means solved
// ---------------------------------------------------------------------------

test('every test case passing is a solve', () => {
  assert.equal(isSolved({ passCount: 5, totalCount: 5 }), true);
});

test('most test cases passing is not a solve', () => {
  // Real progress, and it counts towards the pass rate, but telling a student they have
  // finished something they have not is the thing to avoid.
  assert.equal(isSolved({ passCount: 4, totalCount: 5 }), false);
  assert.equal(isSolved({ passCount: 0, totalCount: 5 }), false);
});

test('full marks is a solve where there are no test case counts', () => {
  assert.equal(isSolved({ score: 10, maxScore: 10 }), true);
  assert.equal(isSolved({ score: 9, maxScore: 10 }), false);
});

test('a submission carrying nothing to judge is not a solve', () => {
  assert.equal(isSolved({}), false);
  assert.equal(isSolved(null), false);
  assert.equal(isSolved({ score: 5 }), false);
  assert.equal(isSolved({ passCount: 3, totalCount: 0 }), false);
});

// ---------------------------------------------------------------------------
// Problems solved
// ---------------------------------------------------------------------------

test('the same problem solved twice is one problem', () => {
  const subs = [
    { questionId: 'q1', passCount: 5, totalCount: 5 },
    { questionId: 'q1', passCount: 5, totalCount: 5 },
    { questionId: 'q2', passCount: 5, totalCount: 5 }
  ];
  assert.equal(problemsSolved(subs, ['q1', 'q2', 'q3']).solved, 2);
});

test('the denominator is what the student was actually set', () => {
  // "48 / 60" had both numbers written in. A student with three questions sees three.
  const p = problemsSolved([{ questionId: 'q1', passCount: 2, totalCount: 2 }], ['q1', 'q2', 'q3']);
  assert.equal(p.solved, 1);
  assert.equal(p.available, 3);
  assert.match(p.text, /1 of 3 problems set for you/);
});

test('an attempt that failed counts as attempted and not as solved', () => {
  const p = problemsSolved([
    { questionId: 'q1', passCount: 1, totalCount: 5 },
    { questionId: 'q2', passCount: 5, totalCount: 5 }
  ], ['q1', 'q2']);
  assert.equal(p.attempted, 2);
  assert.equal(p.solved, 1);
});

test('a student who has attempted nothing is told that, not given a score', () => {
  const p = problemsSolved([], []);
  assert.equal(p.solved, 0);
  assert.equal(p.hasData, false);
  assert.match(p.text, /Nothing attempted yet/);
});

// ---------------------------------------------------------------------------
// Test case pass rate
// ---------------------------------------------------------------------------

test('the pass rate is cases passed over cases run, across every submission', () => {
  const r = testCasePassRate([
    { passCount: 5, totalCount: 5 },
    { passCount: 1, totalCount: 5 }
  ]);
  assert.equal(r.pct, 60);
  assert.equal(r.passed, 6);
  assert.equal(r.total, 10);
  assert.match(r.text, /6 of 10 test cases across 2 submissions/);
});

test('a submission with no test results does not count towards the rate', () => {
  const r = testCasePassRate([{ passCount: 3, totalCount: 4 }, { id: 'no results' }, { passCount: 1 }]);
  assert.equal(r.submissions, 1);
  assert.equal(r.pct, 75);
});

test('no test results at all gives no percentage, not 96.8%', () => {
  const r = testCasePassRate([{ id: 'a' }, { id: 'b' }]);
  assert.equal(r.pct, null);
  assert.equal(r.hasData, false);
  assert.match(r.text, /No test results yet/);
  assert.equal(testCasePassRate([]).pct, null);
});

test('more passes than cases run cannot push the rate over a hundred', () => {
  const r = testCasePassRate([{ passCount: 99, totalCount: 5 }]);
  assert.equal(r.pct, 100);
});

// ---------------------------------------------------------------------------
// The streak
// ---------------------------------------------------------------------------

test('consecutive days ending today are the streak', () => {
  const s = codingStreak([
    { submittedAt: daysAgo(0) }, { submittedAt: daysAgo(1) }, { submittedAt: daysAgo(2) }
  ], { now: NOW });
  assert.equal(s.days, 3);
  assert.match(s.text, /3 days in a row/);
});

test('two submissions on one day are one day of the streak', () => {
  const s = codingStreak([
    { submittedAt: daysAgo(0) }, { submittedAt: daysAgo(0) }, { submittedAt: daysAgo(1) }
  ], { now: NOW });
  assert.equal(s.days, 2);
});

test('a gap ends the streak', () => {
  const s = codingStreak([
    { submittedAt: daysAgo(0) }, { submittedAt: daysAgo(1) }, { submittedAt: daysAgo(4) }
  ], { now: NOW });
  assert.equal(s.days, 2, 'the day four back is not part of it');
});

test('yesterday still counts, because today is not over', () => {
  const s = codingStreak([{ submittedAt: daysAgo(1) }, { submittedAt: daysAgo(2) }], { now: NOW });
  assert.equal(s.days, 2);
});

test('a streak that ended months ago is reported as no streak', () => {
  // The seeded data in this codebase is all from March. "7 Days" on that data would be a lie
  // of exactly the kind this module exists to prevent.
  const s = codingStreak([{ submittedAt: daysAgo(270) }, { submittedAt: daysAgo(271) }], { now: NOW });
  assert.equal(s.days, 0);
  assert.equal(s.hasData, true);
  assert.match(s.text, /No current streak/);
  assert.ok(s.lastActive);
});

test('no submissions means no streak and no number', () => {
  const s = codingStreak([], { now: NOW });
  assert.equal(s.days, 0);
  assert.equal(s.hasData, false);
});

// ---------------------------------------------------------------------------
// Labs
// ---------------------------------------------------------------------------

const LABS = [{ id: 'l1' }, { id: 'l2' }];
const EXPS = [
  { id: 'e1', labId: 'l1' }, { id: 'e2', labId: 'l1' }, { id: 'e3', labId: 'l1' },
  { id: 'e4', labId: 'l2' }
];

test('lab progress is experiments completed out of experiments set', () => {
  const subs = [
    { experimentId: 'e1', passCount: 4, totalCount: 4 },
    { experimentId: 'e2', passCount: 1, totalCount: 4 }
  ];
  const p = labProgress(LABS, EXPS, subs);
  assert.equal(p.totalExperiments, 4);
  assert.equal(p.experimentsAttempted, 2);
  assert.equal(p.experimentsPassed, 1);
  assert.equal(p.pct, 25);
  assert.equal(p.started, 1, 'both attempts were in the same lab');
  assert.equal(p.totalLabs, 2);
});

test('a figure that can rise: finishing the rest reaches a hundred per cent', () => {
  // The old rule measured labs through courses. A lab carries no courseId, so the two sets of
  // ids could never intersect and the figure could never be anything but zero whatever the
  // student did. This is the test that would have caught that, so it is the important one here.
  const subs = EXPS.map(e => ({ experimentId: e.id, passCount: 2, totalCount: 2 }));
  const p = labProgress(LABS, EXPS, subs);
  assert.equal(p.pct, 100);
  assert.equal(p.experimentsPassed, 4);
  assert.equal(p.started, 2);
});

test('the same experiment submitted five times is one experiment', () => {
  const subs = Array.from({ length: 5 }, () => ({ experimentId: 'e1', passCount: 2, totalCount: 2 }));
  const p = labProgress(LABS, EXPS, subs);
  assert.equal(p.experimentsPassed, 1);
  assert.equal(p.experimentsAttempted, 1);
  assert.equal(p.pct, 25);
});

test('a partly passing attempt is attempted but not complete', () => {
  const p = labProgress(LABS, EXPS, [{ experimentId: 'e1', passCount: 3, totalCount: 4 }]);
  assert.equal(p.experimentsAttempted, 1);
  assert.equal(p.experimentsPassed, 0);
  assert.equal(p.pct, 0);
  assert.equal(p.hasData, true, 'they have done work, it is just not finished');
});

test('work on somebody else\u2019s lab is not counted towards this student', () => {
  const subs = [
    { experimentId: 'e1', passCount: 2, totalCount: 2 },
    { experimentId: 'e-other', passCount: 2, totalCount: 2 }
  ];
  const p = labProgress([{ id: 'l1' }], EXPS, subs);
  assert.equal(p.totalExperiments, 3, 'only lab l1 experiments');
  assert.equal(p.experimentsPassed, 1);
});

test('a submission with no experiment id is ordinary coursework, not lab work', () => {
  const p = labProgress(LABS, EXPS, [{ questionId: 'q1', passCount: 2, totalCount: 2 }]);
  assert.equal(p.experimentsAttempted, 0);
  assert.equal(p.hasData, false);
});

test('no labs assigned says so instead of showing 83%', () => {
  const p = labProgress([], EXPS, [{ experimentId: 'e1', passCount: 2, totalCount: 2 }]);
  assert.equal(p.pct, null);
  assert.equal(p.hasData, false);
  assert.match(p.text, /No labs assigned/);
});

test('labs with no experiments set is stated as that, not as nought per cent', () => {
  const p = labProgress(LABS, [], []);
  assert.equal(p.pct, null);
  assert.equal(p.hasData, false);
  assert.match(p.text, /no experiments set yet/);
});

test('experiments set but nothing attempted is nought per cent, which is a real measurement', () => {
  const p = labProgress(LABS, EXPS, []);
  assert.equal(p.pct, 0);
  assert.equal(p.totalExperiments, 4);
  assert.equal(p.hasData, false, 'nothing of theirs to show a trend from');
  assert.match(p.text, /0 of 4 lab experiments complete/);
});

// ---------------------------------------------------------------------------
// Which labs, and which problems, are actually this student's
// ---------------------------------------------------------------------------

test('a lab is assigned to the classes it names', () => {
  const labs = [
    { id: 'a', enrolledClasses: ['cls-1', 'cls-2'] },
    { id: 'b', enrolledClasses: ['cls-9'] },
    { id: 'c', departmentId: 'dept-cs' }
  ];
  const mine = labsAssignedTo({ classId: 'cls-1', departmentId: 'dept-cs' }, labs);
  assert.deepEqual(mine.map(l => l.id), ['a', 'c'], 'not the lab taught only to cls-9');
});

test('a lab naming no class belongs to its department, and not to another', () => {
  const labs = [{ id: 'c', departmentId: 'dept-cs' }, { id: 'd', departmentId: 'dept-ee' }];
  assert.deepEqual(labsAssignedTo({ departmentId: 'dept-cs' }, labs).map(l => l.id), ['c']);
});

test('a student with no class still gets their department\u2019s open labs', () => {
  const labs = [{ id: 'a', enrolledClasses: ['cls-1'] }, { id: 'c', departmentId: 'dept-cs' }];
  assert.deepEqual(labsAssignedTo({ departmentId: 'dept-cs' }, labs).map(l => l.id), ['c']);
});

test('a lab with an empty class list is open to the department rather than to nobody', () => {
  const labs = [{ id: 'c', departmentId: 'dept-cs', enrolledClasses: [] }];
  assert.equal(labsAssignedTo({ departmentId: 'dept-cs', classId: 'cls-1' }, labs).length, 1);
});

test('problems set for a student are the ones published to their class', () => {
  const ids = assignedQuestionIds({
    student: { classId: 'cls-1', departmentId: 'dept-cs' },
    courses: [{ id: 'crs-1', departmentId: 'dept-cs' }],
    assessments: [
      { id: 'a1', courseId: 'crs-1', classId: 'cls-1', published: true, questionIds: ['q1', 'q2'] },
      { id: 'a2', courseId: 'crs-1', classId: 'cls-2', published: true, questionIds: ['q3'] }
    ]
  });
  assert.deepEqual(ids.sort(), ['q1', 'q2'], 'q3 was set to the other section');
});

test('an unpublished assessment has not been set to anybody yet', () => {
  const ids = assignedQuestionIds({
    student: { classId: 'cls-1', departmentId: 'dept-cs' },
    courses: [{ id: 'crs-1', departmentId: 'dept-cs' }],
    assessments: [
      { id: 'a1', courseId: 'crs-1', classId: 'cls-1', published: true, questionIds: ['q1'] },
      { id: 'a2', courseId: 'crs-1', classId: 'cls-1', published: false, questionIds: ['q2'] }
    ]
  });
  assert.deepEqual(ids, ['q1']);
});

test('an assessment naming no class is set to everybody on the course', () => {
  const ids = assignedQuestionIds({
    student: { classId: 'cls-1', departmentId: 'dept-cs' },
    courses: [{ id: 'crs-1', departmentId: 'dept-cs' }, { id: 'crs-9', departmentId: 'dept-ee' }],
    assessments: [
      { id: 'a1', courseId: 'crs-1', published: true, questionIds: ['q1'] },
      { id: 'a2', courseId: 'crs-9', published: true, questionIds: ['q9'] }
    ]
  });
  assert.deepEqual(ids, ['q1'], 'not the other department\u2019s course');
});

test('a lab experiment is work set for the student too', () => {
  const ids = assignedQuestionIds({
    student: { classId: 'cls-1', departmentId: 'dept-cs' },
    labs: [{ id: 'l1', enrolledClasses: ['cls-1'] }, { id: 'l2', enrolledClasses: ['cls-7'] }],
    experiments: [
      { id: 'e1', labId: 'l1', questionId: 'q-lab-1' },
      { id: 'e2', labId: 'l2', questionId: 'q-lab-2' }
    ]
  });
  assert.deepEqual(ids, ['q-lab-1']);
});

test('a question set twice counts once', () => {
  const ids = assignedQuestionIds({
    student: { classId: 'cls-1', departmentId: 'dept-cs' },
    courses: [{ id: 'crs-1', departmentId: 'dept-cs' }],
    assessments: [
      { id: 'a1', courseId: 'crs-1', classId: 'cls-1', published: true, questionIds: ['q1'] },
      { id: 'a2', courseId: 'crs-1', classId: 'cls-1', published: true, questionIds: ['q1', 'q2'] }
    ]
  });
  assert.deepEqual(ids.sort(), ['q1', 'q2']);
});

test('a question on the department\u2019s course but set to nobody is not set for this student', () => {
  // This is the finding: the denominator was every question on every course in the
  // department, so it counted work no assessment had ever put in front of the student.
  const ids = assignedQuestionIds({
    student: { classId: 'cls-1', departmentId: 'dept-cs' },
    courses: [{ id: 'crs-1', departmentId: 'dept-cs' }],
    assessments: [{ id: 'a1', courseId: 'crs-1', classId: 'cls-1', published: true, questionIds: ['q1'] }],
    questions: [{ id: 'q1', courseId: 'crs-1' }, { id: 'q-unset', courseId: 'crs-1' }]
  });
  assert.ok(!ids.includes('q-unset'));
  assert.equal(ids.length, 1);
});

test('the snapshot works the denominator out itself rather than trusting a caller', () => {
  const snap = studentSnapshot({
    student: { name: 'Priya', classId: 'cls-1', departmentId: 'dept-cs' },
    courses: [{ id: 'crs-1', departmentId: 'dept-cs' }],
    assessments: [
      { id: 'a1', courseId: 'crs-1', classId: 'cls-1', published: true, questionIds: ['q1', 'q2'] },
      { id: 'a2', courseId: 'crs-1', classId: 'cls-2', published: true, questionIds: ['q3', 'q4'] }
    ],
    submissions: [{ questionId: 'q1', passCount: 2, totalCount: 2, submittedAt: daysAgo(0) }],
    now: NOW
  });
  assert.equal(snap.problems.available, 2, 'the other section\u2019s two questions are not hers');
  assert.equal(snap.problems.solved, 1);
  assert.match(snap.problems.text, /1 of 2 problems set for you/);
});

// ---------------------------------------------------------------------------
// The snapshot, and what it must never contain
// ---------------------------------------------------------------------------

test('the banner is the student who is signed in', () => {
  const snap = studentSnapshot({
    student: { name: 'Priya Patel', rollNumber: 'CS2026-002', departmentName: 'Computer Science', tenantName: 'CampusCode University' },
    submissions: [{ section: 'Section A', passCount: 1, totalCount: 2, questionId: 'q1' }],
    now: NOW
  });
  assert.equal(snap.who.name, 'Priya Patel');
  assert.equal(snap.who.rollNumber, 'CS2026-002');
  assert.equal(snap.who.section, 'Section A');
  assert.notEqual(snap.who.rollNumber, '23BCSE104');
});

test('a detail the records do not hold is null, not a plausible default', () => {
  const snap = studentSnapshot({ student: { name: 'Nobody' }, now: NOW });
  assert.equal(snap.who.rollNumber, null);
  assert.equal(snap.who.section, null);
  assert.equal(snap.who.departmentName, null);
});

test('there is no grade point average and no class rank anywhere in the snapshot', () => {
  // Deliberately checked rather than merely omitted. A student may believe a rank, repeat it,
  // and act on it; this system has no grading scheme to average and no business ranking them.
  const snap = studentSnapshot({
    student: { name: 'Priya Patel', rollNumber: 'CS2026-002' },
    submissions: [{ questionId: 'q1', passCount: 5, totalCount: 5, submittedAt: daysAgo(0) }],
    availableQuestionIds: ['q1', 'q2'],
    now: NOW
  });

  const json = JSON.stringify(snap);
  for (const forbidden of ['gpa', 'GPA', 'cgpa', 'rank', 'Rank', 'percentile']) {
    assert.ok(!json.includes(forbidden), 'the snapshot must not carry ' + forbidden);
  }
  assert.ok(!Object.keys(progress).some(k => /gpa|rank/i.test(k)), 'the module exports no such thing');
});

test('a brand new student gets a dashboard with no invented numbers on it', () => {
  const snap = studentSnapshot({ student: { name: 'New Student', rollNumber: 'CS2027-001' }, now: NOW });
  assert.equal(snap.problems.solved, 0);
  assert.equal(snap.problems.hasData, false);
  assert.equal(snap.testCases.pct, null);
  assert.equal(snap.streak.days, 0);
  assert.equal(snap.labs.pct, null);
  assert.equal(snap.submissionCount, 0);

  // Every figure the old dashboard showed, checked against this empty student.
  const json = JSON.stringify(snap);
  for (const invented of ['9.18', '23BCSE104', '96.8', '"83"', '48', '"7 Days"']) {
    assert.ok(!json.includes(invented), 'found an invented figure: ' + invented);
  }
});
