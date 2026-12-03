// Counts that the dashboards show, worked out from the records rather than stored.
//
// The seed data carried hand-written numbers: a class said it had 64 students while 11
// users pointed at it, and the campus said 1240 while 27 existed. Those numbers are what
// the faculty and admin screens display, so they showed figures nobody could reconcile.
//
// Everything here is derived from users, courses, departments and submissions, which are
// the records that actually exist. Each pass is a single walk over those arrays, so it is
// cheap enough to run after every write.
//
// One definition is worth stating plainly: this product has no course enrolment of its
// own. A course belongs to a department, and a student belongs to a department, so a
// course's enrolment is taken to be the active students of its department. If per-course
// enrolment is ever modelled, this is the one place to change.

const isActive = u => u.active !== false;
const countBy = (list, test) => list.reduce((n, item) => n + (test(item) ? 1 : 0), 0);

export function recount(store) {
  const users = store.users || [];
  const courses = store.courses || [];
  const classes = store.classes || [];
  const departments = store.departments || [];
  const tenants = store.tenants || [];
  const assessments = store.assessments || [];
  const submissions = store.submissions || [];

  const students = users.filter(u => u.role === 'STUDENT' && isActive(u));
  const faculty = users.filter(u => (u.role === 'FACULTY' || u.role === 'HOD') && isActive(u));

  const changes = [];
  const set = (record, field, value) => {
    if (record[field] !== value) {
      changes.push(`${field} ${record[field]} -> ${value}`);
      record[field] = value;
    }
  };

  // A class holds the students who point at it.
  for (const klass of classes) {
    set(klass, 'studentCount', countBy(students, s => s.classId === klass.id));
  }

  // A department holds its own people and its own courses.
  for (const dept of departments) {
    const mine = u => u.departmentId === dept.id && (!dept.tenantId || u.tenantId === dept.tenantId);
    set(dept, 'studentCount', countBy(students, mine));
    set(dept, 'facultyCount', countBy(faculty, mine));
    set(dept, 'coursesCount', countBy(courses, c => c.departmentId === dept.id && isActive(c)));
  }

  // A campus holds its departments and everyone in them.
  for (const tenant of tenants) {
    set(tenant, 'studentsCount', countBy(students, u => u.tenantId === tenant.id));
    set(tenant, 'facultyCount', countBy(faculty, u => u.tenantId === tenant.id));
    set(tenant, 'departmentsCount', countBy(departments, d => d.tenantId === tenant.id && isActive(d)));
  }

  // A course's enrolment is its department's active students (see the note above).
  for (const course of courses) {
    set(course, 'enrolledStudents', countBy(students, s => s.departmentId === course.departmentId && s.tenantId === course.tenantId));
  }

  // An assessment's figures come from the submissions made against it.
  for (const assessment of assessments) {
    const mine = submissions.filter(s => s.assessmentId === assessment.id);
    const evaluated = mine.filter(s => s.status === 'EVALUATED' && Number.isFinite(s.score) && s.maxScore > 0);
    set(assessment, 'submissionsCount', mine.length);
    set(assessment, 'evaluatedCount', evaluated.length);
    set(assessment, 'averageScore', evaluated.length
      ? Math.round(evaluated.reduce((sum, s) => sum + (s.score / s.maxScore) * 100, 0) / evaluated.length)
      : 0);
  }

  return { changed: changes.length, students: students.length, faculty: faculty.length };
}
