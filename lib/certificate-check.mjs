// Whether a certificate's grade is borne out by the work it was issued for.
//
// This came out of a sweep for figures that were written rather than measured. Certificates
// turned out to be the worst case in the system, and the one I had not thought to check.
//
// Every one of the ten certificates on record carries a grade that disagrees with the holder's
// own submissions. Two of them -- 60.5% and 58% -- belong to students with no graded work at
// all, so there is nothing those percentages could be a percentage of. And the grades use a
// scale that exists nowhere else in the code: "Ineligible (< 70%)" against a pass mark of 50,
// and "Honors" and "Distinction (85%)" where the system's own ladder puts 85% in First class.
//
// Newly issued certificates have been computed from the holder's submissions for a while, so
// this is about the ones already on record. It matters more than the dashboards it sits
// beside, for two reasons. The verification page is public and takes no session, because an
// employer reading a CV has no account here -- so a stored grade is asserted to a stranger as
// fact. And a certificate is the one thing here a person carries away and relies on.
//
// So this does not rewrite them. A certificate that has been issued is a document somebody may
// be holding, and quietly changing what it says would be its own kind of dishonesty. Instead
// the grade is restated: what the certificate says, what the work on record comes to, and
// whether those agree. Where they do not, the screen and the public page say so.

import { PASS_MARK, gradeFor } from './grading-scale.mjs';
import { certificateStanding } from './exam-rules.mjs';

// Stored percentages are rounded to a tenth; the computed one is rounded to a whole number.
// A gap inside that is arithmetic, not disagreement.
const ROUNDING_SLACK = 1;

/**
 * Restate a certificate's grade against the holder's actual work.
 *
 * Returns { status, asIssued, fromWork, note }. `status` is one of:
 *
 *   'confirmed'    the work comes to the same grade, within rounding.
 *   'differs'      there is graded work, and it comes to something else.
 *   'unsupported'  there is no graded work, so the grade rests on nothing.
 *   'unknown'      the certificate names no course, so there is nothing to check against.
 */
export function substantiate(store = {}, cert = {}, { passMark = PASS_MARK } = {}) {
  const storedPct = Number.isFinite(cert.completionScorePct) ? cert.completionScorePct : null;
  const asIssued = {
    pct: storedPct,
    grade: cert.grade || null,
    // The band the stored percentage falls in on this system's ladder, which is not
    // necessarily the band the certificate prints.
    bandNow: storedPct === null ? null : gradeFor(storedPct, { passMark })
  };

  if (!cert.courseId) {
    return {
      status: 'unknown', asIssued, fromWork: null,
      note: 'This certificate names no course, so there is nothing to check it against.'
    };
  }

  const standing = certificateStanding(store, {
    userId: cert.userId, courseId: cert.courseId, passMark
  });

  const fromWork = {
    pct: standing.attempts ? standing.pct : null,
    grade: standing.grade,
    attempts: standing.attempts,
    eligible: standing.eligible
  };

  if (!standing.attempts) {
    return {
      status: 'unsupported', asIssued, fromWork,
      note: storedPct === null
        ? 'There is no graded work on this course for this student.'
        : `This certificate records ${storedPct}%, but there is no graded work on this course `
          + `for this student, so there is nothing that percentage is a percentage of.`
    };
  }

  const sameBand = asIssued.bandNow !== null && asIssued.bandNow === fromWork.grade;
  const closeEnough = storedPct !== null && Math.abs(storedPct - fromWork.pct) <= ROUNDING_SLACK;

  if (sameBand && closeEnough) {
    return {
      status: 'confirmed', asIssued, fromWork,
      note: `Borne out by ${standing.attempts} graded submission`
        + `${standing.attempts === 1 ? '' : 's'} on this course.`
    };
  }

  return {
    status: 'differs', asIssued, fromWork,
    note: `This certificate records ${storedPct === null ? 'no percentage' : storedPct + '%'}`
      + `${cert.grade ? ` and the grade "${cert.grade}"` : ''}. The `
      + `${standing.attempts} graded submission${standing.attempts === 1 ? '' : 's'} on record `
      + `${standing.attempts === 1 ? 'comes' : 'come'} to ${fromWork.pct}%`
      + `${fromWork.grade ? `, which is ${fromWork.grade} on this system's scale` : ''}.`
  };
}

/** Is this a grade a public page should assert without qualification? */
export function safeToAssert(check) {
  return !!check && check.status === 'confirmed';
}

/**
 * The same over a list, with a count of each status, so a screen can lead with the problem
 * rather than making somebody read ten rows to find it.
 */
export function substantiateAll(store = {}, certs = [], options = {}) {
  const checked = certs.map(cert => ({ cert, check: substantiate(store, cert, options) }));
  const counts = { confirmed: 0, differs: 0, unsupported: 0, unknown: 0 };
  for (const { check } of checked) counts[check.status]++;

  const problems = counts.differs + counts.unsupported;
  return {
    checked, counts,
    allConfirmed: problems === 0,
    text: !certs.length ? 'No certificates issued yet'
      : problems === 0 ? `All ${certs.length} borne out by the work on record`
      : `${problems} of ${certs.length} do not match the work on record`
  };
}
