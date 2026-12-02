// Unit tests for lib/contests.mjs: states, the clock, ICPC scoring, the freeze, and what
// a contest refuses to be saved as.
// Run: node --test scripts/test-contests.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  stateOf, isOpen, clockOf, standings, standingsVersion, myProgress,
  validateContest, visibleContests, contestSubmissions,
  PENALTY_MINUTES, DEFAULT_FREEZE_MINUTES
} from '../lib/contests.mjs';

const START = Date.parse('2026-12-02T10:00:00.000Z');
const at = minutes => new Date(START + minutes * 60000).toISOString();
const now = minutes => START + minutes * 60000;

const CONTEST = {
  id: 'ct-1',
  title: 'Week 1 Sprint',
  tenantId: 't1',
  startsAt: at(0),
  endsAt: at(120),
  freezeMinutes: 15,
  questionIds: ['q-a', 'q-b', 'q-c'],
  entrants: [{ userId: 'u1' }, { userId: 'u2' }, { userId: 'u3' }]
};

const USERS = [
  { id: 'u1', fullName: 'Priya Patel', rollNumber: 'CS-002' },
  { id: 'u2', fullName: 'Arjun Sharma', rollNumber: 'CS-001' },
  { id: 'u3', fullName: 'Zara Khan', rollNumber: 'CS-003' }
];

const sub = (userId, questionId, minute, status) => ({
  id: `s-${userId}-${questionId}-${minute}`,
  userId, questionId, submittedAt: at(minute), status,
  scorePct: status === 'Accepted' ? 100 : 0
});

test('a contest says what it is doing without anyone having to update it', () => {
  assert.equal(stateOf({ ...CONTEST, published: false }, now(30)), 'DRAFT');
  assert.equal(stateOf(CONTEST, now(-5)), 'UPCOMING');
  assert.equal(stateOf(CONTEST, now(30)), 'RUNNING');
  assert.equal(stateOf(CONTEST, now(110)), 'FROZEN', 'the last fifteen minutes');
  assert.equal(stateOf(CONTEST, now(120)), 'ENDED', 'the end minute is over, not still running');
  assert.equal(stateOf(CONTEST, now(500)), 'ENDED');

  assert.equal(isOpen(CONTEST, now(110)), true, 'a frozen contest still takes answers');
  assert.equal(isOpen(CONTEST, now(120)), false);

  assert.equal(stateOf({ ...CONTEST, startsAt: 'whenever' }, now(30)), 'DRAFT',
    'a contest with no usable times is not running, whatever else it says');
});

test('the clock counts down to the start, then to the end, and never past zero', () => {
  assert.deepEqual(clockOf(CONTEST, now(-10)), { state: 'UPCOMING', secondsToStart: 600, secondsLeft: null });
  assert.equal(clockOf(CONTEST, now(30)).secondsLeft, 90 * 60);
  assert.equal(clockOf(CONTEST, now(119.5)).secondsLeft, 30);
  assert.equal(clockOf(CONTEST, now(900)).secondsLeft, 0, 'never negative');
});

test('only an entrant answering a contest question inside the window counts', () => {
  const submissions = [
    sub('u1', 'q-a', 10, 'Accepted'),
    sub('u1', 'q-z', 10, 'Accepted'),          // not in the contest
    sub('u9', 'q-a', 10, 'Accepted'),          // not an entrant
    sub('u2', 'q-a', -5, 'Accepted'),          // before it started
    sub('u2', 'q-b', 500, 'Accepted')          // after it ended
  ];
  const counted = contestSubmissions(CONTEST, submissions, { now: now(600) });
  assert.deepEqual(counted.map(s => s.id), ['s-u1-q-a-10']);
});

test('the standing ranks on problems solved, then on time, the way a contest always has', () => {
  const submissions = [
    // u2 solves two, with one wrong answer first on q-b.
    sub('u2', 'q-a', 5, 'Accepted'),
    sub('u2', 'q-b', 10, 'Wrong Answer'),
    sub('u2', 'q-b', 20, 'Accepted'),
    // u1 solves the same two, cleanly, but later.
    sub('u1', 'q-a', 30, 'Accepted'),
    sub('u1', 'q-b', 40, 'Accepted'),
    // u3 solves one.
    sub('u3', 'q-c', 8, 'Accepted')
  ];

  const board = standings(CONTEST, submissions, USERS, { now: now(60) });
  assert.deepEqual(board.rows.map(r => [r.rank, r.name, r.solved, r.penalty]), [
    [1, 'Arjun Sharma', 2, 5 + (20 + PENALTY_MINUTES)],
    [2, 'Priya Patel', 2, 30 + 40],
    [3, 'Zara Khan', 1, 8]
  ]);

  const b = board.rows[0].problems['q-b'];
  assert.equal(b.solved, true);
  assert.equal(b.wrongBefore, 1);
  assert.equal(b.attempts, 2);
  assert.equal(b.penalty, 20 + PENALTY_MINUTES);
});

test('wrong answers on a problem nobody solved cost nothing, so trying is never punished', () => {
  const submissions = [
    sub('u1', 'q-a', 5, 'Accepted'),
    sub('u1', 'q-c', 10, 'Wrong Answer'),
    sub('u1', 'q-c', 20, 'Wrong Answer'),
    sub('u1', 'q-c', 30, 'Compilation Error'),
    sub('u2', 'q-a', 5, 'Accepted')
  ];
  const board = standings(CONTEST, submissions, USERS, { now: now(60) });
  const priya = board.rows.find(r => r.userId === 'u1');
  const arjun = board.rows.find(r => r.userId === 'u2');
  assert.equal(priya.penalty, 5, 'three failed attempts at an unsolved problem add nothing');
  assert.equal(priya.penalty, arjun.penalty);
  assert.equal(priya.problems['q-c'].attempts, 3, 'they are still counted and shown');
});

test('everyone who entered is on the board, including whoever has not submitted', () => {
  const board = standings(CONTEST, [], USERS, { now: now(10) });
  assert.equal(board.rows.length, 3);
  assert.deepEqual(board.rows.map(r => r.solved), [0, 0, 0]);
  assert.deepEqual(board.rows.map(r => r.rank), [1, 1, 1], 'nobody has done anything, so nobody leads');
});

test('a tie is a tie: level entrants share a rank and the next one skips', () => {
  const submissions = [
    sub('u1', 'q-a', 10, 'Accepted'),
    sub('u2', 'q-a', 10, 'Accepted'),
    sub('u3', 'q-a', 50, 'Accepted')
  ];
  const board = standings(CONTEST, submissions, USERS, { now: now(60) });
  assert.deepEqual(board.rows.map(r => r.rank), [1, 1, 3]);
  assert.deepEqual(board.rows.map(r => r.name), ['Arjun Sharma', 'Priya Patel', 'Zara Khan'],
    'and the order between the level two is steady, not whatever the data happened to be in');
});

test('the last stretch is frozen for entrants, and not for whoever runs it', () => {
  const submissions = [
    sub('u1', 'q-a', 10, 'Accepted'),
    sub('u2', 'q-a', 112, 'Accepted')   // inside the freeze
  ];

  const seen = standings(CONTEST, submissions, USERS, { now: now(115) });
  assert.equal(seen.frozen, true);
  assert.equal(seen.rows.find(r => r.userId === 'u2').solved, 0, 'the late solve is hidden');
  assert.equal(seen.frozenAt, at(105), 'and it says plainly what moment it is showing');

  const admin = standings(CONTEST, submissions, USERS, { now: now(115), asAdmin: true });
  assert.equal(admin.frozen, false);
  assert.equal(admin.rows.find(r => r.userId === 'u2').solved, 1);

  // Once it is over the freeze lifts for everyone.
  const after = standings(CONTEST, submissions, USERS, { now: now(121) });
  assert.equal(after.frozen, false);
  assert.equal(after.rows.find(r => r.userId === 'u2').solved, 1);
});

test('a frozen board never hides an entrant from their own result', () => {
  const submissions = [sub('u2', 'q-a', 112, 'Accepted')];
  const mine = myProgress(CONTEST, submissions, 'u2', { now: now(115) });
  assert.equal(mine.solved, 1, 'your own answer is yours, frozen board or not');
  assert.equal(mine.problems.find(p => p.questionId === 'q-a').atMinute, 112);
});

test('the version changes when the board could have changed, and not otherwise', () => {
  const one = [sub('u1', 'q-a', 10, 'Accepted')];
  const two = [...one, sub('u2', 'q-a', 12, 'Wrong Answer')];
  const v1 = standingsVersion(CONTEST, one, { now: now(60) });
  assert.equal(v1, standingsVersion(CONTEST, one, { now: now(61) }), 'nothing new, same answer');
  assert.notEqual(v1, standingsVersion(CONTEST, two, { now: now(60) }));
});

test('a contest that cannot work says everything that is wrong with it, not just the first', () => {
  const questions = [{ id: 'q-a' }, { id: 'q-b' }, { id: 'q-c' }];
  const errors = validateContest(
    { title: '', startsAt: at(60), endsAt: at(10), questionIds: ['q-a', 'q-a', 'q-nope'] },
    { questions, now: now(0) }
  );
  assert.ok(errors.some(e => /needs a title/.test(e)));
  assert.ok(errors.some(e => /ends before it starts/.test(e)));
  assert.ok(errors.some(e => /no question q-nope/.test(e)));
  assert.ok(errors.some(e => /in the contest twice/.test(e)));

  assert.deepEqual(validateContest(CONTEST, { questions, now: now(-10) }), []);
  assert.deepEqual(validateContest(CONTEST, { questions, now: now(30) }), [],
    'one started a moment ago is fine: that is a teacher starting a contest in a lab');
  assert.ok(validateContest(CONTEST, { questions, now: now(500) }).some(e => /already be over/.test(e)));
  assert.ok(validateContest({ ...CONTEST, freezeMinutes: 300 }, { questions, now: now(-1) })
    .some(e => /freeze is longer/.test(e)));
});

test('a student sees no drafts and no other campus, and what matters to them first', () => {
  const contests = [
    { id: 'ended', tenantId: 't1', startsAt: at(-500), endsAt: at(-400), questionIds: ['q-a'] },
    { id: 'draft', tenantId: 't1', published: false, startsAt: at(10), endsAt: at(60), questionIds: ['q-a'] },
    { id: 'soon', tenantId: 't1', startsAt: at(10), endsAt: at(60), questionIds: ['q-a'] },
    { id: 'later', tenantId: 't1', startsAt: at(300), endsAt: at(360), questionIds: ['q-a'] },
    { id: 'running', tenantId: 't1', startsAt: at(-10), endsAt: at(50), questionIds: ['q-a'] },
    { id: 'elsewhere', tenantId: 't2', startsAt: at(-10), endsAt: at(50), questionIds: ['q-a'] }
  ];

  const student = visibleContests(contests, { role: 'STUDENT', tenantId: 't1' }, { now: now(0) });
  assert.deepEqual(student.map(x => x.contest.id), ['running', 'soon', 'later', 'ended']);

  const faculty = visibleContests(contests, { role: 'FACULTY', tenantId: 't1' }, { now: now(0) });
  assert.ok(faculty.some(x => x.contest.id === 'draft'), 'whoever is setting it sees their draft');
  assert.ok(!faculty.some(x => x.contest.id === 'elsewhere'), 'but never another campus');
});

test('the freeze has a sensible default, so a contest set in a hurry still has an ending', () => {
  const noFreeze = { ...CONTEST, freezeMinutes: undefined };
  assert.equal(DEFAULT_FREEZE_MINUTES, 15);
  assert.equal(stateOf(noFreeze, now(110)), 'FROZEN');

  // And a contest can say it wants none.
  assert.equal(stateOf({ ...CONTEST, freezeMinutes: 0 }, now(110)), 'RUNNING');
});

test('answering starts when you enter, not when the contest did', () => {
  // Priya entered at minute 20. Her answer from minute 10 was practice, not a contest answer.
  const contest = {
    ...CONTEST,
    entrants: [
      { userId: 'u1', enteredAt: at(20) },
      { userId: 'u2', enteredAt: at(0) }
    ]
  };
  const submissions = [
    sub('u1', 'q-a', 10, 'Accepted'),   // before she entered
    sub('u1', 'q-b', 30, 'Accepted'),   // after
    sub('u2', 'q-a', 10, 'Accepted')
  ];

  const counted = contestSubmissions(contest, submissions, { now: now(60) });
  assert.deepEqual(counted.map(s => s.id).sort(), ['s-u1-q-b-30', 's-u2-q-a-10']);

  const board = standings(contest, submissions, USERS, { now: now(60) });
  const priya = board.rows.find(r => r.userId === 'u1');
  assert.equal(priya.solved, 1, 'only the answer she gave once she was in the contest');
  assert.equal(priya.problems['q-a'].solved, false);

  // And the clock is still everyone's clock: entering late costs the minutes missed.
  assert.equal(priya.problems['q-b'].atMinute, 30, 'measured from the contest start, not from her entry');
});

test('two contests at once over the same question each count only their own entrants', () => {
  const morning = { ...CONTEST, id: 'ct-m', entrants: [{ userId: 'u1', enteredAt: at(0) }] };
  const afternoon = {
    ...CONTEST, id: 'ct-a',
    startsAt: at(60), endsAt: at(180),
    entrants: [{ userId: 'u1', enteredAt: at(60) }]
  };
  const submissions = [sub('u1', 'q-a', 10, 'Accepted')];

  assert.equal(standings(morning, submissions, USERS, { now: now(200) }).rows[0].solved, 1);
  assert.equal(standings(afternoon, submissions, USERS, { now: now(200) }).rows[0].solved, 0,
    'an answer given before the afternoon contest began is not an answer to it');
});

test('an entrant with no recorded entry time is treated as there from the start', () => {
  // Contests created before entry times were recorded, and the plain-id form.
  const contest = { ...CONTEST, entrants: [{ userId: 'u1' }, 'u2'] };
  const submissions = [sub('u1', 'q-a', 10, 'Accepted'), sub('u2', 'q-a', 12, 'Accepted')];
  const board = standings(contest, submissions, USERS, { now: now(60) });
  assert.deepEqual(board.rows.filter(r => r.solved === 1).map(r => r.userId).sort(), ['u1', 'u2']);
});
