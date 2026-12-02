// Who is actually on a course.
//
// Nothing in this system recorded that. The courses screen and the department report both
// wanted a figure for "enrolled", and both ended up using the whole department: every one of
// the ten Computer Science courses reported the same 26 students. Course completion was then
// worked out against it, so "CS101 is 23% complete" really meant "23% of the department has
// submitted something on CS101" -- which is not what the label says, and understates every
// course that only part of the department takes. An invented number is easy to spot. A
// measured number against the wrong denominator is not, which makes it the worse of the two.
//
// There are three possible bases for a cohort, and this module is explicit about which one
// any figure rests on, because they do not deserve equal confidence:
//
//   'enrolment'  Somebody enrolled these students on this course. This is the real answer.
//   'class'      Nobody enrolled anyone, but the course's own assessments were set to
//                particular classes, so those classes are evidently taught it. That is real
//                information already in the records, not a guess.
//   'none'       Neither. The course has no cohort, and the figure is null.
//
// The department is deliberately not a fourth basis. Falling back to it is what produced the
// wrong denominator in the first place; a count of the department is a fact about the
// department, and a screen that wants to say that should say that.

import { isActive } from './people.mjs';

const deptOf = thing => (thing || {}).departmentId ?? (thing || {}).department_id ?? null;

/**
 * The classes a course is evidently taught to, from the assessments set on it.
 *
 * An assessment naming a class is a record of that class sitting that course's work. An
 * assessment naming no class tells us nothing about classes, so it is skipped rather than
 * read as "all of them".
 */
export function classesTeachingCourse(store = {}, courseId) {
  const classes = new Set();
  for (const asm of (store.assessments || [])) {
    if (!asm || asm.courseId !== courseId) continue;
    const classId = asm.classId ?? asm.class_id ?? null;
    if (classId) classes.add(classId);
  }
  return classes;
}

/**
 * Explicit enrolments on a course, as student records.
 *
 * A withdrawn enrolment is `active: false` and does not count, by the same rule as a
 * person's own record.
 */
export function enrolledOn(store = {}, courseId) {
  const userIds = new Set();
  for (const row of (store.enrolments || [])) {
    if (!row || row.courseId !== courseId || !isActive(row)) continue;
    if (row.userId) userIds.add(row.userId);
  }
  if (!userIds.size) return null;

  return (store.users || []).filter(u => u.role === 'STUDENT' && isActive(u) && userIds.has(u.id));
}

/**
 * The cohort of a course, and what that figure rests on.
 *
 * Returns { students, count, basis, text }. `count` is null where there is no cohort to
 * count, so a caller cannot divide by it without noticing.
 */
export function cohortFor(store = {}, course = {}) {
  const courseId = course.id;

  const enrolled = enrolledOn(store, courseId);
  if (enrolled) {
    return {
      students: enrolled, count: enrolled.length, basis: 'enrolment',
      text: `${enrolled.length} student${enrolled.length === 1 ? '' : 's'} enrolled`
    };
  }

  const classes = classesTeachingCourse(store, courseId);
  if (classes.size) {
    const students = (store.users || []).filter(u =>
      u.role === 'STUDENT' && isActive(u) && u.classId && classes.has(u.classId));
    return {
      students, count: students.length, basis: 'class',
      text: `${students.length} student${students.length === 1 ? '' : 's'} in the `
        + `${classes.size} class${classes.size === 1 ? '' : 'es'} this course is set to`
    };
  }

  return {
    students: [], count: null, basis: 'none',
    text: 'Nobody is enrolled on this course yet'
  };
}

/**
 * How far through a course its cohort is: the share of them who have submitted anything.
 *
 * Against the cohort, never against the department. Where there is no cohort the figure is
 * null and says why, because "0%" would read as a course nobody is working on rather than a
 * course nobody has been put on.
 */
export function courseCompletion(cohort = {}, submissions = []) {
  const cohortIds = new Set((cohort.students || []).map(u => u.id));
  // Counted within the cohort. A submission from somebody not on the course is real work and
  // belongs in the course's marks, but it cannot be part of how far the cohort has got.
  const whoSubmitted = new Set(
    submissions.map(s => s && s.userId).filter(id => id && cohortIds.has(id))
  );

  if (!cohortIds.size) {
    return {
      studentsWhoSubmitted: 0, cohort: cohort.count ?? null, pct: null, basis: cohort.basis,
      text: cohort.basis === 'none'
        ? 'Nobody is enrolled, so there is nothing to be part way through'
        : 'No students on this course yet'
    };
  }

  const pct = Math.round((whoSubmitted.size / cohortIds.size) * 100);
  return {
    studentsWhoSubmitted: whoSubmitted.size,
    cohort: cohortIds.size,
    pct,
    basis: cohort.basis,
    text: `${whoSubmitted.size} of ${cohortIds.size} ${cohort.basis === 'enrolment'
      ? 'enrolled students'
      : 'students in the classes this course is set to'} have submitted work`
  };
}

/**
 * Enrolments derived from the classes a course's assessments were set to.
 *
 * Used once, to give the existing records an explicit cohort rather than leaving every course
 * resting on the weaker 'class' basis forever. It derives nothing it cannot see: a course
 * whose assessments name no class gets no enrolments, and stays honestly empty.
 */
export function deriveEnrolments(store = {}, { now = new Date().toISOString() } = {}) {
  const rows = [];
  const already = new Set((store.enrolments || []).map(r => `${r.courseId}:${r.userId}`));

  for (const course of (store.courses || [])) {
    const classes = classesTeachingCourse(store, course.id);
    if (!classes.size) continue;

    for (const student of (store.users || [])) {
      if (student.role !== 'STUDENT' || !isActive(student)) continue;
      if (!student.classId || !classes.has(student.classId)) continue;
      // A class can only be taught a course by the department that owns it.
      if (deptOf(student) !== deptOf(course)) continue;

      const key = `${course.id}:${student.id}`;
      if (already.has(key)) continue;
      already.add(key);

      rows.push({
        id: `enr-${course.id}-${student.id}`,
        tenantId: course.tenantId ?? student.tenantId ?? null,
        courseId: course.id,
        userId: student.id,
        classId: student.classId,
        enrolledAt: now,
        source: 'DERIVED_FROM_ASSESSMENTS',
        active: true
      });
    }
  }

  return rows;
}
