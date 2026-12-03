// Tests for lib/schedule.mjs.
//
// GET /api/faculty/calendar returned five events written into the route with fixed March 2026
// dates, including a "CS201 Mid-Term Proctored Coding Examination" on the 25th that does not
// exist, to every lecturer at every university. It also returned an always-empty `conflicts`
// array under a comment reading "Safe by default, detector is active". There was no detector,
// so the empty array asserted a check that had never run.
//
// Run: node --test scripts/test-schedule.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scheduleFor, conflictsIn, isSitting, CONFLICT_RULE } from '../lib/schedule.mjs';

const COURSES = [
  { id: 'crs-1', code: 'CS101', title: 'Programming' },
  { id: 'crs-2', code: 'CS201', title: 'Data Structures' }
];

function fixture() {
  return {
    classes: [
      { id: 'c-a', tenantId: 'ten-1', name: 'Section A' },
      { id: 'c-b', tenantId: 'ten-1', name: 'Section B' },
      { id: 'x-a', tenantId: 'ten-2', name: 'Apex Section A' }
    ],
    assessments: [
      { id: 'a1', tenantId: 'ten-1', courseId: 'crs-1', classId: 'c-a', title: 'Lab 1', kind: 'ASSIGNMENT', startsAt: '2026-03-12T09:30:00Z', endsAt: '2026-03-12T11:00:00Z', published: true },
      { id: 'a2', tenantId: 'ten-1', courseId: 'crs-2', classId: 'c-a', title: 'Mid-Term', kind: 'EXAM', startsAt: '2026-03-12T10:00:00Z', endsAt: '2026-03-12T12:00:00Z', published: true },
      { id: 'a3', tenantId: 'ten-1', courseId: 'crs-2', classId: 'c-b', title: 'Quiz', kind: 'PRACTICE', startsAt: '2026-03-12T10:00:00Z', endsAt: '2026-03-12T12:00:00Z', published: false },
      { id: 'a4', tenantId: 'ten-1', courseId: 'crs-1', classId: 'c-a', title: 'Unscheduled', kind: 'ASSIGNMENT', startsAt: null, endsAt: null },
      // Another university's assessment, and one for a subject this person does not teach.
      { id: 'ax', tenantId: 'ten-2', courseId: 'crs-9', classId: 'x-a', title: 'Apex Exam', kind: 'EXAM', startsAt: '2026-03-12T10:00:00Z', endsAt: '2026-03-12T12:00:00Z' },
      { id: 'a9', tenantId: 'ten-1', courseId: 'crs-7', classId: 'c-a', title: 'Not mine', kind: 'EXAM', startsAt: '2026-03-13T10:00:00Z', endsAt: '2026-03-13T12:00:00Z' }
    ]
  };
}

const TEACHER = { id: 'f1', role: 'FACULTY', tenantId: 'ten-1' };

test('the diary is this person own assessments, titled from the records', () => {
  const { events } = scheduleFor(fixture(), TEACHER, COURSES);

  assert.deepEqual(events.map(e => e.id), ['a1', 'a2', 'a3', 'a4'],
    "another university's assessment and a subject this person does not teach are both out");

  const lab = events.find(e => e.id === 'a1');
  assert.equal(lab.title, 'CS101 Lab 1', "the subject's own code and the assessment's own title");
  assert.equal(lab.section, 'Section A', 'and the class name as recorded');
  assert.equal(lab.kind, 'ASSIGNMENT');
});

test('events are soonest first, and the undated go last rather than being given a date', () => {
  const { events } = scheduleFor(fixture(), TEACHER, COURSES);
  assert.equal(events.at(-1).id, 'a4', 'the unscheduled assessment is last');
  assert.equal(events.at(-1).startsAt, null, 'and keeps no date');
  assert.equal(events.at(-1).section, 'Section A');
});

test('an assessment with no class recorded says so rather than claiming all of them', () => {
  const store = fixture();
  store.assessments.push({ id: 'a5', tenantId: 'ten-1', courseId: 'crs-1', classId: null, title: 'Open', kind: 'PRACTICE', startsAt: '2026-03-14T00:00:00Z', endsAt: '2026-03-14T23:59:00Z' });
  const { events } = scheduleFor(store, TEACHER, COURSES);
  const open = events.find(e => e.id === 'a5');
  assert.equal(open.section, null, "was 'All Sections', which asserts a breadth nothing records");
  assert.equal(open.classId, null);
});

test('the conflict detector actually detects a conflict', () => {
  // a1 (09:30-11:00) and a2 (10:00-12:00) are both set to Section A, so they overlap. The
  // route used to return an empty array here under a comment claiming a detector was active.
  const { conflicts } = scheduleFor(fixture(), TEACHER, COURSES);

  assert.equal(conflicts.length, 1, 'exactly the one real clash');
  assert.equal(conflicts[0].classId, 'c-a');
  assert.deepEqual(conflicts[0].events.map(e => e.id).sort(), ['a1', 'a2']);
  assert.match(conflicts[0].text, /CS101 Lab 1/);
  assert.match(conflicts[0].text, /Section A/);
});

test('the same window for a different class is not a conflict', () => {
  // a3 is 10:00-12:00 like a2, but for Section B. A detector keyed on time alone would
  // report it, which would be a different invention from the one this replaces.
  const { conflicts } = scheduleFor(fixture(), TEACHER, COURSES);
  for (const c of conflicts) {
    assert.notEqual(c.events.map(e => e.id).sort().join(','), 'a2,a3');
  }
});

test('windows that touch at an endpoint do not conflict', () => {
  const events = [
    { id: 'x', classId: 'c', section: 'S', title: 'First', startsAt: '2026-03-01T09:00:00Z', endsAt: '2026-03-01T10:00:00Z' },
    { id: 'y', classId: 'c', section: 'S', title: 'Second', startsAt: '2026-03-01T10:00:00Z', endsAt: '2026-03-01T11:00:00Z' }
  ];
  assert.deepEqual(conflictsIn(events), [], 'one closing as another opens is fine');

  events[1].startsAt = '2026-03-01T09:59:00Z';
  assert.equal(conflictsIn(events).length, 1, 'a minute of overlap is a conflict');
});

test('two unscheduled assessments are not in conflict, they are unscheduled', () => {
  const events = [
    { id: 'x', classId: 'c', section: 'S', title: 'One', startsAt: null, endsAt: null },
    { id: 'y', classId: 'c', section: 'S', title: 'Two', startsAt: null, endsAt: null }
  ];
  assert.deepEqual(conflictsIn(events), []);
});

test('a platform administrator is not bound to one university', () => {
  const admin = { id: 'a', role: 'SUPER_ADMIN', tenantId: null };
  const { events } = scheduleFor(fixture(), admin, [...COURSES, { id: 'crs-9', code: 'CE210', title: 'Civil' }]);
  assert.ok(events.some(e => e.id === 'ax'), "the other university's assessment is visible to them");
});

test('an empty store yields an empty diary rather than a specimen one', () => {
  const empty = { events: [], conflicts: [], conflictRule: CONFLICT_RULE };
  assert.deepEqual(scheduleFor({}, TEACHER, COURSES), empty);
  assert.deepEqual(scheduleFor(), empty);
  assert.deepEqual(scheduleFor(fixture(), TEACHER, []), empty,
    'a lecturer with no subjects has an empty diary, not everybody else\'s');
});

test('a long submission window is not a sitting, so it is not a clash', () => {
  // This is the refinement that matters. The seeded practice sessions are open for about ten
  // months and the lab assignments for about three weeks. A rule of "these two overlap"
  // reported six clashes on one lecturer's diary, of which exactly one was real: two
  // examinations, two and three hours, set for the same section at the same time. Reporting
  // the other five would have replaced an always-empty array that claimed all was well with
  // a list that cried wolf.
  const practice = { id: 'p', classId: 'c', section: 'A', title: 'Practice', kind: 'PRACTICE', startsAt: '2026-02-15T00:00:00Z', endsAt: '2026-12-31T00:00:00Z' };
  const exam = { id: 'e', classId: 'c', section: 'A', title: 'Mid-Term', kind: 'EXAM', startsAt: '2026-03-25T10:00:00Z', endsAt: '2026-03-25T12:00:00Z' };
  const other = { id: 'e2', classId: 'c', section: 'A', title: 'Benchmark', kind: 'EXAM', startsAt: '2026-03-25T11:00:00Z', endsAt: '2026-03-25T14:00:00Z' };

  assert.equal(isSitting(practice), false, 'ten months is not a sitting');
  assert.equal(isSitting(exam), true, 'two hours is');

  assert.deepEqual(conflictsIn([practice, exam]), [],
    'an exam inside an open practice window is not a clash');

  const real = conflictsIn([practice, exam, other]);
  assert.equal(real.length, 1, 'only the two overlapping sittings');
  assert.deepEqual(real[0].events.map(e => e.id).sort(), ['e', 'e2']);
  assert.match(real[0].text, /at the same time/);
});

test('the boundary of a sitting is exactly eight hours', () => {
  const at = (h) => ({
    id: 'x', classId: 'c', section: 'A', title: 'T',
    startsAt: '2026-03-01T00:00:00Z',
    endsAt: new Date(Date.parse('2026-03-01T00:00:00Z') + h * 3600000).toISOString()
  });
  assert.equal(isSitting(at(8)), true, 'eight hours is a sitting');
  assert.equal(isSitting(at(8.001)), false, 'just over is not');
  assert.equal(isSitting(at(0)), true, 'a zero-length window is a point in time');
  assert.equal(isSitting({ startsAt: null, endsAt: null }), false);
  assert.equal(isSitting({ startsAt: 'nonsense', endsAt: 'also nonsense' }), false);
  assert.equal(isSitting({}), false);
});

test('a kind-based rule would have been wrong, so the rule is the duration', () => {
  // A lab assignment set as a two-hour sitting IS a clash, and an examination left open for
  // a fortnight is not. Keying on `kind` would have got both backwards, which is why the
  // rule is what the dates say rather than what the record is called.
  const labSitting = { id: 'l', classId: 'c', section: 'A', title: 'Lab', kind: 'ASSIGNMENT', startsAt: '2026-03-01T09:00:00Z', endsAt: '2026-03-01T11:00:00Z' };
  const examSitting = { id: 'e', classId: 'c', section: 'A', title: 'Exam', kind: 'EXAM', startsAt: '2026-03-01T10:00:00Z', endsAt: '2026-03-01T12:00:00Z' };
  assert.equal(conflictsIn([labSitting, examSitting]).length, 1,
    'a two-hour assignment clashing with an exam is reported');

  const openExam = { id: 'o', classId: 'c', section: 'A', title: 'Open exam', kind: 'EXAM', startsAt: '2026-03-01T00:00:00Z', endsAt: '2026-03-15T00:00:00Z' };
  assert.deepEqual(conflictsIn([openExam, labSitting]), [],
    'an examination left open for a fortnight is a window, whatever it is called');
});

test('the rule is stated alongside the result', () => {
  // An always-empty array asserted a check that had never run. A list without its rule is
  // the same problem one step along: the reader cannot tell what was looked at.
  const { conflictRule } = scheduleFor(fixture(), TEACHER, COURSES);
  assert.match(conflictRule, /8 hours/);
  assert.match(conflictRule, /same class/);
  assert.match(conflictRule, /submission window rather than a sitting/);
});
