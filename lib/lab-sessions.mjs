// Timetabled lab sessions and what each one unlocks.
//
// Rules (from the lab workflow spec):
// - Every experiment is listed for students, but only the one scheduled for a session that
//   is running right now is open; everything else is locked.
// - A make-up session opens one experiment for named students only (absentees, re-practice).
// - After a student submits, the experiment waits for faculty: only faculty mark it
//   Completed or Re-practice. Passing tests alone never completes it.
import { randomBytes } from 'node:crypto';

export const MIN_MINUTES = 30;
export const MAX_MINUTES = 240;
const MINUTE = 60_000;
const newId = prefix => `${prefix}-${Date.now().toString(36)}-${randomBytes(4).toString('hex')}`;

/** One session, or an error string. */
export function makeSession({ labId, classId, experimentId, startsAt, durationMinutes, kind = 'REGULAR', studentIds = [], createdBy }) {
  const start = new Date(startsAt);
  const minutes = Number(durationMinutes);
  if (!labId || !experimentId) return { error: 'Choose the lab and the experiment.' };
  if (Number.isNaN(start.getTime())) return { error: 'The start time is not a valid date.' };
  if (!Number.isFinite(minutes) || minutes < MIN_MINUTES || minutes > MAX_MINUTES) {
    return { error: `A session lasts between ${MIN_MINUTES} and ${MAX_MINUTES} minutes.` };
  }
  if (kind === 'REGULAR' && !classId) return { error: 'Choose the class.' };
  if (kind === 'MAKEUP' && !(Array.isArray(studentIds) && studentIds.length)) return { error: 'Choose the students for the make-up session.' };
  if (!['REGULAR', 'MAKEUP'].includes(kind)) return { error: 'Unknown session type.' };
  return {
    session: {
      id: newId('ses'),
      labId,
      classId: classId || null,
      experimentId,
      kind,
      studentIds: kind === 'MAKEUP' ? [...new Set(studentIds)] : [],
      startsAt: start.toISOString(),
      endsAt: new Date(start.getTime() + minutes * MINUTE).toISOString(),
      createdBy: createdBy || null,
      createdAt: new Date().toISOString()
    }
  };
}

/**
 * Weekly timetable: session k (k = 0..) on firstStart + k weeks opens the k-th experiment
 * that this class has no session for yet, in experiment order. One experiment per session.
 */
export function planWeekly({ labId, classId, firstStart, durationMinutes, experiments, existing = [], createdBy }) {
  const scheduled = new Set(existing.filter(s => s.kind === 'REGULAR' && s.classId === classId).map(s => s.experimentId));
  const todo = [...experiments].sort((a, b) => a.number - b.number).filter(e => !scheduled.has(e.id));
  if (!todo.length) return { error: 'Every experiment already has a session for this class.' };
  const first = new Date(firstStart);
  const sessions = [];
  for (const [k, exp] of todo.entries()) {
    const at = new Date(first.getTime() + k * 7 * 24 * 60 * MINUTE);
    const r = makeSession({ labId, classId, experimentId: exp.id, startsAt: at, durationMinutes, createdBy });
    if (r.error) return r;
    sessions.push(r.session);
  }
  return { sessions };
}

/** Two sessions for the same class (or a shared student) must not overlap. */
export function clashes(session, others) {
  const s0 = Date.parse(session.startsAt);
  const s1 = Date.parse(session.endsAt);
  return others.filter(o => {
    if (o.id === session.id) return false;
    const sameGroup = (session.classId && o.classId === session.classId && o.kind === 'REGULAR' && session.kind === 'REGULAR')
      || o.studentIds?.some(id => session.studentIds?.includes(id));
    return sameGroup && Date.parse(o.startsAt) < s1 && s0 < Date.parse(o.endsAt);
  });
}

const isFor = (s, student) => s.kind === 'MAKEUP' ? s.studentIds.includes(student.id) : s.classId === student.classId;
const running = (s, now) => Date.parse(s.startsAt) <= now && now < Date.parse(s.endsAt);

/** The latest faculty decision for this student and experiment, if any. */
export function latestDecision(approvals, experimentId, studentId) {
  let best = null;
  for (const a of approvals || []) {
    if (a.experimentId === experimentId && a.studentId === studentId && (!best || a.decidedAt > best.decidedAt)) best = a;
  }
  return best;
}

/**
 * Status of one experiment for one student:
 * OPEN | LOCKED | AWAITING_REVIEW | COMPLETED | REPRACTICE
 * with the session that is open now (if any) and when the next one starts.
 */
export function experimentStatus({ experiment, student, sessions, approvals, submissions, now = Date.now() }) {
  const t = typeof now === 'number' ? now : now.getTime();
  const mine = (sessions || []).filter(s => s.experimentId === experiment.id && isFor(s, student));
  const openSession = mine.find(s => running(s, t)) || null;
  const next = mine.filter(s => Date.parse(s.startsAt) > t).sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))[0] || null;
  const decision = latestDecision(approvals, experiment.id, student.id);
  const submittedAfter = since => (submissions || []).some(s => s.userId === student.id && s.experimentId === experiment.id && (!since || (s.submittedAt || s.createdAt || '') > since));

  let status;
  if (decision?.decision === 'COMPLETED') status = 'COMPLETED';
  else if (decision?.decision === 'REPRACTICE') status = openSession ? 'OPEN' : (submittedAfter(decision.decidedAt) ? 'AWAITING_REVIEW' : 'REPRACTICE');
  else if (openSession) status = 'OPEN';
  else if (submittedAfter(null)) status = 'AWAITING_REVIEW';
  else status = 'LOCKED';

  // A completed experiment never reopens, even if a session for it is still running.
  const open = status === 'OPEN';
  return {
    status,
    open,
    closesAt: open ? openSession.endsAt : null,
    nextOpensAt: next ? next.startsAt : null,
    decision: decision ? { decision: decision.decision, decidedAt: decision.decidedAt, note: decision.note || '' } : null
  };
}

/** Record faculty decisions for several students at once. */
export function decide({ approvals, experimentId, studentIds, decision, by, note = '', now = new Date() }) {
  if (!['COMPLETED', 'REPRACTICE'].includes(decision)) return { error: 'Choose Completed or Re-practice.' };
  if (!Array.isArray(studentIds) || !studentIds.length) return { error: 'Choose at least one student.' };
  const made = [...new Set(studentIds)].map(studentId => ({
    id: newId('apr'), experimentId, studentId, decision, decidedBy: by, decidedAt: now.toISOString(), note: String(note).slice(0, 500)
  }));
  approvals.push(...made);
  return { made };
}

/**
 * Students who missed an experiment: their class's regular session for it has ended, they
 * made no run in a lab session, and no make-up session for them is planned or done.
 * Returns { [experimentId]: [studentId] } for experiments with someone missing.
 */
export function missedStudents({ experiments, sessions, students, submissions, now = Date.now() }) {
  const out = {};
  for (const e of experiments) {
    const ended = (sessions || []).filter(s => s.experimentId === e.id && s.kind === 'REGULAR' && Date.parse(s.endsAt) <= now);
    if (!ended.length) continue;
    const classes = new Set(ended.map(s => s.classId));
    const madeUp = new Set((sessions || []).filter(s => s.experimentId === e.id && s.kind === 'MAKEUP').flatMap(s => s.studentIds));
    const worked = new Set((submissions || []).filter(s => s.experimentId === e.id && (!s.stage || s.stage === 'LAB')).map(s => s.userId));
    const ids = students.filter(st => classes.has(st.classId) && !worked.has(st.id) && !madeUp.has(st.id)).map(st => st.id);
    if (ids.length) out[e.id] = ids;
  }
  return out;
}
