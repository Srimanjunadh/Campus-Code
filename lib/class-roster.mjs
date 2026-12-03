// The classes a member of staff teaches, with every figure counted.
//
// GET /api/faculty/classes used to return a literal: two B.Tech cohorts, 184 and 60 students,
// three sections in Lab 402, Lab 405 and Lab 408 with average scores of 82.5, 74.2 and 79.1,
// pass rates of 93.5%, 88.8% and 90.2%, and a named student representative for each --
// "Arjun Sharma", "Rohit Mehta", "Aditya Joshi", "Sneha Rao". Nothing in it read the store.
// Every member of staff at every university was shown those same two classes, those rooms
// and those four people, none of whom exist.
//
// Two structural things this system does not have, which that literal implied it did:
//
//   * A class is not divided into sections. The `classes` collection IS the section level --
//     "CS Section A" is a class record. So the sections array was not an under-populated
//     field, it was a level of hierarchy that does not exist, and a screen built on it can
//     only ever be filled in by hand.
//   * A class record holds id, tenantId, departmentId, name, academicYear, semester,
//     maxCapacity and active. There is no degree, no year of study, no room, and no class
//     representative. Those four are named in `notRecorded` rather than guessed.
//
// What can be counted is counted: who is in the class, which of this person's subjects are
// taught to it, and how the submissions to those subjects' assessments for that class
// actually went.

import { classesTeachingCourse } from './enrolment.mjs';
import { submissionPct } from './grading-scale.mjs';
import { effectivePassMark } from './platform-settings.mjs';
import { tenantIdOf, actorTenantId } from './tenant-scope.mjs';

const NOT_RECORDED = ['degree', 'yearOfStudy', 'room', 'representative', 'sectionStructure'];

const isActive = r => r && r.active !== false;

/**
 * @param store     the data store
 * @param actor     the signed-in person, already normalised
 * @param courses   the courses this person is entitled to, already scoped by the caller
 */
export function classesForStaff(store = {}, actor = null, courses = []) {
  const bound = actorTenantId(actor);

  // Which classes are taught which of this person's subjects. The link lives on the
  // assessments set to a class, because no course record names a class.
  const subjectsByClass = new Map();
  for (const course of courses) {
    for (const classId of classesTeachingCourse(store, course.id)) {
      if (!subjectsByClass.has(classId)) subjectsByClass.set(classId, []);
      subjectsByClass.get(classId).push(course);
    }
  }

  const allClasses = (store.classes || []).filter(isActive);
  const students = (store.users || []).filter(u => u.role === 'STUDENT' && isActive(u));
  const assessments = store.assessments || [];
  const submissions = store.submissions || [];

  const rows = [];

  for (const cls of allClasses) {
    const subjects = subjectsByClass.get(cls.id);
    if (!subjects || !subjects.length) continue;

    // A platform administrator has no university of their own, so they are not re-bounded.
    // Everybody else sees only their own, whatever the assessments say.
    if (bound && tenantIdOf(cls) !== bound) continue;

    const roster = students.filter(u =>
      (u.classId ?? u.class_id) === cls.id
      && (!bound || tenantIdOf(u) === bound));

    // The assessments of those subjects that were set to this class, and the marks against
    // them. A submission with no score is not a zero: submissionPct returns null and it is
    // left out of the average rather than dragging it down.
    const subjectIds = new Set(subjects.map(c => c.id));
    const classAssessmentIds = new Set(
      assessments
        .filter(a => subjectIds.has(a.courseId) && (a.classId ?? a.class_id) === cls.id)
        .map(a => a.id)
    );

    const marks = submissions
      .filter(s => classAssessmentIds.has(s.assessmentId))
      .map(s => submissionPct(s))
      .filter(pct => Number.isFinite(pct));

    const passed = marks.filter(pct => pct >= effectivePassMark(store)).length;

    rows.push({
      id: cls.id,
      name: cls.name ?? null,
      academicYear: cls.academicYear ?? null,
      semester: cls.semester ?? null,
      departmentId: cls.departmentId ?? cls.department_id ?? null,
      tenantId: tenantIdOf(cls),
      maxCapacity: Number.isFinite(cls.maxCapacity) ? cls.maxCapacity : null,

      subjects: subjects.map(c => ({ id: c.id, code: c.code ?? null, title: c.title ?? null })),

      // Counted, so a class nobody is in reports 0 rather than a guess.
      studentCount: roster.length,
      // Null where nobody has been marked: an average of no marks is not a score of nought.
      averagePct: marks.length
        ? Math.round((marks.reduce((t, p) => t + p, 0) / marks.length) * 10) / 10
        : null,
      passPct: marks.length ? Math.round((passed / marks.length) * 1000) / 10 : null,
      gradedSubmissions: marks.length,
      figuresNote: marks.length
        ? `From ${marks.length} marked submission${marks.length === 1 ? '' : 's'}.`
        : 'Nothing has been marked for this class yet, so there is no average to show.',

      notRecorded: NOT_RECORDED
    });
  }

  rows.sort((a, b) => String(a.name ?? '').localeCompare(String(b.name ?? '')));
  return rows;
}

export { NOT_RECORDED };
