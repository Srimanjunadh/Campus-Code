// The uploaded lab timetable: which batch (class) sits the lab in which weekly slot.
//
// Faculty upload it once as a CSV, one row per batch and weekly slot:
//
//   batch,day,start,end
//   CSE-A Batch 1,Mon,09:00,12:00
//   CSE-A Batch 2,Mon,09:00,12:00
//   CSE-A Batch 3,Mon,13:00,16:00
//
// From it the app makes every batch's lab sessions for the semester (one experiment per
// session, in syllabus order), so only the batches timetabled in a slot are working at that
// time. Exams can be placed at each batch's own slot the same way. Times are college time
// (India, UTC+05:30, no daylight saving).
import { makeSession, MIN_MINUTES, MAX_MINUTES } from './lab-sessions.mjs';

export const COLLEGE_UTC_OFFSET_MINUTES = 330;
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const DAY_NAMES = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

function parseDay(text) {
  const t = String(text || '').trim().toLowerCase().slice(0, 3);
  const i = DAY_NAMES.indexOf(t);
  // The college week is Monday to Saturday: no lab slots on Sunday.
  return i <= 0 ? null : i;
}

/** "09:00", "9:00", "1:30 PM" -> minutes after midnight, or null. */
export function parseTime(text) {
  const m = /^(\d{1,2})[:.](\d{2})\s*(am|pm)?$/i.exec(String(text || '').trim());
  if (!m) return null;
  let h = Number(m[1]);
  const min = Number(m[2]);
  const ampm = m[3]?.toLowerCase();
  if (ampm) {
    if (h < 1 || h > 12) return null;
    if (ampm === 'pm' && h !== 12) h += 12;
    if (ampm === 'am' && h === 12) h = 0;
  }
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

const hhmm = minutes => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

/**
 * Parse the CSV against the lab's batches. `classes` is [{ id, name }] for the classes
 * enrolled in the lab; a row names its batch by name or id. Returns { slots } or { errors }.
 */
export function parseTimetable(csv, classes) {
  const lines = String(csv || '').split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#'));
  if (lines.length && /^(batch|class|section)\s*,\s*day\b/i.test(lines[0])) lines.shift();
  if (!lines.length) return { errors: ['The timetable is empty. Add one row per batch: batch, day, start, end.'] };
  const byKey = new Map();
  for (const c of classes) {
    byKey.set(String(c.id).toLowerCase(), c);
    if (c.name) byKey.set(String(c.name).trim().toLowerCase(), c);
  }
  const errors = [];
  const slots = [];
  lines.forEach((line, i) => {
    const row = i + 1;
    const [batch, day, start, end] = line.split(',').map(s => s.trim());
    const cls = byKey.get(String(batch || '').toLowerCase());
    const d = parseDay(day);
    const s = parseTime(start);
    const e = parseTime(end);
    if (!cls) return errors.push(`Row ${row}: "${batch}" is not a batch of this lab.`);
    if (d === null) return errors.push(`Row ${row}: "${day}" is not a day (Mon to Sat).`);
    if (s === null || e === null) return errors.push(`Row ${row}: write times like 09:00 or 1:30 PM.`);
    const minutes = e - s;
    if (minutes < MIN_MINUTES || minutes > MAX_MINUTES) return errors.push(`Row ${row}: a lab slot lasts between ${MIN_MINUTES} and ${MAX_MINUTES} minutes.`);
    const clash = slots.find(x => x.classId === cls.id && x.day === d && x.startMinute < e && s < x.startMinute + x.minutes);
    if (clash) return errors.push(`Row ${row}: ${cls.name || cls.id} already has an overlapping slot on that day.`);
    slots.push({ classId: cls.id, className: cls.name || cls.id, day: d, startMinute: s, minutes });
  });
  return errors.length ? { errors } : { slots };
}

/** "YYYY-MM-DD" (college date) -> UTC ms of its midnight in college time, or NaN. */
function collegeMidnight(date) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date || ''));
  if (!m) return NaN;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) - COLLEGE_UTC_OFFSET_MINUTES * MINUTE;
}

const COLLEGE_TIME_FORMAT = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true
});

/** A moment as people at the college read it: "Mon, 7 Dec 2026, 9:00 am IST". */
export function collegeTime(at) {
  return `${COLLEGE_TIME_FORMAT.format(new Date(at))} IST`;
}

/** Today's date in college time, as YYYY-MM-DD. */
export function collegeToday(now = Date.now()) {
  return new Date(now + COLLEGE_UTC_OFFSET_MINUTES * MINUTE).toISOString().slice(0, 10);
}

/** The next start of this weekly slot at or after `fromMs`. */
export function nextOccurrence(slot, fromMs) {
  const local = new Date(fromMs + COLLEGE_UTC_OFFSET_MINUTES * MINUTE);
  const midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - COLLEGE_UTC_OFFSET_MINUTES * MINUTE;
  let at = midnight + ((slot.day - local.getUTCDay() + 7) % 7) * DAY + slot.startMinute * MINUTE;
  if (at < fromMs) at += 7 * DAY;
  return at;
}

/**
 * Every batch's sessions from `fromDate`: each batch takes its weekly slots in time order,
 * and each slot opens the next experiment that batch has no session for yet.
 */
export function planFromTimetable({ labId, slots, fromDate, experiments, existing = [], createdBy }) {
  const from = collegeMidnight(fromDate);
  if (Number.isNaN(from)) return { error: 'Choose the date the timetable starts from.' };
  const ordered = [...experiments].sort((a, b) => a.number - b.number);
  const sessions = [];
  const classIds = [...new Set(slots.map(s => s.classId))];
  for (const classId of classIds) {
    const done = new Set(existing.filter(s => s.kind === 'REGULAR' && s.classId === classId).map(s => s.experimentId));
    const todo = ordered.filter(e => !done.has(e.id));
    const mine = slots.filter(s => s.classId === classId);
    let cursor = from;
    for (const exp of todo) {
      // The soonest of this batch's weekly slots after the previous session.
      const [at, slot] = mine.map(s => [nextOccurrence(s, cursor), s]).sort((a, b) => a[0] - b[0])[0];
      const r = makeSession({ labId, classId, experimentId: exp.id, startsAt: new Date(at), durationMinutes: slot.minutes, createdBy });
      if (r.error) return r;
      sessions.push(r.session);
      cursor = at + slot.minutes * MINUTE;
    }
  }
  if (!sessions.length) return { error: 'Every experiment already has a session for these batches.' };
  return { sessions };
}

/** Slots grouped by when they run: [{ day, start, end, classIds }], Monday first. */
export function slotGroups(slots) {
  const groups = new Map();
  for (const s of slots) {
    const key = `${s.day}-${s.startMinute}-${s.minutes}`;
    if (!groups.has(key)) groups.set(key, { day: s.day, startMinute: s.startMinute, minutes: s.minutes, classIds: [] });
    groups.get(key).classIds.push(s.classId);
  }
  const weekOrder = d => (d + 6) % 7;
  return [...groups.values()]
    .sort((a, b) => weekOrder(a.day) - weekOrder(b.day) || a.startMinute - b.startMinute)
    .map(g => ({ day: DAY_NAMES[g.day][0].toUpperCase() + DAY_NAMES[g.day].slice(1), start: hhmm(g.startMinute), end: hhmm(g.startMinute + g.minutes), classIds: g.classIds }));
}

/** Each batch's exam at its first timetable slot on or after `fromDate`. */
export function examSlots({ slots, fromDate, durationMinutes }) {
  const from = collegeMidnight(fromDate);
  if (Number.isNaN(from)) return { error: 'Choose the date the exams start from.' };
  const out = [];
  for (const classId of [...new Set(slots.map(s => s.classId))]) {
    const [at, slot] = slots.filter(s => s.classId === classId).map(s => [nextOccurrence(s, from), s]).sort((a, b) => a[0] - b[0])[0];
    out.push({ classId, startsAt: new Date(at).toISOString(), durationMinutes: Number(durationMinutes) || Math.min(slot.minutes, MAX_MINUTES) });
  }
  return { slots: out };
}
