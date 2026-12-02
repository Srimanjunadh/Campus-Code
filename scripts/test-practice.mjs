// Unit tests for lib/practice.mjs: where a student stands in each topic, and what the
// next few questions should be and why.
// Run: node --test scripts/test-practice.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { topicStanding, nextSteps, practicePath, normaliseLevel, LEVELS, SOLID_SOLVES, REVISION_DAYS } from '../lib/practice.mjs';

const DAY = 86400000;
const NOW = Date.parse('2026-12-02T09:00:00.000Z');
const daysAgo = n => new Date(NOW - n * DAY).toISOString();

// A small bank: three topics, three levels each.
const QUESTIONS = [
  { id: 'a1', topic: 'Arrays', difficulty: 'EASY', title: 'First element', marks: 10 },
  { id: 'a2', topic: 'Arrays', difficulty: 'EASY', title: 'Sum an array', marks: 10 },
  { id: 'a3', topic: 'Arrays', difficulty: 'MODERATE', title: 'Rotate an array', marks: 15 },
  { id: 'a4', topic: 'Arrays', difficulty: 'HARD', title: 'Median of two', marks: 25 },
  { id: 's1', topic: 'Strings', difficulty: 'EASY', title: 'Reverse a string', marks: 10 },
  { id: 's2', topic: 'Strings', difficulty: 'MODERATE', title: 'Longest word', marks: 15 },
  { id: 't1', topic: 'Trees', difficulty: 'EASY', title: 'Count the leaves', marks: 10 },
  { id: 't2', topic: 'Trees', difficulty: 'MODERATE', title: 'Is it balanced', marks: 15 }
];

const sub = (questionId, scorePct, days, status) => ({
  userId: 'u1', questionId, scorePct,
  status: status || (scorePct === 100 ? 'Accepted' : 'Wrong Answer'),
  submittedAt: daysAgo(days)
});

const store = submissions => ({ questions: QUESTIONS, submissions });
const topic = (standing, name) => standing.find(t => t.topic === name);

test('a topic nobody has touched still appears, and says so', () => {
  const standing = topicStanding(store([]), 'u1', { now: NOW });
  assert.equal(standing.length, 3);
  assert.deepEqual(standing.map(t => t.state), ['untouched', 'untouched', 'untouched']);
  assert.equal(topic(standing, 'Arrays').readyFor, 'EASY',
    'and a student who has solved nothing is only ready for the easiest');
});

test('a topic tried and not solved is "started", not "shaky"', () => {
  const standing = topicStanding(store([sub('a1', 0, 1), sub('a1', 40, 1)]), 'u1', { now: NOW });
  const arrays = topic(standing, 'Arrays');
  assert.equal(arrays.state, 'started');
  assert.equal(arrays.attempted, 1, 'the same question twice is one question');
  assert.equal(arrays.solved, 0);
  assert.equal(arrays.averagePct, 20);
  assert.equal(arrays.readyFor, 'EASY');
});

test('one solve is shaky; several is solid', () => {
  const one = topicStanding(store([sub('a1', 100, 2)]), 'u1', { now: NOW });
  assert.equal(topic(one, 'Arrays').state, 'shaky');
  assert.equal(topic(one, 'Arrays').readyFor, 'MODERATE', 'but it did earn the next level');

  const several = topicStanding(store([sub('a1', 100, 2), sub('a2', 100, 1)]), 'u1', { now: NOW });
  assert.equal(topic(several, 'Arrays').state, 'solid');
  assert.equal(topic(several, 'Arrays').solved, SOLID_SOLVES);
});

test('passing most of the test cases is not solving it', () => {
  const standing = topicStanding(store([sub('a1', 100, 2), sub('a2', 90, 1, 'Partially Accepted')]), 'u1', { now: NOW });
  const arrays = topic(standing, 'Arrays');
  assert.equal(arrays.solved, 1, 'ninety per cent of the tests is not a solve');
  assert.equal(arrays.state, 'shaky');
  assert.equal(arrays.averagePct, 95, 'but it still counts towards how they are doing');
});

test('a solid topic left alone for long enough starts fading', () => {
  const recent = topicStanding(store([sub('a1', 100, 2), sub('a2', 100, 1)]), 'u1', { now: NOW });
  assert.equal(topic(recent, 'Arrays').state, 'solid');

  const old = topicStanding(
    store([sub('a1', 100, REVISION_DAYS + 5), sub('a2', 100, REVISION_DAYS + 2)]), 'u1', { now: NOW });
  assert.equal(topic(old, 'Arrays').state, 'fading');
  assert.equal(topic(old, 'Arrays').daysSince, REVISION_DAYS + 2);
});

test('nobody is handed a hard problem in a topic they have not started', () => {
  const steps = nextSteps(store([]), 'u1', { count: 9, now: NOW });
  assert.ok(steps.length > 0);
  for (const s of steps) {
    assert.equal(s.difficulty, 'EASY', `${s.title} is ${s.difficulty} and nothing has been solved yet`);
  }
});

test('the step up is one level, never two', () => {
  // Easy arrays solved twice: medium is earned, hard is not.
  const steps = nextSteps(store([sub('a1', 100, 3), sub('a2', 100, 2)]), 'u1', { count: 9, now: NOW });
  const arrays = steps.filter(s => s.topic === 'Arrays');
  assert.ok(arrays.length, 'there is something to do in Arrays');
  assert.ok(arrays.every(s => s.difficulty !== 'HARD'), 'the hard one has not been earned');
  assert.ok(arrays.some(s => s.difficulty === 'MODERATE'));
});

test('an attempt that never landed comes before anything else', () => {
  const submissions = [
    sub('a1', 100, 10), sub('a2', 100, 9),       // Arrays solid
    sub('s1', 30, 1)                             // Strings started and abandoned yesterday
  ];
  const steps = nextSteps(store(submissions), 'u1', { count: 5, now: NOW });
  assert.equal(steps[0].questionId, 's1');
  assert.equal(steps[0].reason, 'unfinished');
  assert.equal(steps[0].attemptedBefore, true);
  assert.match(steps[0].because, /started this one/);
});

test('every step says why it is there, in words a student can act on', () => {
  const submissions = [sub('a1', 100, 30), sub('a2', 100, 28), sub('s1', 20, 2)];
  const steps = nextSteps(store(submissions), 'u1', { count: 5, now: NOW });
  assert.ok(steps.length >= 3);
  for (const s of steps) {
    assert.ok(s.because && s.because.length > 10, `${s.title} has no reason`);
    assert.ok(/^[A-Z]/.test(s.because) && /[.!]$/.test(s.because), 'a sentence, not a label');
  }
  assert.ok(steps.some(s => s.reason === 'revision'), 'the month-old topic is offered again');
  assert.ok(steps.some(s => s.reason === 'new-ground'), 'and so is the one never tried');
});

test('nothing already solved well is ever offered again', () => {
  const submissions = QUESTIONS.filter(q => q.difficulty === 'EASY').map((q, i) => sub(q.id, 100, i + 1));
  const steps = nextSteps(store(submissions), 'u1', { count: 9, now: NOW });
  const offered = steps.map(s => s.questionId);
  for (const s of submissions) assert.ok(!offered.includes(s.questionId), `${s.questionId} was offered again`);
});

test('a question still waiting for approval is never set as practice', () => {
  const bank = [...QUESTIONS, { id: 'x1', topic: 'Arrays', difficulty: 'EASY', title: 'Not approved yet', approvalStatus: 'PENDING' }];
  const steps = nextSteps({ questions: bank, submissions: [] }, 'u1', { count: 9, now: NOW });
  assert.ok(!steps.some(s => s.questionId === 'x1'));
});

test('a submission against a question since retired does not break the standing', () => {
  const standing = topicStanding(store([sub('gone', 100, 1), sub('a1', 100, 1)]), 'u1', { now: NOW });
  assert.equal(topic(standing, 'Arrays').solved, 1);
  assert.equal(standing.length, 3, 'and no phantom topic appears');
});

test('the summary is one sentence of advice, not a row of figures', () => {
  const fresh = practicePath(store([]), 'u1', { now: NOW });
  assert.match(fresh.summary, /Nothing practised yet/);
  assert.equal(fresh.practisedToday, false);

  const weak = practicePath(store([sub('a1', 100, 2), sub('a2', 100, 1), sub('s1', 10, 1)]), 'u1', { now: NOW });
  assert.match(weak.summary, /Strings/, 'it names the topic losing the marks');
  assert.ok(weak.steps.length);

  const today = practicePath(store([sub('a1', 100, 0)]), 'u1', { now: NOW });
  assert.equal(today.practisedToday, true);
});

test('the weakest topics are listed first, so the page opens on what matters', () => {
  const path = practicePath(store([
    sub('a1', 100, 3), sub('a2', 100, 2),   // Arrays solid
    sub('s1', 20, 1),                        // Strings started
    sub('t1', 100, 1)                        // Trees shaky
  ]), 'u1', { now: NOW });
  assert.deepEqual(path.topics.map(t => t.topic), ['Strings', 'Trees', 'Arrays']);
});

test('the three levels are the words the app itself puts on a question', () => {
  assert.deepEqual(LEVELS, ['EASY', 'MODERATE', 'HARD'],
    'the bank says MODERATE; calling it MEDIUM reads every moderate question as easy');

  // And a question that says it another way still lands at the right level.
  for (const [said, meant] of [['medium', 'MODERATE'], ['Intermediate', 'MODERATE'],
                               ['ADVANCED', 'HARD'], ['beginner', 'EASY'], ['Hard', 'HARD']]) {
    assert.equal(normaliseLevel(said), meant, said);
  }
  assert.equal(normaliseLevel(undefined), 'EASY', 'and anything unrecognised is the easy end');
  assert.equal(normaliseLevel('fiendish'), 'EASY');
});

test('a moderate question is not offered to someone who has solved nothing', () => {
  const bank = [
    { id: 'm1', topic: 'Arrays', difficulty: 'MODERATE', title: 'Rotate by k' },
    { id: 'e1', topic: 'Arrays', difficulty: 'EASY', title: 'First element' }
  ];
  const steps = nextSteps({ questions: bank, submissions: [] }, 'u1', { count: 5, now: NOW });
  assert.deepEqual(steps.map(s => s.questionId), ['e1'],
    'before this was fixed, MODERATE read as EASY and the harder one came first');
});
