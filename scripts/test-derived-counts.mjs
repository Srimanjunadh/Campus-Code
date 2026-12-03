// Unit tests for lib/derived-counts.mjs.
// Run: node --test scripts/test-derived-counts.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recount } from '../lib/derived-counts.mjs';

// A small campus with deliberately wrong stored numbers, the way the seed data had them.
const sample = () => ({
  tenants: [
    { id: 't1', active: true, studentsCount: 1240, facultyCount: 48, departmentsCount: 3 },
    { id: 't2', active: true, studentsCount: 900, facultyCount: 20, departmentsCount: 2 }
  ],
  departments: [
    { id: 'd1', tenantId: 't1', active: true, studentCount: 640, facultyCount: 24, coursesCount: 4 },
    { id: 'd2', tenantId: 't1', active: true, studentCount: 380, facultyCount: 14, coursesCount: 2 }
  ],
  classes: [
    { id: 'c1', tenantId: 't1', studentCount: 64 },
    { id: 'c2', tenantId: 't1', studentCount: 62 }
  ],
  courses: [
    { id: 'crs1', tenantId: 't1', departmentId: 'd1', active: true, enrolledStudents: 126 },
    { id: 'crs2', tenantId: 't1', departmentId: 'd2', active: true, enrolledStudents: 98 }
  ],
  users: [
    { id: 'u1', role: 'STUDENT', active: true, tenantId: 't1', departmentId: 'd1', classId: 'c1' },
    { id: 'u2', role: 'STUDENT', active: true, tenantId: 't1', departmentId: 'd1', classId: 'c1' },
    { id: 'u3', role: 'STUDENT', active: true, tenantId: 't1', departmentId: 'd2', classId: 'c2' },
    { id: 'u4', role: 'STUDENT', active: false, tenantId: 't1', departmentId: 'd1', classId: 'c1' },
    { id: 'u5', role: 'FACULTY', active: true, tenantId: 't1', departmentId: 'd1' },
    { id: 'u6', role: 'HOD', active: true, tenantId: 't1', departmentId: 'd1' },
    { id: 'u7', role: 'SUPER_ADMIN', active: true, tenantId: null }
  ],
  assessments: [
    { id: 'a1', submissionsCount: 42, evaluatedCount: 42, averageScore: 92 },
    { id: 'a2', submissionsCount: 7, evaluatedCount: 7, averageScore: 70 }
  ],
  submissions: [
    { id: 's1', assessmentId: 'a1', status: 'EVALUATED', score: 10, maxScore: 10 },
    { id: 's2', assessmentId: 'a1', status: 'EVALUATED', score: 5, maxScore: 10 },
    { id: 's3', assessmentId: 'a1', status: 'PENDING', score: null, maxScore: 10 }
  ]
});

test('a class holds the students that point at it, and an inactive one does not count', () => {
  const store = sample();
  recount(store);
  assert.equal(store.classes[0].studentCount, 2);
  assert.equal(store.classes[1].studentCount, 1);
});

test('a department counts its own students, faculty and courses, with HODs as faculty', () => {
  const store = sample();
  recount(store);
  assert.equal(store.departments[0].studentCount, 2);
  assert.equal(store.departments[0].facultyCount, 2, 'one lecturer and one HOD');
  assert.equal(store.departments[0].coursesCount, 1);
  assert.equal(store.departments[1].studentCount, 1);
  assert.equal(store.departments[1].facultyCount, 0);
});

test('a campus counts everyone in it, and an empty campus reads zero', () => {
  const store = sample();
  recount(store);
  assert.equal(store.tenants[0].studentsCount, 3);
  assert.equal(store.tenants[0].facultyCount, 2);
  assert.equal(store.tenants[0].departmentsCount, 2);
  assert.equal(store.tenants[1].studentsCount, 0);
  assert.equal(store.tenants[1].departmentsCount, 0);
});

test("a course's enrolment is its department's active students", () => {
  const store = sample();
  recount(store);
  assert.equal(store.courses[0].enrolledStudents, 2);
  assert.equal(store.courses[1].enrolledStudents, 1);
});

test('an assessment counts its submissions and averages only the evaluated ones', () => {
  const store = sample();
  recount(store);
  assert.equal(store.assessments[0].submissionsCount, 3);
  assert.equal(store.assessments[0].evaluatedCount, 2);
  assert.equal(store.assessments[0].averageScore, 75, 'the mean of 100% and 50%');
  assert.equal(store.assessments[1].submissionsCount, 0, 'nothing was submitted against it');
  assert.equal(store.assessments[1].averageScore, 0);
});

test('it reports how many stored figures it had to correct, and settles on a second pass', () => {
  const store = sample();
  const first = recount(store);
  assert.ok(first.changed > 10, `the seed numbers are mostly wrong, corrected ${first.changed}`);
  assert.equal(first.students, 3);
  assert.equal(first.faculty, 2);

  const second = recount(store);
  assert.equal(second.changed, 0, 'running it again changes nothing');
});

test('a new student lifts every count that includes them', () => {
  const store = sample();
  recount(store);
  store.users.push({ id: 'u8', role: 'STUDENT', active: true, tenantId: 't1', departmentId: 'd1', classId: 'c1' });
  recount(store);
  assert.equal(store.classes[0].studentCount, 3);
  assert.equal(store.departments[0].studentCount, 3);
  assert.equal(store.tenants[0].studentsCount, 4);
  assert.equal(store.courses[0].enrolledStudents, 3);
});

test('an empty store is left alone rather than throwing', () => {
  const result = recount({});
  assert.deepEqual(result, { changed: 0, students: 0, faculty: 0 });
});
