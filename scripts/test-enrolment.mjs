// Who is on a course, and which denominator a completion figure rests on.
//
// The finding these tests exist for: every course reported the whole department as its
// cohort, so course completion measured the department rather than the course. The tests that
// matter most here are the ones asserting that the department is never used as a cohort, and
// that a course with no cohort reports null rather than nought per cent.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  classesTeachingCourse, enrolledOn, cohortFor, courseCompletion, deriveEnrolments
} from '../lib/enrolment.mjs';

// A department of five students across two classes, and one student in no class at all.
const STORE = () => ({
  courses: [
    { id: 'crs-1', departmentId: 'dept-cs', tenantId: 'ten-1' },
    { id: 'crs-2', departmentId: 'dept-cs', tenantId: 'ten-1' },
    { id: 'crs-lonely', departmentId: 'dept-cs', tenantId: 'ten-1' }
  ],
  users: [
    { id: 'a', role: 'STUDENT', departmentId: 'dept-cs', classId: 'cls-1', active: true },
    { id: 'b', role: 'STUDENT', departmentId: 'dept-cs', classId: 'cls-1' },
    { id: 'c', role: 'STUDENT', departmentId: 'dept-cs', classId: 'cls-2', active: true },
    { id: 'd', role: 'STUDENT', departmentId: 'dept-cs', classId: 'cls-2', active: false },
    { id: 'e', role: 'STUDENT', departmentId: 'dept-cs', active: true },
    { id: 'f', role: 'FACULTY', departmentId: 'dept-cs', classId: 'cls-1', active: true },
    { id: 'g', role: 'STUDENT', departmentId: 'dept-ee', classId: 'cls-9', active: true }
  ],
  assessments: [
    { id: 'asm-1', courseId: 'crs-1', classId: 'cls-1', published: true },
    { id: 'asm-2', courseId: 'crs-1', classId: 'cls-2', published: true },
    { id: 'asm-3', courseId: 'crs-2', classId: 'cls-1', published: true },
    { id: 'asm-4', courseId: 'crs-2', published: true }
  ],
  enrolments: []
});

// --- which classes are taught a course -------------------------------------------------

test('a course is taught to the classes its assessments were set to', () => {
  assert.deepEqual([...classesTeachingCourse(STORE(), 'crs-1')].sort(), ['cls-1', 'cls-2']);
  assert.deepEqual([...classesTeachingCourse(STORE(), 'crs-2')], ['cls-1']);
});

test('an assessment naming no class is not read as naming all of them', () => {
  const store = { assessments: [{ id: 'a', courseId: 'crs-9' }] };
  assert.equal(classesTeachingCourse(store, 'crs-9').size, 0);
});

test('a course with no assessments is taught to no known class', () => {
  assert.equal(classesTeachingCourse(STORE(), 'crs-lonely').size, 0);
});

// --- explicit enrolments ---------------------------------------------------------------

test('an explicit enrolment is the cohort', () => {
  const store = STORE();
  store.enrolments = [
    { id: 'e1', courseId: 'crs-1', userId: 'a' },
    { id: 'e2', courseId: 'crs-1', userId: 'c' }
  ];
  const cohort = cohortFor(store, store.courses[0]);
  assert.equal(cohort.basis, 'enrolment');
  assert.deepEqual(cohort.students.map(u => u.id), ['a', 'c']);
  assert.equal(cohort.count, 2);
  assert.match(cohort.text, /2 students enrolled/);
});

test('a withdrawn enrolment does not count', () => {
  const store = STORE();
  store.enrolments = [
    { id: 'e1', courseId: 'crs-1', userId: 'a' },
    { id: 'e2', courseId: 'crs-1', userId: 'c', active: false }
  ];
  assert.deepEqual(enrolledOn(store, 'crs-1').map(u => u.id), ['a']);
});

test('an enrolment for a deactivated student does not resurrect them', () => {
  const store = STORE();
  store.enrolments = [{ id: 'e1', courseId: 'crs-1', userId: 'd' }];
  assert.equal(enrolledOn(store, 'crs-1').length, 0);
});

test('an enrolment pointing at nobody is ignored rather than counted', () => {
  const store = STORE();
  store.enrolments = [{ id: 'e1', courseId: 'crs-1', userId: 'ghost' }];
  assert.equal(enrolledOn(store, 'crs-1').length, 0);
});

test('an enrolment naming a member of staff does not make them a student on it', () => {
  const store = STORE();
  store.enrolments = [{ id: 'e1', courseId: 'crs-1', userId: 'f' }];
  assert.equal(enrolledOn(store, 'crs-1').length, 0);
});

test('enrolments on one course are not the cohort of another', () => {
  const store = STORE();
  store.enrolments = [{ id: 'e1', courseId: 'crs-1', userId: 'a' }];
  assert.equal(enrolledOn(store, 'crs-2'), null);
});

// --- the class basis -------------------------------------------------------------------

test('with nobody enrolled, the cohort is the classes the course is set to', () => {
  const store = STORE();
  const cohort = cohortFor(store, store.courses[0]);
  assert.equal(cohort.basis, 'class');
  assert.deepEqual(cohort.students.map(u => u.id), ['a', 'b', 'c'], 'not d, who is deactivated');
});

test('a course set to one class does not get the other class as well', () => {
  const store = STORE();
  const cohort = cohortFor(store, store.courses[1]);
  assert.deepEqual(cohort.students.map(u => u.id), ['a', 'b']);
});

test('a student in no class is in no course cohort', () => {
  const store = STORE();
  for (const course of store.courses) {
    assert.ok(!cohortFor(store, course).students.some(u => u.id === 'e'),
      'the student with no class should not appear in ' + course.id);
  }
});

test('an explicit enrolment overrides what the assessments imply', () => {
  const store = STORE();
  store.enrolments = [{ id: 'e1', courseId: 'crs-1', userId: 'e' }];
  const cohort = cohortFor(store, store.courses[0]);
  assert.equal(cohort.basis, 'enrolment');
  assert.deepEqual(cohort.students.map(u => u.id), ['e']);
});

// --- the department is never a cohort --------------------------------------------------

test('a course nobody takes has no cohort, and not the whole department', () => {
  const store = STORE();
  const cohort = cohortFor(store, store.courses[2]);
  assert.equal(cohort.basis, 'none');
  assert.equal(cohort.count, null, 'null, so nothing can divide by it unnoticed');
  assert.deepEqual(cohort.students, []);
  assert.match(cohort.text, /Nobody is enrolled/);
});

test('no two courses in a department automatically share one cohort', () => {
  // This is the finding. Every course reported the same 26 because the department was the
  // fallback. Three courses here, and no two of them have the same cohort.
  const store = STORE();
  const sizes = store.courses.map(c => cohortFor(store, c).count);
  assert.deepEqual(sizes, [3, 2, null]);
});

test('the number of students in the department is never returned as a cohort', () => {
  const store = STORE();
  const departmentStudents = store.users.filter(u => u.role === 'STUDENT' && u.departmentId === 'dept-cs').length;
  assert.equal(departmentStudents, 5);
  for (const course of store.courses) {
    assert.notEqual(cohortFor(store, course).count, departmentStudents, course.id);
  }
});

// --- completion ------------------------------------------------------------------------

test('completion is the share of the cohort who have submitted', () => {
  const store = STORE();
  const cohort = cohortFor(store, store.courses[0]);           // a, b, c
  const done = courseCompletion(cohort, [{ userId: 'a' }, { userId: 'a' }, { userId: 'c' }]);
  assert.equal(done.studentsWhoSubmitted, 2, 'a submitted twice and is one student');
  assert.equal(done.cohort, 3);
  assert.equal(done.pct, 67);
});

test('work by somebody not on the course does not push completion up', () => {
  const store = STORE();
  const cohort = cohortFor(store, store.courses[1]);           // a, b
  const done = courseCompletion(cohort, [{ userId: 'a' }, { userId: 'c' }, { userId: 'g' }]);
  assert.equal(done.studentsWhoSubmitted, 1);
  assert.equal(done.pct, 50, 'not 150%');
});

test('a cohort who have all submitted is a hundred per cent, so the figure can reach it', () => {
  const store = STORE();
  const cohort = cohortFor(store, store.courses[1]);           // a, b
  assert.equal(courseCompletion(cohort, [{ userId: 'a' }, { userId: 'b' }]).pct, 100);
});

test('a cohort with no work submitted is nought per cent, which is a real measurement', () => {
  const store = STORE();
  const done = courseCompletion(cohortFor(store, store.courses[0]), []);
  assert.equal(done.pct, 0);
  assert.equal(done.cohort, 3);
});

test('no cohort means no completion figure, rather than nought per cent', () => {
  const store = STORE();
  const done = courseCompletion(cohortFor(store, store.courses[2]), [{ userId: 'a' }]);
  assert.equal(done.pct, null);
  assert.match(done.text, /Nobody is enrolled/);
});

test('completion says which basis it rests on, so a screen can qualify it', () => {
  const store = STORE();
  assert.equal(courseCompletion(cohortFor(store, store.courses[0]), []).basis, 'class');
  store.enrolments = [{ id: 'e1', courseId: 'crs-1', userId: 'a' }];
  assert.equal(courseCompletion(cohortFor(store, store.courses[0]), []).basis, 'enrolment');
});

test('a submission with no student on it cannot count as a student who submitted', () => {
  const store = STORE();
  const done = courseCompletion(cohortFor(store, store.courses[0]), [{}, { userId: null }]);
  assert.equal(done.studentsWhoSubmitted, 0);
});

// --- deriving the first set of enrolments ----------------------------------------------

test('enrolments are derived from the classes each course is set to', () => {
  const store = STORE();
  const rows = deriveEnrolments(store, { now: '2026-12-02T00:00:00Z' });
  const byCourse = {};
  for (const r of rows) (byCourse[r.courseId] ||= []).push(r.userId);
  assert.deepEqual(byCourse['crs-1'].sort(), ['a', 'b', 'c']);
  assert.deepEqual(byCourse['crs-2'].sort(), ['a', 'b']);
  assert.ok(!('crs-lonely' in byCourse), 'a course set to no class derives nobody');
});

test('deriving twice does not enrol anybody twice', () => {
  const store = STORE();
  store.enrolments = deriveEnrolments(store);
  assert.equal(deriveEnrolments(store).length, 0);
});

test('a derived enrolment says it was derived, so it can be told from a real one', () => {
  const rows = deriveEnrolments(STORE());
  assert.ok(rows.length);
  for (const row of rows) {
    assert.equal(row.source, 'DERIVED_FROM_ASSESSMENTS');
    assert.equal(row.active, true);
    assert.ok(row.id.includes(row.courseId) && row.id.includes(row.userId));
  }
});

test('deriving never crosses a department boundary', () => {
  const store = STORE();
  // The other department's student put into a class this department's course is set to.
  store.users.push({ id: 'h', role: 'STUDENT', departmentId: 'dept-ee', classId: 'cls-1', active: true });
  assert.ok(!deriveEnrolments(store).some(r => r.userId === 'h'));
});

test('deriving leaves out deactivated students and staff', () => {
  const rows = deriveEnrolments(STORE());
  assert.ok(!rows.some(r => r.userId === 'd'), 'deactivated');
  assert.ok(!rows.some(r => r.userId === 'f'), 'a lecturer');
  assert.ok(!rows.some(r => r.userId === 'e'), 'in no class');
});

test('what is derived is exactly what the class basis was already reporting', () => {
  // So the figures do not jump the moment the enrolments are written.
  const store = STORE();
  const before = store.courses.map(c => cohortFor(store, c).count);
  store.enrolments = deriveEnrolments(store);
  const after = store.courses.map(c => cohortFor(store, c).count);
  assert.deepEqual(after, before);
  assert.deepEqual(store.courses.map(c => cohortFor(store, c).basis),
    ['enrolment', 'enrolment', 'none']);
});
