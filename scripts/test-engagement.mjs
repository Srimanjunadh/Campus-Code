// Unit tests for lib/engagement.mjs: streaks, badges, leaderboards and at-risk flags.
// Run: node --test scripts/test-engagement.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  campusDay, practiceDays, streaks, pointsOf, percentOf,
  badgeFacts, badgesOf, leaderboard, riskOf, atRiskStudents, BADGES
} from '../lib/engagement.mjs';

const sub = (userId, day, extra = {}) =>
  ({ userId, submittedAt: `${day}T10:00:00Z`, language: 'Python', ...extra });

test('a day is the calendar day where the students are, not in UTC', () => {
  // 19:00 UTC is already the next morning in India, so it counts as the next day.
  assert.equal(campusDay('2026-03-05T19:00:00Z'), '2026-03-06');
  assert.equal(campusDay('2026-03-05T17:00:00Z'), '2026-03-05');
  assert.equal(campusDay('not a date'), null);
});

test('practice days are unique and in order, however many submissions fall on one', () => {
  const days = practiceDays([
    sub('u1', '2026-03-03'), sub('u1', '2026-03-03'), sub('u1', '2026-03-01')
  ]);
  assert.deepEqual(days, ['2026-03-01', '2026-03-03']);
});

test('a streak counts consecutive days and survives a day that has not finished', () => {
  const now = new Date('2026-03-05T06:00:00Z');
  const run = streaks([sub('u1', '2026-03-03'), sub('u1', '2026-03-04'), sub('u1', '2026-03-05')], now);
  assert.deepEqual({ current: run.current, longest: run.longest, lastActiveOn: run.lastActiveOn },
    { current: 3, longest: 3, lastActiveOn: '2026-03-05' });

  const yesterday = streaks([sub('u1', '2026-03-03'), sub('u1', '2026-03-04')], now);
  assert.equal(yesterday.current, 2, 'a student who has not practised yet today has broken nothing');
});

test('a gap ends the current streak but not the longest', () => {
  const now = new Date('2026-03-10T06:00:00Z');
  const run = streaks([
    sub('u1', '2026-03-01'), sub('u1', '2026-03-02'), sub('u1', '2026-03-03'),
    sub('u1', '2026-03-09')
  ], now);
  assert.equal(run.longest, 3);
  assert.equal(run.current, 1, 'yesterday still counts, so the run is one day long');
  assert.equal(run.practiceDays, 4);
});

test('a student who has never practised has no streak', () => {
  assert.deepEqual(streaks([]), { current: 0, longest: 0, lastActiveOn: null, practiceDays: 0 });
});

test('a percentage is read from whichever field recorded it', () => {
  assert.equal(percentOf({ scorePct: 73 }), 73);
  assert.equal(percentOf({ score: 8, maxScore: 10 }), 80);
  assert.equal(percentOf({ passCount: 3, totalCount: 4 }), 75);
  assert.equal(percentOf({}), null);
});

test('points are one per submission plus the marks earned', () => {
  assert.equal(pointsOf([{ scorePct: 100 }]), 11);
  assert.equal(pointsOf([{ scorePct: 0 }]), 1, 'turning up still counts for something');
  assert.equal(pointsOf([{}]), 1, 'ungraded work counts as one');
  assert.equal(pointsOf([]), 0);
});

const store = () => ({
  users: [
    { id: 'u1', fullName: 'Arjun Sharma', rollNumber: 'CS2026-001', classId: 'cls-a', active: true },
    { id: 'u2', fullName: 'Priya Patel', rollNumber: 'CS2026-002', classId: 'cls-a', active: true },
    { id: 'u3', fullName: 'Quiet Student', rollNumber: 'CS2026-003', classId: 'cls-a', active: true }
  ],
  certificates: [{ userId: 'u1', courseId: 'crs-1' }],
  submissions: [
    sub('u1', '2026-03-01', { passCount: 5, totalCount: 5, score: 10, maxScore: 10 }),
    sub('u1', '2026-03-02', { passCount: 5, totalCount: 5, score: 10, maxScore: 10, language: 'Java' }),
    sub('u1', '2026-03-03', { passCount: 4, totalCount: 5, score: 8, maxScore: 10, language: 'C++' }),
    sub('u2', '2026-03-01', { passCount: 1, totalCount: 5, score: 2, maxScore: 10 }),
    sub('u2', '2026-03-01', { passCount: 1, totalCount: 5, score: 2, maxScore: 10 }),
    sub('u2', '2026-03-02', { passCount: 1, totalCount: 5, score: 3, maxScore: 10 })
  ]
});

const NOW = new Date('2026-03-03T12:00:00Z');

test('badge facts are counted from the submissions, not stored', () => {
  const facts = badgeFacts(store(), 'u1', NOW);
  assert.equal(facts.submissions, 3);
  assert.equal(facts.fullyPassed, 2);
  assert.equal(facts.perfectScores, 2);
  assert.equal(facts.languages, 3);
  assert.equal(facts.certificates, 1);
  assert.equal(facts.longestStreak, 3);
});

test('a withdrawn certificate earns no badge', () => {
  const s = store();
  s.certificates[0].revokedAt = '2026-04-01T00:00:00Z';
  assert.equal(badgeFacts(s, 'u1', NOW).certificates, 0);
});

test('badges are decided by the facts, and every badge is reported either way', () => {
  const { badges } = badgesOf(store(), 'u1', NOW);
  assert.equal(badges.length, BADGES.length);
  const earned = badges.filter(b => b.earned).map(b => b.id).sort();
  assert.deepEqual(earned, ['certified', 'first-steps', 'perfect-run', 'polyglot']);

  const none = badgesOf(store(), 'u3', NOW).badges.filter(b => b.earned);
  assert.deepEqual(none, [], 'a student who has done nothing has earned nothing');
});

test('the leaderboard ranks on points, and students on identical figures share a rank', () => {
  const s = store();
  const rows = leaderboard(s, { students: s.users, now: NOW });
  assert.deepEqual(rows.map(r => [r.rank, r.name, r.points]), [
    [1, 'Arjun Sharma', 31],
    [2, 'Priya Patel', 10],
    [3, 'Quiet Student', 0]
  ]);

  const tied = leaderboard({ submissions: [], certificates: [] }, { students: s.users, now: NOW });
  assert.deepEqual(tied.map(r => r.rank), [1, 1, 1], 'nobody is ahead when nobody has done anything');
  assert.deepEqual(tied.map(r => r.name), ['Arjun Sharma', 'Priya Patel', 'Quiet Student'],
    'a tie is ordered by name, so the board does not wobble between reads');
});

test('the leaderboard honours its limit', () => {
  const s = store();
  assert.equal(leaderboard(s, { students: s.users, limit: 2, now: NOW }).length, 2);
});

test('a student who has never handed anything in is at risk, with that as the reason', () => {
  const s = store();
  const risk = riskOf(s, s.users[2], { now: NOW });
  assert.equal(risk.atRisk, true);
  assert.deepEqual(risk.reasons, ['Has never handed anything in.']);
  assert.equal(risk.averagePct, null);
});

test('a long silence is flagged with the number of days in it', () => {
  const s = store();
  const risk = riskOf(s, s.users[0], { now: new Date('2026-04-01T12:00:00Z') });
  assert.equal(risk.atRisk, true);
  assert.match(risk.reasons[0], /Nothing handed in for 29 days\./);
});

test('a low average is flagged only once there is enough graded work', () => {
  const s = store();
  const risk = riskOf(s, s.users[1], { now: NOW });
  assert.equal(risk.atRisk, true);
  assert.equal(risk.averagePct, 23);
  assert.ok(risk.reasons.some(r => /Average of 23% across 3 graded pieces/.test(r)));
  assert.ok(risk.reasons.some(r => /Last 3 graded pieces all below the pass mark/.test(r)));

  const thin = { submissions: [sub('u9', '2026-03-02', { score: 1, maxScore: 10 })], certificates: [] };
  const quiet = riskOf(thin, { id: 'u9' }, { now: NOW });
  assert.equal(quiet.reasons.length, 0, 'one bad mark is not yet a pattern');
});

test('a student doing well is not flagged', () => {
  const s = store();
  assert.equal(riskOf(s, s.users[0], { now: NOW }).atRisk, false);
});

test('the list puts the students needing most attention first', () => {
  const s = store();
  const flagged = atRiskStudents(s, { students: s.users, now: NOW });
  assert.deepEqual(flagged.map(r => r.name), ['Priya Patel', 'Quiet Student']);
  assert.equal(flagged.length, 2, 'the student doing well is left out');
});
