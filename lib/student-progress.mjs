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
 * How far through their assigned labs the student is.
 *
 * Measured as the labs they have submitted any work on, out of the labs assigned to them -
 * the only reading the records support. It is not a percentage of experiments completed,
 * because nothing records which experiment a submission belongs to, and saying "83%" when
 * the system cannot tell is exactly what this module exists to stop.
 */
export function labProgress(labs = [], submissions = [], { courseOfSubmission } = {}) {
  const touched = new Set();
  if (typeof courseOfSubmission === 'function') {
    for (const sub of submissions) {
      const id = courseOfSubmission(sub);
      if (id) touched.add(id);
    }
  }

  const started = labs.filter(l => touched.has(l.id) || touched.has(l.courseId)).length;
  if (!labs.length) {
    return { started: 0, total: 0, pct: null, hasData: false, text: 'No labs assigned to you yet' };
  }
  return {
    started, total: labs.length,
    pct: round1((started / labs.length) * 100),
    hasData: true,
    text: `${started} of ${labs.length} assigned lab${labs.length === 1 ? '' : 's'} has work submitted`
  };
}

/**
 * Everything the dashboard needs, with the student's own details rather than a fixed banner.
 */
export function studentSnapshot({ student = {}, submissions = [], labs = [], availableQuestionIds = [], courseOfSubmission, now = Date.now() } = {}) {
  return {
    who: {
      name: student.name || student.fullName || null,
      // The banner used to read "Roll No: 23BCSE104" for every student in the system.
      rollNumber: student.rollNumber || null,
      departmentName: student.departmentName || null,
      tenantName: student.tenantName || null,
      section: submissions.find(s => s.section)?.section || student.section || null
    },
    problems: problemsSolved(submissions, availableQuestionIds),
    testCases: testCasePassRate(submissions),
    streak: codingStreak(submissions, { now }),
    labs: labProgress(labs, submissions, { courseOfSubmission }),
    submissionCount: submissions.length
  };
}
