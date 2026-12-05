// The uploaded lab timetable: parsing, the sessions it makes, and slot-wise exams.
// Run: node --test scripts/test-timetable.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseTime, parseTimetable, planFromTimetable, slotGroups, examSlots, nextOccurrence, collegeToday } from '../lib/timetable.mjs';
import { makeExam, examOrderError, examIsFor } from '../lib/lab-exams.mjs';

const CLASSES = [{ id: 'cls-1', name: 'CSE-A Batch 1' }, { id: 'cls-2', name: 'CSE-A Batch 2' }];
const EXPS = [{ id: 'e1', number: 1 }, { id: 'e2', number: 2 }, { id: 'e3', number: 3 }];
const ist = iso => new Date(Date.parse(iso) - 330 * 60_000).toISOString();

test('times are read in 24-hour or AM/PM form', () => {
  assert.equal(parseTime('09:00'), 540);
  assert.equal(parseTime('1:30 PM'), 810);
  assert.equal(parseTime('12:15 am'), 15);
  assert.equal(parseTime('25:00'), null);
  assert.equal(parseTime('nine'), null);
});

test('rows are matched to the lab batches by name or id, and mistakes are named by row', () => {
  const ok = parseTimetable('batch,day,start,end\nCSE-A Batch 1,Mon,09:00,12:00\ncls-2,Tuesday,1:00 PM,4:00 PM', CLASSES);
  assert.deepEqual(ok.slots.map(s => [s.classId, s.day, s.startMinute, s.minutes]), [['cls-1', 1, 540, 180], ['cls-2', 2, 780, 180]]);
  const bad = parseTimetable('Batch 9,Mon,09:00,12:00\nCSE-A Batch 1,Funday,09:00,12:00\nCSE-A Batch 1,Mon,09:00,09:10', CLASSES);
  assert.equal(bad.errors.length, 3);
  assert.match(bad.errors[0], /Row 1/);
  assert.match(parseTimetable('CSE-A Batch 1,Mon,09:00,12:00\nCSE-A Batch 1,Mon,11:00,13:00', CLASSES).errors[0], /overlapping/);
  assert.ok(parseTimetable('', CLASSES).errors);
});

test('each batch gets one session per experiment, at its own weekly slots in college time', () => {
  const { slots } = parseTimetable('CSE-A Batch 1,Mon,09:00,12:00\nCSE-A Batch 1,Thu,14:00,16:00\nCSE-A Batch 2,Mon,13:00,16:00', CLASSES);
  // 2026-12-07 is a Monday.
  const { sessions } = planFromTimetable({ labId: 'lab-1', slots, fromDate: '2026-12-07', experiments: EXPS, existing: [{ kind: 'REGULAR', classId: 'cls-2', experimentId: 'e1' }] });
  const b1 = sessions.filter(s => s.classId === 'cls-1');
  assert.deepEqual(b1.map(s => [s.experimentId, s.startsAt]), [
    ['e1', ist('2026-12-07T09:00:00Z')], ['e2', ist('2026-12-10T14:00:00Z')], ['e3', ist('2026-12-14T09:00:00Z')]
  ]);
  assert.equal(Date.parse(b1[1].endsAt) - Date.parse(b1[1].startsAt), 120 * 60_000);
  const b2 = sessions.filter(s => s.classId === 'cls-2');
  assert.deepEqual(b2.map(s => [s.experimentId, s.startsAt]), [['e2', ist('2026-12-07T13:00:00Z')], ['e3', ist('2026-12-14T13:00:00Z')]], 'a batch skips experiments it already has');
  assert.match(planFromTimetable({ labId: 'lab-1', slots, fromDate: 'soon', experiments: EXPS }).error, /date/);
});

test('slots group the batches that sit at the same time, Monday first', () => {
  const { slots } = parseTimetable('CSE-A Batch 2,Tue,09:00,12:00\nCSE-A Batch 1,Mon,09:00,12:00\ncls-2,Mon,09:00,12:00', CLASSES);
  assert.deepEqual(slotGroups(slots), [{ day: 'Mon', start: '09:00', end: '12:00', classIds: ['cls-1', 'cls-2'] }, { day: 'Tue', start: '09:00', end: '12:00', classIds: ['cls-2'] }]);
});

test('a slot later today is today; one already started is next week', () => {
  const slot = { day: 1, startMinute: 540, minutes: 180 };
  assert.equal(new Date(nextOccurrence(slot, Date.parse(ist('2026-12-07T08:00:00Z')))).toISOString(), ist('2026-12-07T09:00:00Z'));
  assert.equal(new Date(nextOccurrence(slot, Date.parse(ist('2026-12-07T09:30:00Z')))).toISOString(), ist('2026-12-14T09:00:00Z'));
  assert.equal(collegeToday(Date.parse('2026-12-06T20:00:00Z')), '2026-12-07', 'college date is India time');
});

test('slot-wise exams: each batch at its own slot, and its order checked against its own sessions', () => {
  const { slots } = parseTimetable('CSE-A Batch 1,Mon,09:00,12:00\nCSE-A Batch 2,Tue,13:00,15:00', CLASSES);
  const placed = examSlots({ slots, fromDate: '2026-12-07' }).slots;
  assert.deepEqual(placed, [
    { classId: 'cls-1', startsAt: ist('2026-12-07T09:00:00Z'), durationMinutes: 180 },
    { classId: 'cls-2', startsAt: ist('2026-12-08T13:00:00Z'), durationMinutes: 120 }
  ]);
  const lab = { id: 'lab-1' };
  const sessions = [
    { kind: 'REGULAR', classId: 'cls-1', experimentId: 'e1', endsAt: '2026-12-01T00:00:00Z' },
    { kind: 'REGULAR', classId: 'cls-2', experimentId: 'e1', endsAt: '2026-12-20T00:00:00Z' }
  ];
  const b1 = makeExam({ lab, kind: 'INTERNAL', startsAt: placed[0].startsAt, durationMinutes: 180, marks: 20, classId: 'cls-1' }).exam;
  const b2 = makeExam({ lab, kind: 'INTERNAL', startsAt: placed[1].startsAt, durationMinutes: 120, marks: 20, classId: 'cls-2' }).exam;
  const ctx = { experiments: [{ id: 'e1' }], sessions, exams: [] };
  assert.equal(examOrderError(b1, ctx), null, 'batch 1 finished its sessions');
  assert.match(examOrderError(b2, ctx), /after the last lab session/, 'batch 2 has a session after its exam date');
  const ext = makeExam({ lab, kind: 'EXTERNAL', startsAt: '2026-12-10T00:00:00Z', durationMinutes: 60, marks: 50, classId: 'cls-2' }).exam;
  assert.match(examOrderError(ext, { ...ctx, exams: [b1] }), /internal exam first/, "another batch's internal exam does not count");
  assert.ok(examIsFor(b1, { classId: 'cls-1' }));
  assert.ok(!examIsFor(b1, { classId: 'cls-2' }));
  assert.ok(examIsFor({ classId: null }, { classId: 'cls-2' }), 'a lab-wide exam is for everyone');
});

test('the college week is Monday to Saturday: a Sunday row is refused', () => {
  const r = parseTimetable('CSE-A Batch 1,Sun,09:00,12:00\nCSE-A Batch 2,Sunday,09:00,12:00', CLASSES);
  assert.equal(r.errors.length, 2);
  assert.match(r.errors[0], /Row 1: "Sun" is not a day \(Mon to Sat\)/);
  assert.equal(parseTimetable('CSE-A Batch 1,Sat,09:00,12:00', CLASSES).slots[0].day, 6);
});

test('the 8-period example uploads as it is, one 3-period lab per batch, Monday to Saturday', async () => {
  const { exampleTimetable, PERIODS } = await import('../public/timetable-example.mjs');
  assert.equal(PERIODS.length, 8);
  const sections = ['A', 'B', 'C'].flatMap(s => [1, 2].map(b => ({ id: `cls-${s}${b}`, name: `CSE-${s} Batch ${b}` })));
  const csv = exampleTimetable(sections.map(c => c.name));
  assert.match(csv, /P1 09:00-09:50/);
  assert.match(csv, /P8 15:50-16:40/);
  const { slots, errors } = parseTimetable(csv, sections);
  assert.equal(errors, undefined);
  assert.equal(slots.length, 6, 'one row per batch');
  assert.ok(slots.every(s => s.day >= 1 && s.day <= 6), 'no Sundays');
  // Each lab is three periods: 09:00-11:40 (P1-P3) or 13:20-15:50 (P5-P7).
  assert.deepEqual([...new Set(slots.map(s => `${s.startMinute}+${s.minutes}`))].sort(), ['540+160', '800+150']);
  // More batches than the week has blocks still parses (they share blocks, which is allowed).
  const many = Array.from({ length: 14 }, (_, i) => ({ id: `c${i}`, name: `Batch ${i + 1}` }));
  assert.equal(parseTimetable(exampleTimetable(many.map(c => c.name)), many).slots.length, 14);
  // With no batches yet it still shows a readable example.
  assert.match(exampleTimetable([]), /CSE-A Batch 1,Mon,09:00,11:40/);
});

test('times in messages are India time, not UTC', async () => {
  const { collegeTime } = await import('../lib/timetable.mjs');
  assert.match(collegeTime('2026-12-07T03:30:00Z'), /7 Dec.*9:00 am IST/);
  assert.match(collegeTime(Date.parse('2026-12-07T18:45:00Z')), /8 Dec.*12:15 am IST/);
});
