// Unit tests for lib/placement.mjs: track coverage, the gaps it reports, and mock papers.
// Run: node --test scripts/test-placement.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  TRACKS, findTrack, readiness, allTracks, mockPaper, questionsForArea, DISCLAIMER
} from '../lib/placement.mjs';
import { LEVELS } from '../lib/practice.mjs';

const NOW = Date.parse('2026-12-02T09:00:00.000Z');

// A bank shaped like the real one: the same topic names, a spread of levels.
const QUESTIONS = [
  { id: 'io1', topic: 'Basic I/O & Arithmetic', difficulty: 'EASY', title: 'Sum two numbers', marks: 10 },
  { id: 'io2', topic: 'Basic I/O & Arithmetic', difficulty: 'EASY', title: 'Celsius to Fahrenheit', marks: 10 },
  { id: 'c1', topic: 'Control Structures & Numbers', difficulty: 'EASY', title: 'Leap year', marks: 10 },
  { id: 'c2', topic: 'Control Structures & Numbers', difficulty: 'MODERATE', title: 'Grade bands', marks: 15 },
  { id: 'l1', topic: 'Loops & Iteration', difficulty: 'EASY', title: 'Nth Fibonacci', marks: 10 },
  { id: 'l2', topic: 'Loops & Iteration', difficulty: 'MODERATE', title: 'Collatz length', marks: 15 },
  { id: 'a1', topic: 'Arrays & Indexing', difficulty: 'EASY', title: 'Reverse in place', marks: 10 },
  { id: 'a2', topic: 'Arrays & Indexing', difficulty: 'MODERATE', title: 'Rotate by k', marks: 15 },
  { id: 's1', topic: 'Strings & Text Processing', difficulty: 'EASY', title: 'Reverse a string', marks: 10 },
  { id: 's2', topic: 'Strings & Text Processing', difficulty: 'MODERATE', title: 'Longest word', marks: 15 },
  { id: 'm1', topic: 'Math & Prime Factors', difficulty: 'EASY', title: 'Is it prime', marks: 10 },
  { id: 'so1', topic: 'Searching & Sorting Algorithms', difficulty: 'MODERATE', title: 'Binary search', marks: 15 },
  { id: 'st1', topic: 'Stack & Queue Data Structures', difficulty: 'MODERATE', title: 'Balanced brackets', marks: 15 },
  { id: 'tr1', topic: 'Trees & Validation', difficulty: 'MODERATE', title: 'Is it balanced', marks: 15 }
];

const solve = questionId => ({ userId: 'u1', questionId, status: 'Accepted', scorePct: 100, submittedAt: '2026-11-30T09:00:00.000Z' });
const miss = questionId => ({ userId: 'u1', questionId, status: 'Wrong Answer', scorePct: 20, submittedAt: '2026-11-30T09:00:00.000Z' });
const store = submissions => ({ questions: QUESTIONS, submissions });
const area = (r, id) => r.areas.find(a => a.id === id);

test('the number is never handed over without saying what it is', () => {
  const r = readiness(store([]), 'u1', 'service', { now: NOW });
  assert.equal(r.meaning, DISCLAIMER);
  assert.match(r.meaning, /not a prediction about getting hired/);
  assert.ok(!/score|chance|likely|probability/i.test(JSON.stringify(Object.keys(r))),
    'and nothing in it is called a score or a chance');
});

test('an area is matched to this bank by topic, not hard-coded to one institution', () => {
  const service = findTrack('service');
  const arrays = service.areas.find(a => a.id === 'arrays');
  const pool = questionsForArea(QUESTIONS, arrays);
  assert.deepEqual(pool.map(q => q.id).sort(), ['a1', 'a2']);

  // And it never reaches above the level the area asks for.
  const easyOnly = questionsForArea(QUESTIONS, { ...arrays, level: 'EASY' });
  assert.deepEqual(easyOnly.map(q => q.id), ['a1']);
});

test('nothing done means nothing covered, and the first area to start is named', () => {
  const r = readiness(store([]), 'u1', 'service', { now: NOW });
  assert.equal(r.coveragePct, 0);
  assert.ok(r.areas.every(a => a.state === 'open' || a.state === 'unavailable'));
  assert.ok(r.nextArea, 'it says where to begin');
});

test('covering an area takes solves at the level the area asks for', () => {
  // Arrays wants MEDIUM, twice. The easy one alone is progress, not coverage.
  const partial = readiness(store([solve('a1')]), 'u1', 'service', { now: NOW });
  assert.equal(area(partial, 'arrays').state, 'partial');
  assert.equal(area(partial, 'arrays').solved, 1);
  assert.equal(area(partial, 'arrays').solvedAtLevel, 0);

  // Basics wants two EASY, and there are exactly two.
  const basics = readiness(store([solve('io1'), solve('io2')]), 'u1', 'service', { now: NOW });
  assert.equal(area(basics, 'basics').state, 'covered');
});

test('an area the bank cannot fill is the bank\'s gap, not the student\'s', () => {
  // A bank with nothing for strings at all.
  const thin = { questions: QUESTIONS.filter(q => !/String/.test(q.topic)), submissions: [] };
  const r = readiness(thin, 'u1', 'service', { now: NOW });
  assert.equal(area(r, 'strings').state, 'unavailable');
  assert.ok(r.gapsInBank.some(g => /Strings/.test(g.area)));

  // And it is left out of the figure rather than counted against them.
  assert.equal(r.totalAreas, 5, 'five areas the bank can actually cover');

  // Short of enough questions to cover an area even in principle is reported too.
  const one = { questions: QUESTIONS.filter(q => q.id !== 'io2'), submissions: [] };
  const short = readiness(one, 'u1', 'service', { now: NOW });
  assert.equal(area(short, 'basics').short, 1);
  assert.ok(short.gapsInBank.some(g => /Input, output/.test(g.area)));
});

test('coverage counts areas, and reaching the end says so', () => {
  const everything = QUESTIONS.map(q => solve(q.id));
  const r = readiness(store(everything), 'u1', 'service', { now: NOW });
  assert.equal(r.coveragePct, 100);
  assert.equal(r.coveredAreas, r.totalAreas);
  assert.equal(r.nextArea, null, 'nothing left to point at');
});

test('a failed attempt is not progress towards a placement track', () => {
  const r = readiness(store([miss('io1'), miss('io2')]), 'u1', 'service', { now: NOW });
  assert.equal(area(r, 'basics').state, 'open');
  assert.equal(area(r, 'basics').solved, 0);
});

test('every shipped track is well formed and matches something in a normal bank', () => {
  assert.ok(TRACKS.length >= 3);
  for (const track of TRACKS) {
    assert.ok(track.id && track.name && track.blurb, `${track.id} is missing a name or blurb`);
    assert.ok(track.areas.length >= 3, `${track.id} has too few areas`);
    for (const a of track.areas) {
      assert.ok(a.match.length, `${track.id}/${a.id} matches nothing`);
      assert.ok(LEVELS.includes(a.level), `${track.id}/${a.id} is ${a.level}`);
      assert.ok(a.need >= 1);
    }
    const r = readiness(store([]), 'u1', track.id, { now: NOW });
    assert.ok(r.totalAreas >= 1, `${track.id} matched nothing at all in a normal bank`);
  }
});

test('all three tracks are reported together, each with where to start', () => {
  const list = allTracks(store([solve('io1'), solve('io2')]), 'u1', { now: NOW });
  assert.equal(list.length, TRACKS.length);
  assert.ok(list.every(t => Number.isFinite(t.coveragePct)));
  assert.ok(list.find(t => t.id === 'service').coveragePct > 0);
});

test('a mock paper spreads across the areas rather than five from one topic', () => {
  const paper = mockPaper(store([]), 'u1', 'service', { count: 6, seed: 'fixed', now: NOW });
  assert.equal(paper.questions.length, 6);
  const areas = new Set(paper.questions.map(q => q.area));
  assert.ok(areas.size >= 5, `only ${areas.size} areas in a six-question paper`);
  assert.ok(paper.totalMarks > 0);
  assert.ok(paper.suggestedMinutes > 0);
});

test('the same seed is the same paper, so a class can sit one and compare', () => {
  const a = mockPaper(store([]), 'u1', 'service', { count: 5, seed: 'mock-1', now: NOW });
  const b = mockPaper(store([]), 'u2', 'service', { count: 5, seed: 'mock-1', now: NOW });
  assert.deepEqual(a.questions.map(q => q.questionId), b.questions.map(q => q.questionId));

  const other = mockPaper(store([]), 'u1', 'service', { count: 5, seed: 'mock-2', now: NOW });
  assert.notDeepEqual(a.questions.map(q => q.questionId), other.questions.map(q => q.questionId));
});

test('a paper prefers what the student has not solved, and says when it is a repeat', () => {
  const done = ['io1', 'c1', 'l1'];
  const paper = mockPaper(store(done.map(solve)), 'u1', 'service', { count: 6, seed: 'fixed', now: NOW });
  const fresh = paper.questions.filter(q => !q.seenBefore);
  assert.ok(fresh.length >= 4, 'most of it should be new work');
  for (const q of paper.questions) {
    assert.equal(q.seenBefore, done.includes(q.questionId));
  }
});

test('a paper the bank cannot fill is short, and admits it', () => {
  const paper = mockPaper(store([]), 'u1', 'service', { count: 50, seed: 'fixed', now: NOW });
  assert.ok(paper.questions.length < 50);
  assert.equal(paper.short, 50 - paper.questions.length);
  assert.equal(new Set(paper.questions.map(q => q.questionId)).size, paper.questions.length,
    'and never pads itself by repeating a question');
});

test('an unknown track is nothing, rather than an empty track that looks real', () => {
  assert.equal(findTrack('nope'), null);
  assert.equal(readiness(store([]), 'u1', 'nope', { now: NOW }), null);
  assert.equal(mockPaper(store([]), 'u1', 'nope', { now: NOW }), null);
});

test('a thin bank is reported as the bank being thin, not the student falling short', () => {
  // One EASY question where the track asks for two: solving it covers the area here, and
  // the shortfall is still reported for whoever has to commission more questions.
  const thin = { questions: QUESTIONS.filter(q => q.id !== 'io2'), submissions: [solve('io1')] };
  const r = readiness(thin, 'u1', 'service', { now: NOW });
  const basics = area(r, 'basics');
  assert.equal(basics.state, 'covered', 'they solved everything there was');
  assert.equal(basics.need, 2, 'what the track asks for is unchanged');
  assert.equal(basics.needHere, 1, 'what this bank can ask of them');
  assert.equal(basics.short, 1);
  assert.ok(r.gapsInBank.some(g => /Input, output/.test(g.area)),
    'and the gap is on the list for whoever commissions questions');
});
