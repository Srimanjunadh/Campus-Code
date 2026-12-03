import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeSession, planWeekly, clashes, experimentStatus, decide } from '../lib/lab-sessions.mjs';

const H = 3_600_000;
const T0 = Date.parse('2026-12-07T09:00:00.000Z');
const exp1 = { id: 'e1', number: 1 };
const exp2 = { id: 'e2', number: 2 };
const alice = { id: 's1', classId: 'c1' };
const bob = { id: 's2', classId: 'c1' };

const regular = (experimentId, at, hours = 3) =>
  makeSession({ labId: 'lab-1', classId: 'c1', experimentId, startsAt: new Date(at), durationMinutes: hours * 60 }).session;

test('makeSession validates input', () => {
  assert.match(makeSession({ labId: 'l', classId: 'c', experimentId: 'e', startsAt: 'x', durationMinutes: 120 }).error, /valid date/);
  assert.match(makeSession({ labId: 'l', classId: 'c', experimentId: 'e', startsAt: T0, durationMinutes: 10 }).error, /between/);
  assert.match(makeSession({ labId: 'l', experimentId: 'e', startsAt: T0, durationMinutes: 120 }).error, /class/);
  assert.match(makeSession({ labId: 'l', experimentId: 'e', startsAt: T0, durationMinutes: 120, kind: 'MAKEUP' }).error, /students/);
  const s = regular('e1', T0, 2);
  assert.equal(Date.parse(s.endsAt) - Date.parse(s.startsAt), 2 * H);
});

test('planWeekly gives one experiment per week, skipping ones already scheduled', () => {
  const existing = [regular('e1', T0)];
  const { sessions } = planWeekly({ labId: 'lab-1', classId: 'c1', firstStart: T0 + 7 * 24 * H, durationMinutes: 180, experiments: [exp2, exp1, { id: 'e3', number: 3 }], existing });
  assert.deepEqual(sessions.map(s => s.experimentId), ['e2', 'e3']);
  assert.equal(Date.parse(sessions[1].startsAt) - Date.parse(sessions[0].startsAt), 7 * 24 * H);
  assert.match(planWeekly({ labId: 'lab-1', classId: 'c1', firstStart: T0, durationMinutes: 180, experiments: [exp1], existing }).error, /already/);
});

test('clashes finds overlapping sessions for the same class or students', () => {
  const a = regular('e1', T0);
  const b = regular('e2', T0 + 2 * H);
  const c = regular('e2', T0 + 3 * H);
  assert.deepEqual(clashes(b, [a, c]).map(s => s.id), [a.id, c.id]);
  assert.deepEqual(clashes(c, [a]), []);
  const m = makeSession({ labId: 'lab-1', experimentId: 'e1', startsAt: new Date(T0 + H), durationMinutes: 60, kind: 'MAKEUP', studentIds: ['s1'] }).session;
  const m2 = makeSession({ labId: 'lab-1', experimentId: 'e2', startsAt: new Date(T0 + H), durationMinutes: 60, kind: 'MAKEUP', studentIds: ['s1', 's9'] }).session;
  assert.deepEqual(clashes(m2, [m, a]).map(s => s.id), [m.id]);
});

test('only the experiment of the running session is open', () => {
  const sessions = [regular('e1', T0), regular('e2', T0 + 7 * 24 * H)];
  const now = T0 + H;
  const s1 = experimentStatus({ experiment: exp1, student: alice, sessions, approvals: [], submissions: [], now });
  const s2 = experimentStatus({ experiment: exp2, student: alice, sessions, approvals: [], submissions: [], now });
  assert.equal(s1.status, 'OPEN');
  assert.equal(s1.closesAt, sessions[0].endsAt);
  assert.equal(s2.status, 'LOCKED');
  assert.equal(s2.nextOpensAt, sessions[1].startsAt);
  const other = experimentStatus({ experiment: exp1, student: { id: 'x', classId: 'c2' }, sessions, approvals: [], submissions: [], now });
  assert.equal(other.status, 'LOCKED');
});

test('passing alone never completes; faculty decide Completed or Re-practice', () => {
  const sessions = [regular('e1', T0)];
  const submissions = [{ userId: 's1', experimentId: 'e1', submittedAt: new Date(T0 + H).toISOString() }];
  const after = T0 + 4 * H;
  assert.equal(experimentStatus({ experiment: exp1, student: alice, sessions, approvals: [], submissions, now: after }).status, 'AWAITING_REVIEW');
  assert.equal(experimentStatus({ experiment: exp1, student: bob, sessions, approvals: [], submissions, now: after }).status, 'LOCKED');

  const approvals = [];
  decide({ approvals, experimentId: 'e1', studentIds: ['s1'], decision: 'REPRACTICE', by: 'f1', now: new Date(after) });
  assert.equal(experimentStatus({ experiment: exp1, student: alice, sessions, approvals, submissions, now: after + H }).status, 'REPRACTICE');

  const makeup = makeSession({ labId: 'lab-1', experimentId: 'e1', startsAt: new Date(after + 2 * H), durationMinutes: 60, kind: 'MAKEUP', studentIds: ['s1'] }).session;
  const all = [...sessions, makeup];
  assert.equal(experimentStatus({ experiment: exp1, student: alice, sessions: all, approvals, submissions, now: after + 2.5 * H }).status, 'OPEN');
  assert.equal(experimentStatus({ experiment: exp1, student: bob, sessions: all, approvals, submissions, now: after + 2.5 * H }).status, 'LOCKED');
  submissions.push({ userId: 's1', experimentId: 'e1', submittedAt: new Date(after + 2.6 * H).toISOString() });
  assert.equal(experimentStatus({ experiment: exp1, student: alice, sessions: all, approvals, submissions, now: after + 4 * H }).status, 'AWAITING_REVIEW');

  decide({ approvals, experimentId: 'e1', studentIds: ['s1'], decision: 'COMPLETED', by: 'f1', now: new Date(after + 5 * H) });
  const done = experimentStatus({ experiment: exp1, student: alice, sessions: [...all, regular('e1', after + 6 * H)], approvals, submissions, now: after + 6.5 * H });
  assert.equal(done.status, 'COMPLETED');
  assert.equal(done.open, false);
});

test('decide validates and de-duplicates students', () => {
  const approvals = [];
  assert.match(decide({ approvals, experimentId: 'e1', studentIds: ['s1'], decision: 'PASS' }).error, /Completed or Re-practice/);
  assert.match(decide({ approvals, experimentId: 'e1', studentIds: [], decision: 'COMPLETED' }).error, /at least one/);
  assert.equal(decide({ approvals, experimentId: 'e1', studentIds: ['s1', 's1', 's2'], decision: 'COMPLETED', by: 'f' }).made.length, 2);
});
