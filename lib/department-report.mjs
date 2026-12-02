// What a head of department's report actually says about their department.
//
// GET /api/reports/department returned a literal. Every head of department, in every
// department, at every college, was shown the same thing: "Computer Science & Engineering",
// an average of 81.4%, 126 active enrolments, a 92.2% pass rate, two sections called CS
// Section A and CS Section B with 64 and 62 students, and three topics at 91%, 82% and 76%.
// None of it was read from anything. A head of Civil Engineering reviewing their department
// was reading numbers about a department that does not exist.
//
// Everything here is counted from the records that belong to the department asked about, and
// where a department has no graded work the report says so rather than producing a figure.
//
// The pass mark and the way a submission's percentage is worked out are deliberately the same
// as lib/exam-rules.mjs uses for certificates. A department report that disagreed with the
// certificates issued under it would be worse than no report.

export const PASS_MARK = 50;

/**
 * One submission as a percentage, by the same rule the certificate logic uses.
 *
 * Returns null when the submission carries nothing to work a percentage out of, so an
 * ungraded attempt cannot quietly count as a zero and drag an average down.
 */
export function submissionPct(submission) {
  const s = submission || {};
  if (Number.isFinite(s.scorePct)) return s.scorePct;
  if (Number.isFinite(s.score) && Number.isFinite(s.maxScore) && s.maxScore > 0) return (s.score / s.maxScore) * 100;
  if (Number.isFinite(s.score) && Number.isFinite(s.totalCount) && Number.isFinite(s.passCount) && s.totalCount > 0) {
    return (s.passCount / s.totalCount) * 100;
  }
  return null;
}

const round1 = n => Math.round(n * 10) / 10;

/**
 * An average and a pass rate over a set of submissions, or a statement that there is none.
 *
 * `graded` and `ungraded` are both reported. "An average of 81.4%" over two graded
 * submissions out of ninety is a very different claim from the same number over all ninety,
 * and the screen should be able to say which it is.
 */
export function scoreSummary(submissions = [], { passMark = PASS_MARK } = {}) {
  const pcts = [];
  let ungraded = 0;
  for (const sub of submissions) {
    const pct = submissionPct(sub);
    if (pct === null) ungraded++;
    else pcts.push(pct);
  }

  if (!pcts.length) {
    return {
      graded: 0, ungraded, total: submissions.length,
      averagePct: null, passRatePct: null, passed: 0, passMark,
      hasData: false,
      text: submissions.length
        ? `${submissions.length} submission${submissions.length === 1 ? '' : 's'}, none of them graded yet`
        : 'No submissions yet'
    };
  }

  const passed = pcts.filter(p => p >= passMark).length;
  const averagePct = round1(pcts.reduce((t, p) => t + p, 0) / pcts.length);
  return {
    graded: pcts.length, ungraded, total: submissions.length,
    averagePct,
    passRatePct: round1((passed / pcts.length) * 100),
    passed, passMark,
    hasData: true,
    text: `${pcts.length} graded submission${pcts.length === 1 ? '' : 's'}`
      + (ungraded ? `, ${ungraded} still ungraded` : '')
  };
}

/**
 * Which records belong to a department.
 *
 * A course belongs to it by departmentId, a question and an assessment through their course,
 * and a submission through the course it was made on.
 *
 * Scoped by course rather than by submitter, deliberately. A student from another department
 * taking one of this department's courses was taught and marked by this department, so that
 * work belongs in its report; and a student of this department sitting somebody else's
 * elective did work this department neither set nor marked, so it does not. Scoping by
 * submitter instead would both claim work the department never touched and lose work it did.
 *
 * `students` is still the department's own enrolled students, which is a different population
 * from the people who submitted - so the report reports both, and never divides one by the
 * other as though they were the same group.
 */
export function scopeToDepartment(store = {}, departmentId) {
  const sameDept = thing => (thing?.departmentId ?? thing?.department_id) === departmentId;

  const courses = (store.courses || []).filter(sameDept);
  const courseIds = new Set(courses.map(c => c.id));

  // Active only, matching what the head of department's own overview counts. The two screens
  // previously disagreed -- the overview filtered on active and this did not -- so a head of
  // department saw 26 students on one page and 28 on another and had no way to tell which
  // was right. `active !== false` rather than `active === true`, because a record that has
  // never been deactivated does not carry the field at all.
  const isActive = u => u.active !== false;
  const students = (store.users || []).filter(u => u.role === 'STUDENT' && sameDept(u) && isActive(u));
  // Split, because the head of department's overview counts lecturers against a teaching
  // quota while this report counts everyone attached to the department. Both were labelled
  // "Faculty" and differed by one, which looks like a bug whichever number you trust.
  const lecturers = (store.users || []).filter(u => u.role === 'FACULTY' && sameDept(u) && isActive(u));
  const heads = (store.users || []).filter(u => u.role === 'HOD' && sameDept(u) && isActive(u));
  const faculty = [...lecturers, ...heads];
  const studentIds = new Set(students.map(u => u.id));

  const questions = (store.questions || []).filter(q => courseIds.has(q.courseId));
  const questionIds = new Set(questions.map(q => q.id));

  const assessments = (store.assessments || []).filter(a => courseIds.has(a.courseId));
  const assessmentIds = new Set(assessments.map(a => a.id));

  const submissions = (store.submissions || []).filter(s =>
    assessmentIds.has(s.assessmentId) || questionIds.has(s.questionId));

  const classes = (store.classes || []).filter(sameDept);

  return { courses, courseIds, students, studentIds, faculty, lecturers, heads, questions, questionIds, assessments, assessmentIds, submissions, classes };
}

/**
 * How the department is doing per topic, from the topic on each question.
 *
 * Only topics with graded work appear. The old version listed three topics at 91%, 82% and
 * 76% whether or not anybody had ever answered a question on them.
 */
export function topicBreakdown(submissions = [], questions = [], { passMark = PASS_MARK } = {}) {
  const topicOf = new Map(questions.map(q => [q.id, q.topic || 'Untopiced']));
  const byTopic = new Map();

  for (const sub of submissions) {
    const topic = topicOf.get(sub.questionId);
    if (!topic) continue;
    if (!byTopic.has(topic)) byTopic.set(topic, []);
    byTopic.get(topic).push(sub);
  }

  return [...byTopic.entries()]
    .map(([topic, subs]) => ({ topic, ...scoreSummary(subs, { passMark }) }))
    .filter(t => t.hasData)
    .sort((a, b) => a.averagePct - b.averagePct || a.topic.localeCompare(b.topic));
}

/**
 * Per course, so a head of department can see which course is struggling.
 */
export function courseBreakdown(scope, { passMark = PASS_MARK } = {}) {
  const questionCourse = new Map((scope.questions || []).map(q => [q.id, q.courseId]));
  const assessmentCourse = new Map((scope.assessments || []).map(a => [a.id, a.courseId]));

  // One submission belongs to exactly one course. Matching on "its assessment OR its
  // question" counted a submission twice whenever the two pointed at different courses, so
  // the per-course rows added up to more graded work than the department actually had. The
  // assessment wins, because that is what the student was actually sitting.
  const courseOf = sub => assessmentCourse.get(sub.assessmentId) ?? questionCourse.get(sub.questionId) ?? null;

  return (scope.courses || []).map(course => {
    const theirs = (scope.submissions || []).filter(s => courseOf(s) === course.id);
    const studentsWithWork = new Set(theirs.map(s => s.userId));

    return {
      id: course.id,
      code: course.code,
      title: course.title,
      enrolled: Number.isFinite(course.enrolledStudents) ? course.enrolledStudents : null,
      studentsWhoSubmitted: studentsWithWork.size,
      ...scoreSummary(theirs, { passMark })
    };
  }).sort((a, b) => {
    if (a.hasData !== b.hasData) return a.hasData ? -1 : 1;
    return (a.averagePct ?? 0) - (b.averagePct ?? 0);
  });
}

/**
 * The whole report for one department.
 *
 * `department` is null when the id names nothing, so a caller returns a 404 rather than an
 * empty report that reads as "your department has no students".
 */
export function departmentReport(store = {}, departmentId, { passMark = PASS_MARK } = {}) {
  const department = (store.departments || []).find(d => d.id === departmentId);
  if (!department) return null;

  const scope = scopeToDepartment(store, departmentId);
  const overall = scoreSummary(scope.submissions, { passMark });
  const active = new Set(scope.submissions.map(s => s.userId));

  return {
    department: {
      id: department.id,
      name: department.name,
      code: department.code,
      tenantId: department.tenantId,
      // Departments as stored carry only a tenantId; the name is added by the listing route.
      // Without this the report heading said the department was at "null".
      tenantName: department.tenantName
        || (store.tenants || []).find(t => t.id === department.tenantId)?.name
        || null
    },
    counts: {
      students: scope.students.length,
      lecturers: scope.lecturers.length,
      heads: scope.heads.length,
      faculty: scope.faculty.length,
      courses: scope.courses.length,
      assessments: scope.assessments.length,
      questions: scope.questions.length,
      submissions: scope.submissions.length,
      studentsWhoSubmitted: active.size
    },
    overall,
    courses: courseBreakdown(scope, { passMark }),
    topics: topicBreakdown(scope.submissions, scope.questions, { passMark }),
    passMark,
    // Said once, in the report itself, so a screen cannot present a thin sample as a finding.
    caveat: overall.hasData
      ? `Worked out from ${overall.graded} graded submission${overall.graded === 1 ? '' : 's'} by ${active.size} student${active.size === 1 ? '' : 's'}, on this department's own courses. The department has ${scope.students.length} student${scope.students.length === 1 ? '' : 's'} enrolled.`
      : 'There is no graded work in this department yet, so there is nothing to average.'
  };
}
