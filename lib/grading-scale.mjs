// The pass mark, the grade bands, and how a submission becomes a percentage.
//
// These three rules were written out twice: once in lib/exam-rules.mjs, which decides whether
// a certificate may be issued, and once in lib/department-report.mjs, which tells a head of
// department how their department is doing. Both said 50, and both worked a percentage out the
// same way, so nothing was visibly wrong -- but nothing held them together either. Changing the
// pass mark in one place would have left the other reporting a pass rate against a line the
// certificates were no longer issued at, and no test would have failed.
//
// One copy, imported by both. If the pass mark moves, every screen and every certificate moves
// with it.

export const PASS_MARK = 50;

export const GRADES = [
  [90, 'Distinction'],
  [75, 'First class'],
  [60, 'Second class'],
  [PASS_MARK, 'Pass']
];

/**
 * One submission as a percentage.
 *
 * Three ways a submission can carry a mark, tried in order of how directly it states one:
 * an explicit percentage; a score out of a maximum; or how many test cases passed.
 *
 * Returns null when the submission carries nothing to work a percentage out of, so an
 * ungraded attempt cannot quietly count as a zero and drag an average down. A submission
 * with a score but no maximum is not graded: there is nothing to be a percentage *of*.
 */
export function submissionPct(submission) {
  const s = submission || {};
  if (Number.isFinite(s.scorePct)) return s.scorePct;
  if (Number.isFinite(s.score) && Number.isFinite(s.maxScore) && s.maxScore > 0) {
    return (s.score / s.maxScore) * 100;
  }
  if (Number.isFinite(s.score) && Number.isFinite(s.totalCount) && Number.isFinite(s.passCount) && s.totalCount > 0) {
    return (s.passCount / s.totalCount) * 100;
  }
  return null;
}

/**
 * The grade band a percentage falls in, or null below the pass mark.
 *
 * Deliberately null rather than 'Fail': the bands name what was earned, and nothing was.
 */
export function gradeFor(pct, { passMark = PASS_MARK } = {}) {
  if (!Number.isFinite(pct) || pct < passMark) return null;
  return (GRADES.find(([floor]) => pct >= floor) || [0, null])[1];
}
