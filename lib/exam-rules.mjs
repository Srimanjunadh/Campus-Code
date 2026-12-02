// The rules an exam has to obey, in one place, so every grading path obeys the same ones.
//
// Before this, each path decided for itself: an unknown assessment id quietly fell back to
// the first assessment in the list, a closed or unpublished exam accepted submissions, a
// student of one campus could submit to another's exam, attempt limits were ignored, and a
// correct answer with a trailing newline was marked wrong because outputs were compared
// character for character.

// Compare what a program printed with what was expected, the way a human marking it would.
// Line endings, trailing spaces on a line and blank lines at the end are not mistakes.
export function normaliseOutput(text) {
  return String(text ?? '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map(line => line.replace(/[ \t]+$/, ''))
    .join('\n')
    .replace(/\n+$/, '');
}

export function outputMatches(actual, expected) {
  return normaliseOutput(actual) === normaliseOutput(expected);
}

// Whether this user may submit to this assessment right now. Returns { ok } or
// { ok: false, status, error } with a message the student can act on.
export function checkAttempt(store, { user, assessment, question, now = new Date() }) {
  if (!assessment) return { ok: false, status: 404, error: 'Assessment not found.' };
  if (!question) return { ok: false, status: 404, error: 'Question not found.' };

  const privileged = user.role === 'SUPER_ADMIN';
  const tenantId = user.tenant_id ?? user.tenantId ?? null;

  // An exam belongs to one campus. Nobody else sees it, let alone submits to it.
  if (!privileged && assessment.tenantId && assessment.tenantId !== tenantId) {
    return { ok: false, status: 403, error: 'This assessment belongs to another campus.' };
  }

  // The question has to be part of this assessment, so a submission cannot be graded
  // against an easier question than the one that was set.
  const listed = assessment.questionIds;
  if (Array.isArray(listed) && listed.length && !listed.includes(question.id)) {
    return { ok: false, status: 400, error: 'That question is not part of this assessment.' };
  }

  if (user.role === 'STUDENT') {
    if (assessment.published === false) {
      return { ok: false, status: 403, error: 'This assessment has not been published yet.' };
    }

    const at = now.getTime();
    const opens = assessment.startsAt ? Date.parse(assessment.startsAt) : NaN;
    const closes = assessment.endsAt ? Date.parse(assessment.endsAt) : NaN;
    if (Number.isFinite(opens) && at < opens) {
      return { ok: false, status: 403, error: `This assessment opens at ${assessment.startsAt}.` };
    }
    if (Number.isFinite(closes) && at > closes) {
      return { ok: false, status: 403, error: 'This assessment has closed.' };
    }

    const allowed = Number.isFinite(assessment.attemptsAllowed) ? assessment.attemptsAllowed : null;
    if (allowed !== null) {
      const used = (store.submissions || []).filter(s =>
        s.userId === user.id && s.assessmentId === assessment.id && s.questionId === question.id).length;
      if (used >= allowed) {
        return { ok: false, status: 403, error: `You have used all ${allowed} attempts for this question.` };
      }
    }
  }

  return { ok: true };
}

// The clock belongs to the server. The deadline is fixed when the attempt starts and is
// never sent back for the browser to keep, so a reloaded page, a changed system clock or
// a patched script cannot buy more time. An attempt can never run past the assessment's
// own closing time either.
export function attemptDeadline(assessment, startedAt) {
  const started = Date.parse(startedAt);
  if (!Number.isFinite(started)) return null;
  const minutes = Number.isFinite(assessment.durationMinutes) ? assessment.durationMinutes : null;
  const byDuration = minutes === null ? null : started + minutes * 60_000;
  const byWindow = assessment.endsAt ? Date.parse(assessment.endsAt) : NaN;
  const ends = [byDuration, Number.isFinite(byWindow) ? byWindow : null].filter(n => n !== null);
  return ends.length ? new Date(Math.min(...ends)).toISOString() : null;
}

export function remainingSeconds(attempt, now = new Date()) {
  if (!attempt || !attempt.expiresAt) return null;
  const left = Date.parse(attempt.expiresAt) - now.getTime();
  return Math.max(0, Math.floor(left / 1000));
}

// Whether an attempt that has already started may still be submitted to.
export function checkClock(attempt, now = new Date()) {
  if (!attempt) return { ok: true };
  if (attempt.status === 'SUBMITTED') {
    return { ok: false, status: 403, error: 'You have already handed this assessment in.' };
  }
  if (attempt.expiresAt && Date.parse(attempt.expiresAt) < now.getTime()) {
    return { ok: false, status: 403, error: 'Your time for this assessment has run out.' };
  }
  return { ok: true };
}

// A mark can never exceed what the question is worth, and never be negative.
export function clampScore(value, maxScore) {
  const score = Number(value);
  if (!Number.isFinite(score)) return null;
  const ceiling = Number.isFinite(maxScore) && maxScore > 0 ? maxScore : score;
  return Math.min(Math.max(score, 0), ceiling);
}

const GRADES = [
  [90, 'Distinction'],
  [75, 'First class'],
  [60, 'Second class'],
  [50, 'Pass']
];

// What a student has actually earned on a course, worked out from their graded
// submissions. The pass mark is 50% of the course's work, which is also the line the
// dashboards use.
export function certificateStanding(store, { userId, courseId, passMark = 50 }) {
  const questionIds = new Set((store.questions || []).filter(q => q.courseId === courseId).map(q => q.id));
  const assessmentIds = new Set((store.assessments || []).filter(a => a.courseId === courseId).map(a => a.id));

  const mine = (store.submissions || []).filter(s => s.userId === userId &&
    (assessmentIds.has(s.assessmentId) || questionIds.has(s.questionId)));

  const scored = mine.map(s => {
    if (Number.isFinite(s.scorePct)) return s.scorePct;
    if (Number.isFinite(s.score) && Number.isFinite(s.maxScore) && s.maxScore > 0) return (s.score / s.maxScore) * 100;
    if (Number.isFinite(s.score) && Number.isFinite(s.totalCount) && Number.isFinite(s.passCount) && s.totalCount > 0) {
      return (s.passCount / s.totalCount) * 100;
    }
    return null;
  }).filter(pct => pct !== null);

  if (!scored.length) {
    return { eligible: false, pct: 0, grade: null, attempts: 0, reason: 'No graded work on this course yet.' };
  }

  const pct = Math.round(scored.reduce((sum, n) => sum + n, 0) / scored.length);
  const grade = (GRADES.find(([floor]) => pct >= floor) || [0, null])[1];
  if (pct < passMark) {
    return { eligible: false, pct, grade: null, attempts: scored.length, reason: `A course average of ${passMark}% is required; this one is ${pct}%.` };
  }
  return { eligible: true, pct, grade, attempts: scored.length, reason: null };
}
