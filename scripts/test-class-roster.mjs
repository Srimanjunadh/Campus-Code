// Tests for lib/class-roster.mjs.
//
// GET /api/faculty/classes returned a literal: two cohorts, 184 and 60 students, rooms
// Lab 402/405/408, averages 82.5/74.2/79.1, and four named class representatives who do not
// exist. Every member of staff at every university saw the same four people.
//
// The fixtures here are built in this file rather than taken from the seed, so a change to
// the demo campus cannot quietly empty these tests.
//
// Run: node --test scripts/test-class-roster.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classesForStaff, NOT_RECORDED } from '../lib/class-roster.mjs';

// Two universities. Both have a class whose name begins "Section A", which is the shape that
// catches a name-based match where an id was meant.
function fixture() {
  return {
    tenants: [{ id: 'ten-1', name: 'CampusCode' }, { id: 'ten-2', name: 'Apex' }],
    classes: [
      { id: 'c-a', tenantId: 'ten-1', departmentId: 'd-1', name: 'Section A', academicYear: '2025-2026', semester: 'Semester 3', maxCapacity: 60, active: true },
      { id: 'c-b', tenantId: 'ten-1', departmentId: 'd-1', name: 'Section B', academicYear: '2025-2026', semester: 'Semester 3', maxCapacity: 60, active: true },
      { id: 'c-empty', tenantId: 'ten-1', departmentId: 'd-1', name: 'Section C', active: true },
      { id: 'c-closed', tenantId: 'ten-1', departmentId: 'd-1', name: 'Section Z', active: false },
      { id: 'x-a', tenantId: 'ten-2', departmentId: 'd-2', name: 'Section A', active: true }
    ],
    users: [
      { id: 's1', role: 'STUDENT', tenantId: 'ten-1', classId: 'c-a', active: true },
      { id: 's2', role: 'STUDENT', tenantId: 'ten-1', classId: 'c-a', active: true },
      { id: 's3', role: 'STUDENT', tenantId: 'ten-1', classId: 'c-a', active: false }, // withdrawn
      { id: 's4', role: 'STUDENT', tenantId: 'ten-1', classId: 'c-b', active: true },
      { id: 'x1', role: 'STUDENT', tenantId: 'ten-2', classId: 'x-a', active: true },
      { id: 'f1', role: 'FACULTY', tenantId: 'ten-1', classId: 'c-a', active: true } // not a student
    ],
    assessments: [
      { id: 'a1', tenantId: 'ten-1', courseId: 'crs-1', classId: 'c-a' },
      { id: 'a2', tenantId: 'ten-1', courseId: 'crs-1', classId: 'c-b' },
      { id: 'a3', tenantId: 'ten-1', courseId: 'crs-1', classId: 'c-empty' },
      { id: 'ax', tenantId: 'ten-2', courseId: 'crs-9', classId: 'x-a' },
      { id: 'a-nocls', tenantId: 'ten-1', courseId: 'crs-1', classId: null }
    ],
    submissions: [
      { id: 'sub1', assessmentId: 'a1', score: 80, maxScore: 100 },
      { id: 'sub2', assessmentId: 'a1', score: 40, maxScore: 100 },
      { id: 'sub3', assessmentId: 'a1', score: null, maxScore: 100 },  // not marked
      { id: 'sub4', assessmentId: 'a2', score: 90, maxScore: 100 },
      { id: 'subx', assessmentId: 'ax', score: 10, maxScore: 100 }
    ]
  };
}

const TEACHER = { id: 'f1', role: 'FACULTY', tenantId: 'ten-1' };
const COURSES = [{ id: 'crs-1', code: 'CS101', title: 'Programming' }];

test('only the classes this person actually teaches are returned', () => {
  const rows = classesForStaff(fixture(), TEACHER, COURSES);
  assert.deepEqual(rows.map(r => r.id), ['c-a', 'c-b', 'c-empty'],
    'a class with no assessment for this subject is not listed, nor an inactive one');
});

test('a class at another university is never listed', () => {
  // 'x-a' is also named "Section A" and also has an assessment, so a name-based match or a
  // missing tenant check would pull it in.
  const rows = classesForStaff(fixture(), TEACHER, COURSES);
  assert.equal(rows.find(r => r.tenantId === 'ten-2'), undefined);

  // And the other way round.
  const apex = { id: 'f9', role: 'FACULTY', tenantId: 'ten-2' };
  const theirs = classesForStaff(fixture(), apex, [{ id: 'crs-9', code: 'CE210', title: 'Civil' }]);
  assert.deepEqual(theirs.map(r => r.id), ['x-a']);
  assert.equal(theirs[0].studentCount, 1);
});

test('each class gets its own student count, not the same total repeated', () => {
  // The page showed `allStudents.length` on every card, so two classes both claimed the
  // whole of the lecturer's cohort.
  const rows = classesForStaff(fixture(), TEACHER, COURSES);
  const byId = Object.fromEntries(rows.map(r => [r.id, r]));

  assert.equal(byId['c-a'].studentCount, 2, 'a withdrawn student and a lecturer do not count');
  assert.equal(byId['c-b'].studentCount, 1);
  assert.equal(byId['c-empty'].studentCount, 0, 'and an empty class is a real zero');
});

test('the figures are measured, and absent where nothing is marked', () => {
  const rows = classesForStaff(fixture(), TEACHER, COURSES);
  const byId = Object.fromEntries(rows.map(r => [r.id, r]));

  // 80 and 40 are marked; the unmarked submission is left out rather than counted as nought.
  assert.equal(byId['c-a'].averagePct, 60);
  assert.equal(byId['c-a'].gradedSubmissions, 2);
  assert.equal(byId['c-a'].passPct, 50, 'one of the two is at or above the pass mark');

  assert.equal(byId['c-b'].averagePct, 90);
  assert.equal(byId['c-b'].passPct, 100);

  assert.equal(byId['c-empty'].averagePct, null, 'an average of no marks is not a score of 0');
  assert.equal(byId['c-empty'].passPct, null);
  assert.equal(byId['c-empty'].gradedSubmissions, 0);
  assert.match(byId['c-empty'].figuresNote, /Nothing has been marked/);
  assert.match(byId['c-a'].figuresNote, /2 marked submissions/);
});

test("another class's marks do not reach this one", () => {
  const rows = classesForStaff(fixture(), TEACHER, COURSES);
  const byId = Object.fromEntries(rows.map(r => [r.id, r]));
  // If the filter were on course alone rather than course-and-class, c-a would average
  // 80, 40 and 90 together.
  assert.equal(byId['c-a'].averagePct, 60, 'not 70, which is all three marks pooled');
});

test('what the system does not record is named rather than filled in', () => {
  const rows = classesForStaff(fixture(), TEACHER, COURSES);
  for (const field of ['degree', 'yearOfStudy', 'room', 'representative', 'sectionStructure']) {
    assert.ok(rows[0].notRecorded.includes(field), `${field} is declared as not recorded`);
  }
  // And the invented values are not present under any name.
  for (const row of rows) {
    assert.equal(row.room, undefined);
    assert.equal(row.representative, undefined);
    assert.equal(row.sections, undefined, 'a class is not divided into sections in this system');
    assert.equal(row.degree, undefined);
  }
  assert.deepEqual(NOT_RECORDED, ['degree', 'yearOfStudy', 'room', 'representative', 'sectionStructure']);
});

test('the subjects listed against a class are the ones taught to it', () => {
  const store = fixture();
  store.assessments.push({ id: 'a4', tenantId: 'ten-1', courseId: 'crs-2', classId: 'c-a' });
  const rows = classesForStaff(store, TEACHER, [
    { id: 'crs-1', code: 'CS101', title: 'Programming' },
    { id: 'crs-2', code: 'CS201', title: 'Data Structures' }
  ]);
  const ca = rows.find(r => r.id === 'c-a');
  assert.deepEqual(ca.subjects.map(s => s.code).sort(), ['CS101', 'CS201']);

  const cb = rows.find(r => r.id === 'c-b');
  assert.deepEqual(cb.subjects.map(s => s.code), ['CS101'],
    'and a subject not taught to that class is not listed against it');
});

test('a platform administrator is not bound to one university', () => {
  // A SUPER_ADMIN has no tenant by design, so re-bounding them to their own would show them
  // nothing at all.
  const admin = { id: 'a', role: 'SUPER_ADMIN', tenantId: null };
  const rows = classesForStaff(fixture(), admin, [
    { id: 'crs-1', code: 'CS101', title: 'Programming' },
    { id: 'crs-9', code: 'CE210', title: 'Civil' }
  ]);
  assert.deepEqual(rows.map(r => r.tenantId).sort(), ['ten-1', 'ten-1', 'ten-1', 'ten-2']);
});

test('it answers for an empty store without inventing anything', () => {
  assert.deepEqual(classesForStaff({}, TEACHER, COURSES), []);
  assert.deepEqual(classesForStaff(), []);
  assert.deepEqual(classesForStaff(fixture(), TEACHER, []), [],
    'a lecturer with no subjects teaches no classes, rather than seeing all of them');
});
