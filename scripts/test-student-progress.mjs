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
  isSolved, problemsSolved, testCasePassRate, codingStreak, labProgress, studentSnapshot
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

test('lab progress is labs with work out of labs assigned', () => {
  const labs = [{ id: 'l1' }, { id: 'l2' }, { id: 'l3', courseId: 'c3' }];
  const subs = [{ id: 's1' }, { id: 's2' }, { id: 's3' }];
  const courseOf = s => ({ s1: 'l1', s2: 'l1', s3: 'c3' })[s.id];
  const p = labProgress(labs, subs, { courseOfSubmission: courseOf });
  assert.equal(p.started, 2);
  assert.equal(p.total, 3);
  assert.equal(p.pct, 66.7);
});

test('no labs assigned says so instead of showing 83%', () => {
  const p = labProgress([], [{ id: 's1' }], { courseOfSubmission: () => 'l1' });
  assert.equal(p.pct, null);
  assert.equal(p.hasData, false);
  assert.match(p.text, /No labs assigned/);
});

test('labs with no work submitted are nought per cent, which is a real measurement', () => {
  const p = labProgress([{ id: 'l1' }, { id: 'l2' }], [], { courseOfSubmission: () => null });
  assert.equal(p.pct, 0);
  assert.equal(p.hasData, true);
  assert.match(p.text, /0 of 2 assigned labs/);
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
