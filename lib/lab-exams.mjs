// After the lab sessions: the internal exam, then the external exam. Weekly coding
// challenges (lib/weekly-challenges.mjs) are the practice and do not gate either exam.
//
// - The internal exam is held after the syllabus is complete: it starts after every
//   experiment's last lab session. The external exam is held after the internal exam and
//   before the end semester exams (when faculty or the HOD have entered their start date).
// - Both open at their scheduled time for every student of the lab.
// - In an exam each student draws one experiment and gets their own test cases. The server
//   owns the clock, and proctoring events (tab switches, paste attempts) are recorded.
import { randomBytes } from 'node:crypto';
import { collegeTime } from './timetable.mjs';

export const EXAM_KINDS = ['INTERNAL', 'EXTERNAL'];
export const EVENT_TYPES = ['TAB_SWITCH', 'PASTE_ATTEMPT', 'FULLSCREEN_EXIT', 'COPY_ATTEMPT'];
const MINUTE = 60_000;
const newId = prefix => `${prefix}-${Date.now().toString(36)}-${randomBytes(4).toString('hex')}`;

export function makeExam({ lab, kind, startsAt, durationMinutes, marks, partialMarks = true, classId = null, createdBy }) {
  if (!EXAM_KINDS.includes(kind)) return { error: 'Choose internal or external.' };
  const start = new Date(startsAt);
  if (Number.isNaN(start.getTime())) return { error: 'The start time is not a valid date.' };
  const minutes = Number(durationMinutes);
  if (!Number.isInteger(minutes) || minutes < 30 || minutes > 240) return { error: 'An exam lasts between 30 and 240 minutes.' };
  const m = Number(marks);
  if (!Number.isFinite(m) || m <= 0 || m > 100) return { error: 'Marks must be between 1 and 100.' };
  return {
    exam: {
      // classId: the exam of one batch, at its own timetable slot. Null: every student of the lab.
      id: newId('lex'), labId: lab.id, classId: classId || null, kind, startsAt: start.toISOString(),
      endsAt: new Date(start.getTime() + minutes * MINUTE).toISOString(), durationMinutes: minutes,
      marks: m, partialMarks: Boolean(partialMarks), createdBy: createdBy || null, createdAt: new Date().toISOString()
    }
  };
}

/**
 * Whether a new exam fits the order: internal after the syllabus is complete, external
 * after the internal exam. Returns the problem in plain words, or null.
 */
export function examOrderError(exam, { experiments, sessions, exams, endSemesterStartsAt = null }) {
  const start = Date.parse(exam.startsAt);
  // A batch's exam follows that batch's own sessions and its own internal exam.
  const sameBatch = x => !exam.classId || !x.classId || x.classId === exam.classId;
  if (exam.kind === 'INTERNAL') {
    const ends = experiments.map(e => Math.max(0, ...(sessions || []).filter(s => s.experimentId === e.id && (!s.kind || s.kind === 'REGULAR') && sameBatch(s)).map(s => Date.parse(s.endsAt))));
    if (ends.some(t => !t)) return 'Schedule a lab session for every experiment first. The internal exam is held after the syllabus is complete.';
    const last = Math.max(...ends);
    if (start < last) return `The internal exam must start after the last lab session, which ends ${collegeTime(last)}.`;
    return null;
  }
  const internals = (exams || []).filter(x => x.kind === 'INTERNAL' && sameBatch(x));
  if (!internals.length) return 'Schedule the internal exam first. The external exam is held after it.';
  const end = Math.max(...internals.map(x => Date.parse(x.endsAt)));
  if (start < end) return `The external exam must start after the internal exam ends (${collegeTime(end)}).`;
  if (endSemesterStartsAt && Date.parse(exam.endsAt) > Date.parse(endSemesterStartsAt)) return `The external exam must finish before the end semester exams start (${endSemesterStartsAt}).`;
  return null;
}

/** Whether this student sits this exam: a batch exam is for that batch only. */
export const examIsFor = (exam, student) => !exam.classId || exam.classId === student.classId;

/** Where this exam stands for one student. */
export function examState(exam, { attempt, now = Date.now() }) {
  if (attempt?.status === 'SUBMITTED') return 'SUBMITTED';
  if (attempt && Date.parse(attempt.expiresAt) <= now) return 'SUBMITTED';
  if (attempt) return 'IN_PROGRESS';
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
