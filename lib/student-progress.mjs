// What a student's dashboard can honestly tell them about themselves.
//
// The student dashboard showed every student the same person. The banner read "B.Tech CSE ·
// Year 3 · Sem V", "Roll No: 23BCSE104", "Section CSE-A" and "Department of Computer
// Science" whoever was signed in, and beside it a card reading "Cumulative GPA 9.18" and
// "Class Rank: Top 4% (3rd / 126)". The four stat cards read 83% laboratory completion,
// 48 / 60 problems solved, a 96.8% test case pass rate and a 7 day streak, each with a fixed
// sparkline. Not one of those numbers was read from the student's work.
//
// A fabricated growth figure on an administrator's screen is bad. A fabricated class rank on
// a student's screen is worse: they may believe it, tell their family, and make decisions on
// it. So the rule here is the strictest in the codebase - every figure is computed from that
// student's own submissions, and anything that cannot be is simply not shown.
//
// Two things are deliberately absent. There is no grade point average, because this system
// has no grading scheme to average and inventing one would put a number on a transcript that
// no registrar agreed to. There is no class rank, because ranking a student against their
// cohort on this little work would be both unreliable and unkind, and nobody asked for it.

const asTime = value => {
  if (value instanceof Date) return Number.isFinite(value.getTime()) ? value.getTime() : null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string' || !value.trim()) return null;
  const at = Date.parse(value);
  return Number.isFinite(at) ? at : null;
};

const dayKey = at => new Date(at).toISOString().slice(0, 10);
const round1 = n => Math.round(n * 10) / 10;

export const SOLVED_MARK = 100;

/**
 * Was this submission a solve?
 *
 * Every test case passing, and nothing less. A partial solution is real progress and is
 * counted in the pass rate below, but calling it solved would tell a student they had
 * finished something they had not.
 */
export function isSolved(submission) {
  const s = submission || {};
  if (Number.isFinite(s.passCount) && Number.isFinite(s.totalCount) && s.totalCount > 0) {
    return s.passCount === s.totalCount;
  }
  if (Number.isFinite(s.score) && Number.isFinite(s.maxScore) && s.maxScore > 0) {
    return (s.score / s.maxScore) * 100 >= SOLVED_MARK;
  }
  return false;
}

/**
 * Distinct problems solved, out of the ones the student has actually been set.
 *
 * The denominator is what is available to them, not a round number. "48 / 60" was both
 * numbers invented; a student with four questions on their course should see "/ 4".
 */
export function problemsSolved(submissions = [], availableQuestionIds = []) {
  const available = new Set(availableQuestionIds);
  const attempted = new Set();
  const solved = new Set();

  for (const sub of submissions) {
    if (!sub?.questionId) continue;
    attempted.add(sub.questionId);
    if (isSolved(sub)) solved.add(sub.questionId);
  }

  return {
    solved: solved.size,
    attempted: attempted.size,
    available: available.size,
    hasData: attempted.size > 0,
    text: available.size
      ? `${solved.size} of ${available.size} problems set for you`
      : (attempted.size ? `${solved.size} of ${attempted.size} attempted` : 'Nothing attempted yet')
  };
}

/**
 * The share of test cases the student's submissions passed.
 *
 * Over every submission, not their best attempt, because the point of the figure is how
 * often their code does what it should.
 */
export function testCasePassRate(submissions = []) {
  let passed = 0, total = 0, counted = 0;
  for (const sub of submissions) {
    if (!Number.isFinite(sub?.passCount) || !Number.isFinite(sub?.totalCount) || sub.totalCount <= 0) continue;
    passed += Math.min(sub.passCount, sub.totalCount);
    total += sub.totalCount;
    counted++;
  }

  if (!total) {
    return { pct: null, passed: 0, total: 0, submissions: 0, hasData: false, text: 'No test results yet' };
  }
  return {
    pct: round1((passed / total) * 100),
    passed, total, submissions: counted, hasData: true,
    text: `${passed} of ${total} test cases across ${counted} submission${counted === 1 ? '' : 's'}`
  };
}

/**
 * Consecutive days up to today on which the student submitted something.
 *
 * A streak that has already been broken is reported as zero with the last active day named,
 * rather than quietly showing the length of some streak that ended in March.
 */
export function codingStreak(submissions = [], { now = Date.now(), dateField = 'submittedAt' } = {}) {
  const at = asTime(now) ?? Date.now();
  const days = new Set();
  for (const sub of submissions) {
    const when = asTime(sub?.[dateField]);
    if (when !== null && when <= at) days.add(dayKey(when));
  }

  if (!days.size) return { days: 0, hasData: false, lastActive: null, text: 'No submissions yet' };

  const today = dayKey(at);
  const yesterday = dayKey(at - 86400_000);
  const lastActive = [...days].sort().pop();

  // A streak counts back from today, or from yesterday if today is simply not over yet.
  let cursor = days.has(today) ? at : (days.has(yesterday) ? at - 86400_000 : null);
  if (cursor === null) {
    return {
      days: 0, hasData: true, lastActive,
      text: `No current streak. Last submission was ${lastActive}.`
    };
  }

  let count = 0;
  while (days.has(dayKey(cursor))) { count++; cursor -= 86400_000; }
  return { days: count, hasData: true, lastActive, text: `${count} day${count === 1 ? '' : 's'} in a row` };
}

/**
 * Which labs are assigned to this student.
 *
 * A lab names the classes it is taught to in `enrolledClasses`. Where it names none, it
 * belongs to the whole department and everybody in that department has it. A lab that names
 * classes and not this student's is somebody else's lab, and counting it against them would
 * guarantee they could never finish it.
 */
export function labsAssignedTo(student = {}, labs = []) {
  const classId = student.classId ?? student.class_id ?? null;
  const deptId = student.departmentId ?? student.department_id ?? null;

  return labs.filter(lab => {
    const classes = Array.isArray(lab?.enrolledClasses) ? lab.enrolledClasses.filter(Boolean) : [];
    if (classes.length) return classId !== null && classes.includes(classId);
    const labDept = lab?.departmentId ?? lab?.department_id ?? null;
    return labDept !== null && labDept === deptId;
  });
}

/**
 * How far through their assigned labs the student is.
 *
 * This was measured through courses, and could only ever report zero. A lab carries no
 * courseId -- it has a code like CS101L, a department and a list of classes -- so the set of
 * course ids a submission resolved to and the set of lab ids never intersected on any
 * possible data. "0 of 5 assigned labs has work submitted" was not a measurement that
 * happened to be nothing; it was a figure structurally incapable of being anything else,
 * which is worse than an invented one because it survives inspection.
 *
 * The link that does exist is the experiment. An experiment belongs to a lab by `labId`, and
 * a submission names the experiment it was made against by `experimentId`. So progress is
 * counted over experiments, which is also the finer and more useful figure: a student part
 * way through one lab can see that, where "labs started" could only ever tell them 1 of 5.
 *
 * Where the labs have no experiments set yet there is genuinely nothing to measure, and this
 * says so -- but that is a state the data can leave, which the old one never could.
 */
export function labProgress(labs = [], experiments = [], submissions = []) {
  if (!labs.length) {
    return {
      started: 0, totalLabs: 0, experimentsAttempted: 0, experimentsPassed: 0, totalExperiments: 0,
      pct: null, hasData: false, text: 'No labs assigned to you yet'
    };
  }

  const labIds = new Set(labs.map(l => l.id));
  const mine = experiments.filter(e => labIds.has(e?.labId));
  const labOf = new Map(mine.map(e => [e.id, e.labId]));

  const attempted = new Set();
  const passed = new Set();
  for (const sub of submissions) {
    const expId = sub?.experimentId;
    if (!expId || !labOf.has(expId)) continue;
    attempted.add(expId);
    if (isSolved(sub)) passed.add(expId);
  }

  const started = new Set([...attempted].map(id => labOf.get(id))).size;

  if (!mine.length) {
    return {
      started: 0, totalLabs: labs.length,
      experimentsAttempted: 0, experimentsPassed: 0, totalExperiments: 0,
      pct: null, hasData: false,
      text: `${labs.length} lab${labs.length === 1 ? '' : 's'} assigned, with no experiments set yet`
    };
  }

  return {
    started, totalLabs: labs.length,
    experimentsAttempted: attempted.size,
    experimentsPassed: passed.size,
    totalExperiments: mine.length,
    pct: round1((passed.size / mine.length) * 100),
    hasData: attempted.size > 0,
    text: `${passed.size} of ${mine.length} lab experiment${mine.length === 1 ? '' : 's'} complete`
      + (started ? `, across ${started} of ${labs.length} labs` : '')
  };
}

/**
 * The questions this student has actually been set.
 *
 * The denominator behind "N of M problems set for you". It used to be every question on
 * every course in the student's department, which for one student meant 17 when 11 had been
 * published to her -- the other six were on assessments for another section, or not
 * published at all, so the dashboard was asking her to finish work nobody had given her.
 *
 * Set for her means: on a published assessment that targets her class, or on one that names
 * no class and so belongs to the whole course; or an experiment in one of her labs. A draft
 * assessment is not set for anybody yet. A closed one still was -- the window has passed,
 * but it was set, and leaving it out would shrink the denominator as term goes on and make
 * her look better for running out of time.
 */
export function assignedQuestionIds({
  student = {}, assessments = [], courses = [], labs = [], experiments = []
} = {}) {
  const classId = student.classId ?? student.class_id ?? null;
  const deptId = student.departmentId ?? student.department_id ?? null;
  const theirCourseIds = new Set(courses
    .filter(c => (c?.departmentId ?? c?.department_id) === deptId)
    .map(c => c.id));

  const ids = new Set();

  for (const asm of assessments) {
    if (!asm || asm.published === false) continue;
    const asmClass = asm.classId ?? asm.class_id ?? null;
    const targetsMe = asmClass !== null && asmClass !== ''
      ? asmClass === classId
      : theirCourseIds.has(asm.courseId);
    if (!targetsMe) continue;
    for (const qid of (Array.isArray(asm.questionIds) ? asm.questionIds : [])) {
      if (qid) ids.add(qid);
    }
  }

  const myLabIds = new Set(labsAssignedTo(student, labs).map(l => l.id));
  for (const exp of experiments) {
    if (exp && exp.questionId && myLabIds.has(exp.labId)) ids.add(exp.questionId);
  }

  return [...ids];
}

/**
 * Everything the dashboard needs, with the student's own details rather than a fixed banner.
 */
export function studentSnapshot({
  student = {}, submissions = [], labs = [], experiments = [], assessments = [], courses = [],
  availableQuestionIds = null, now = Date.now()
} = {}) {
  // A caller may pass the denominator in, but by default it is worked out here from the
  // records, so one rule decides what "set for you" means rather than each caller deciding.
  const assigned = availableQuestionIds
    ?? assignedQuestionIds({ student, assessments, courses, labs, experiments });
  const myLabs = labsAssignedTo(student, labs);
  return {
    who: {
      name: student.name || student.fullName || null,
      // The banner used to read "Roll No: 23BCSE104" for every student in the system.
      rollNumber: student.rollNumber || null,
      departmentName: student.departmentName || null,
      tenantName: student.tenantName || null,
      section: submissions.find(s => s.section)?.section || student.section || null
    },
    problems: problemsSolved(submissions, assigned),
    testCases: testCasePassRate(submissions),
    streak: codingStreak(submissions, { now }),
    labs: labProgress(myLabs, experiments, submissions),
    submissionCount: submissions.length
  };
}
