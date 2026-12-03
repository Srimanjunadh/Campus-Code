// After the lab sessions: practice, then the internal exam, then the external exam.
//
// - Practice unlocks per lab once every experiment has had its lab session for the student's
//   class (faculty can also open or close it by hand). Practice is done when the student has
//   passed every experiment in practice.
// - The internal exam opens at the time faculty set, for students who finished practice.
//   The external exam opens at its scheduled time for every student of the lab.
// - In an exam each student draws one experiment and gets their own test cases. The server
//   owns the clock, and proctoring events (tab switches, paste attempts) are recorded.
import { randomBytes } from 'node:crypto';

export const EXAM_KINDS = ['INTERNAL', 'EXTERNAL'];
export const PRACTICE_MODES = ['AUTO', 'OPEN', 'CLOSED'];
export const EVENT_TYPES = ['TAB_SWITCH', 'PASTE_ATTEMPT', 'FULLSCREEN_EXIT', 'COPY_ATTEMPT'];
const MINUTE = 60_000;
const newId = prefix => `${prefix}-${Date.now().toString(36)}-${randomBytes(4).toString('hex')}`;

/** Whether practice is open for this student, and how far they are. */
export function practiceState({ lab, experiments, sessions, student, submissions, now = Date.now() }) {
  const total = experiments.length;
  const mode = PRACTICE_MODES.includes(lab.practiceMode) ? lab.practiceMode : 'AUTO';
  const sessionsOver = total > 0 && experiments.every(e => (sessions || []).some(s =>
    s.experimentId === e.id && s.kind === 'REGULAR' && s.classId === student.classId && Date.parse(s.endsAt) <= now));
  const unlocked = mode === 'OPEN' ? total > 0 : mode === 'CLOSED' ? false : sessionsOver;
  const passedIds = new Set((submissions || [])
    .filter(s => s.userId === student.id && s.stage === 'PRACTICE' && Number(s.scorePct) === 100)
    .map(s => s.experimentId));
  const passed = experiments.filter(e => passedIds.has(e.id)).length;
  return { mode, unlocked, passed, total, done: unlocked && total > 0 && passed === total };
}

export function makeExam({ lab, kind, startsAt, durationMinutes, marks, partialMarks = true, createdBy }) {
  if (!EXAM_KINDS.includes(kind)) return { error: 'Choose internal or external.' };
  const start = new Date(startsAt);
  if (Number.isNaN(start.getTime())) return { error: 'The start time is not a valid date.' };
  const minutes = Number(durationMinutes);
  if (!Number.isInteger(minutes) || minutes < 30 || minutes > 240) return { error: 'An exam lasts between 30 and 240 minutes.' };
  const m = Number(marks);
  if (!Number.isFinite(m) || m <= 0 || m > 100) return { error: 'Marks must be between 1 and 100.' };
  return {
    exam: {
      id: newId('lex'), labId: lab.id, kind, startsAt: start.toISOString(),
      endsAt: new Date(start.getTime() + minutes * MINUTE).toISOString(), durationMinutes: minutes,
      marks: m, partialMarks: Boolean(partialMarks), createdBy: createdBy || null, createdAt: new Date().toISOString()
    }
  };
}

/** Where this exam stands for one student. */
export function examState(exam, { practiceDone, attempt, now = Date.now() }) {
  if (attempt?.status === 'SUBMITTED') return 'SUBMITTED';
  if (attempt && Date.parse(attempt.expiresAt) <= now) return 'SUBMITTED';
  if (attempt) return 'IN_PROGRESS';
  if (exam.kind === 'INTERNAL' && !practiceDone) return 'NOT_ELIGIBLE';
  if (now < Date.parse(exam.startsAt)) return 'UPCOMING';
  if (now >= Date.parse(exam.endsAt)) return 'MISSED';
  return 'OPEN';
}

function hash(text) {
  let h = 2166136261;
  for (const ch of String(text)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

/**
 * The experiment a student draws. Students are spread across experiments in turn, in the
 * order they start, so neighbours rarely share one; the order is fixed per exam.
 */
export function drawExperiment(exam, experiments, attempts) {
  if (!experiments.length) return null;
  const order = [...experiments].sort((a, b) => hash(`${exam.id}:${a.id}`) - hash(`${exam.id}:${b.id}`));
  const taken = (attempts || []).filter(a => a.examId === exam.id).length;
  return order[(taken + hash(exam.id)) % order.length];
}

export function startAttempt({ exam, student, experiments, attempts, now = Date.now() }) {
  const existing = (attempts || []).find(a => a.examId === exam.id && a.studentId === student.id);
  if (existing) return { attempt: existing };
  const exp = drawExperiment(exam, experiments, attempts);
  if (!exp) return { error: 'This lab has no experiments to examine.' };
  return {
    attempt: {
      id: newId('lxa'), examId: exam.id, labId: exam.labId, studentId: student.id, experimentId: exp.id,
      startedAt: new Date(now).toISOString(),
      // The exam window is the deadline: a student who starts late has less time, as in the hall.
      expiresAt: exam.endsAt,
      status: 'IN_PROGRESS', events: [], created: true
    }
  };
}

export function recordEvent(attempt, type, now = Date.now()) {
  if (!EVENT_TYPES.includes(type)) return false;
  attempt.events ||= [];
  if (attempt.events.length >= 200) return false;
  attempt.events.push({ type, at: new Date(now).toISOString() });
  return true;
}

/** The exam mark: the best run during the attempt, all-or-nothing unless partial marks are on. */
export function examMark(exam, submissions) {
  const best = Math.max(0, ...(submissions || []).map(s => Number(s.scorePct) || 0));
  const value = exam.partialMarks ? Math.round((best / 100) * exam.marks * 2) / 2 : (best === 100 ? exam.marks : 0);
  return { bestPct: best, mark: value, outOf: exam.marks };
}
