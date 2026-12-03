// Tests for lib/audience.mjs -- who gets told about a piece of work.
//
// The defect these guard against wrote a notification row into every student's inbox in
// every university, from three different routes, and returned 201 with a clean body each
// time. Written against a two-university store built here rather than against the seed, so
// a change to the demo data cannot quietly empty them.
//
// Run: node --test scripts/test-audience.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { audienceFor, notificationsFor } from '../lib/audience.mjs';

// Two universities, each with a class, a course and students. Deliberately symmetrical, so a
// leak in either direction is visible and neither side can pass by accident.
const store = () => ({
  users: [
    { id: 'a-stu-1', role: 'STUDENT', tenantId: 'uni-a', classId: 'a-cls-1', active: true },
    { id: 'a-stu-2', role: 'STUDENT', tenantId: 'uni-a', classId: 'a-cls-1', active: true },
    { id: 'a-stu-3', role: 'STUDENT', tenantId: 'uni-a', classId: 'a-cls-2', active: true },
    { id: 'a-stu-gone', role: 'STUDENT', tenantId: 'uni-a', classId: 'a-cls-1', active: false },
    { id: 'b-stu-1', role: 'STUDENT', tenantId: 'uni-b', classId: 'b-cls-1', active: true },
    { id: 'b-stu-2', role: 'STUDENT', tenantId: 'uni-b', classId: 'b-cls-1', active: true },
    { id: 'a-staff', role: 'FACULTY', tenantId: 'uni-a', active: true }
  ],
  classes: [
    { id: 'a-cls-1', tenantId: 'uni-a', name: 'A Section 1' },
    { id: 'a-cls-2', tenantId: 'uni-a', name: 'A Section 2' },
    { id: 'b-cls-1', tenantId: 'uni-b', name: 'B Section 1' }
  ],
  courses: [
    { id: 'a-crs-1', tenantId: 'uni-a', departmentId: 'a-dept', code: 'AA101' },
    { id: 'b-crs-1', tenantId: 'uni-b', departmentId: 'b-dept', code: 'BB101' },
    { id: 'a-crs-orphan', tenantId: 'uni-a', departmentId: 'a-dept', code: 'AA999' }
  ],
  // The course-to-class link lives on the assessments, which is what cohortFor reads.
  assessments: [
    { id: 'a-asm-1', courseId: 'a-crs-1', classId: 'a-cls-1' },
    { id: 'b-asm-1', courseId: 'b-crs-1', classId: 'b-cls-1' }
  ],
  enrolments: []
});

const lecturerA = { id: 'a-staff', role: 'FACULTY', tenantId: 'uni-a' };
const lecturerB = { id: 'b-staff', role: 'FACULTY', tenantId: 'uni-b' };
const ids = a => a.students.map(s => s.id).sort();

test('work set to a class reaches that class and nobody else', () => {
  const s = store();
  const a = audienceFor(s, {
    actor: lecturerA,
    course: s.courses[0],
    targetClass: s.classes[0]
  });

  assert.deepEqual(ids(a), ['a-stu-1', 'a-stu-2'], 'the two active students in A Section 1');
  assert.equal(a.basis, 'class');

  // Not the other section of the same university, not the deactivated student, and above all
  // not the other university.
  assert.ok(!ids(a).includes('a-stu-3'), 'a student in the other section is not notified');
  assert.ok(!ids(a).includes('a-stu-gone'), 'a deactivated student is not notified');
  for (const outsider of ['b-stu-1', 'b-stu-2']) {
    assert.ok(!ids(a).includes(outsider),
      `${outsider} is at the other university and must not hear about this`);
  }
});

test('work with no class reaches the cohort of its subject', () => {
  const s = store();
  const a = audienceFor(s, { actor: lecturerA, course: s.courses[0] });

  // a-crs-1's assessments are set to a-cls-1, so its cohort is that class.
  assert.deepEqual(ids(a), ['a-stu-1', 'a-stu-2']);
  assert.equal(a.basis, 'course');
});

test('work attached to nothing reaches nobody', () => {
  const s = store();

  const orphan = audienceFor(s, { actor: lecturerA, course: s.courses[2] });
  assert.deepEqual(orphan.students, [],
    'AA999 has no assessments, so no class is evidently taught it and nobody is on it');
  assert.equal(orphan.basis, 'none');
  assert.match(orphan.text, /Nobody is on AA999/);

  const nothing = audienceFor(s, { actor: lecturerA });
  assert.deepEqual(nothing.students, [], 'no course and no class means no audience');
  assert.equal(nothing.basis, 'none');
});

test('an actor with no university reaches nobody, rather than everybody', () => {
  // This is the exact shape of the original defect. `user.tenant_id || "ten-1"` turned an
  // actor with no university into one particular university's staff member, and the audience
  // was then every student in the store. An unknown university is not a licence to address
  // everyone.
  const s = store();
  const nowhere = { id: 'ghost', role: 'FACULTY', tenantId: null };
  const a = audienceFor(s, { actor: nowhere, course: s.courses[0], targetClass: s.classes[0] });

  assert.deepEqual(a.students, []);
  assert.equal(a.basis, 'none');
  assert.match(a.text, /No university is recorded/);
});

test('no actor at all reaches nobody', () => {
  const s = store();
  assert.deepEqual(audienceFor(s, { course: s.courses[0] }).students, []);
  assert.deepEqual(audienceFor(s, {}).students, []);
  assert.deepEqual(audienceFor({}, {}).students, []);
});

test('a lecturer cannot address a class at another university', () => {
  // Passing the other university's class explicitly is the most direct attempt there is.
  // The actor's own university bounds the result, so the class simply matches nobody.
  const s = store();
  const a = audienceFor(s, {
    actor: lecturerB,
    course: s.courses[0],      // uni-a's course
    targetClass: s.classes[0]  // uni-a's class
  });

  assert.deepEqual(a.students, [],
    'a lecturer at uni-b naming uni-a\'s class reaches nobody');
});

test('a super administrator addresses the work\'s university, not every university', () => {
  // A super administrator legitimately acts across universities, so the bound comes from the
  // work rather than from them. It still has to be *a* bound: the point of this case is that
  // acting across universities is not the same as addressing all of them at once.
  const s = store();
  const root = { id: 'root', role: 'SUPER_ADMIN', tenantId: null };

  const atA = audienceFor(s, { actor: root, course: s.courses[0], targetClass: s.classes[0] });
  assert.deepEqual(ids(atA), ['a-stu-1', 'a-stu-2']);

  const atB = audienceFor(s, { actor: root, course: s.courses[1], targetClass: s.classes[2] });
  assert.deepEqual(ids(atB), ['b-stu-1', 'b-stu-2']);

  // And never both at once.
  assert.ok(!ids(atA).some(id => ids(atB).includes(id)),
    'the two audiences do not overlap');
});

test('an explicit enrolment outranks the classes a course is set to', () => {
  // cohortFor prefers a real enrolment, and a student enrolled on a course without sitting in
  // one of its classes is still on the course. Filtering on classId alone missed them, which
  // is how the dashboard came to report a cohort that excluded people who had done the work.
  const s = store();
  s.enrolments = [
    { id: 'e1', courseId: 'a-crs-1', userId: 'a-stu-3', active: true }
  ];

  const a = audienceFor(s, { actor: lecturerA, course: s.courses[0] });
  assert.deepEqual(ids(a), ['a-stu-3'],
    'the enrolment is the real answer, and it is the only one recorded');
  assert.equal(a.basis, 'course');
});

test('notification rows are distinct even within one millisecond', () => {
  // Ids were `"notif-" + Date.now() + "-" + s.id`. Date.now() is identical for every row in
  // the loop, so two announcements to the same student in the same millisecond produced the
  // same id twice.
  const s = store();
  const a = audienceFor(s, { actor: lecturerA, targetClass: s.classes[0] });

  const first = notificationsFor(a, { title: 'One', body: 'b' });
  const second = notificationsFor(a, { title: 'Two', body: 'b' });

  const all = [...first, ...second].map(n => n.id);
  assert.equal(new Set(all).size, all.length, 'every id is distinct');

  for (const row of first) {
    assert.equal(row.readAt, null, 'a new notification is unread');
    assert.ok(row.tenantId, 'and records the university it belongs to');
    assert.equal(row.title, 'One');
  }
});

test('an empty audience produces no notifications', () => {
  const none = audienceFor(store(), {});
  assert.deepEqual(notificationsFor(none, { title: 'x', body: 'y' }), []);
});
