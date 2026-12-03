// The figures on the lavender student home page, held to the same rule as the rest of the
// rendering layer: counted from the records, or shown as absent, never filled in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  navIcon, groupStudentNav, greeting, scorePct, averageScore, submissionSeries,
  resultsByCourseDifficulty, ringMarkup, lineChartMarkup,
  assessmentStatus, tileColour, abbreviation, topicWeeks, attemptGrowth, heatColour
} from '../public/ui-theme.mjs';

const STUDENT_NAV = ['Overview', 'University Lab', 'Practice Topics', 'Practice Path', 'Contests',
  'Placement', 'Assignments', 'Examinations', 'Results', 'My Vivas', 'Certificates',
  'Family Updates', 'Profile & Settings'];

test('grouping the student nav keeps every entry exactly once', () => {
  const groups = groupStudentNav(STUDENT_NAV);
  const flat = groups.flatMap(g => g.items);
  assert.deepEqual([...flat].sort(), [...STUDENT_NAV].sort());
  assert.equal(new Set(flat).size, flat.length);
});

test('a nav entry no group names is kept in a last group, not dropped', () => {
  const groups = groupStudentNav(['Overview', 'Something new']);
  assert.deepEqual(groups.at(-1), { group: 'MORE', items: ['Something new'] });
});

test('every nav entry gets an icon, and an unknown one a plain dot', () => {
  for (const name of STUDENT_NAV) assert.match(navIcon(name), /^<svg[^>]*aria-hidden="true"><path d="M[^"]+"><\/path><\/svg>$/);
  assert.notEqual(navIcon('Overview'), navIcon('No such page'));
});

test('the greeting follows the hour', () => {
  assert.equal(greeting(new Date(2026, 0, 1, 8)), 'Good morning');
  assert.equal(greeting(new Date(2026, 0, 1, 13)), 'Good afternoon');
  assert.equal(greeting(new Date(2026, 0, 1, 20)), 'Good evening');
});

test('an unmarked submission has no score, rather than zero', () => {
  assert.equal(scorePct({ score: 7, maxScore: 10 }), 70);
  assert.equal(scorePct({ score: null, maxScore: 10 }), null);
  assert.equal(scorePct({ score: 5, maxScore: 0 }), null);
  assert.equal(scorePct({}), null);
});

test('the average is over marked work only, and absent when nothing is marked', () => {
  assert.deepEqual(averageScore([]), { pct: null, marked: 0 });
  assert.deepEqual(averageScore([{ score: 10, maxScore: 10 }, { score: 5, maxScore: 10 }, {}]), { pct: 75, marked: 2 });
});

test('submissions are counted into the month they were made, solved ones separately', () => {
  const now = new Date(2026, 11, 3, 12).getTime();
  const subs = [
    { submittedAt: new Date(2026, 11, 1).toISOString(), passCount: 2, totalCount: 2 },
    { submittedAt: new Date(2026, 11, 2).toISOString(), passCount: 1, totalCount: 2 },
    { submittedAt: new Date(2026, 2, 5).toISOString(), passCount: 5, totalCount: 5 },
    { submittedAt: new Date(2025, 10, 5).toISOString(), passCount: 5, totalCount: 5 }, // over a year ago
    { submittedAt: 'not a date' }
  ];
  const months = submissionSeries(subs, { period: 'monthly', now });
  assert.equal(months.length, 12);
  assert.equal(months.at(-1).label, 'Dec');
  assert.deepEqual({ total: months.at(-1).total, solved: months.at(-1).solved }, { total: 2, solved: 1 });
  assert.equal(months.find(m => m.label === 'Mar').total, 1);
  assert.equal(months.reduce((a, m) => a + m.total, 0), 3);
});

test('the weekly series is the last seven days ending today', () => {
  const now = new Date(2026, 11, 3, 12).getTime();
  const days = submissionSeries([{ submittedAt: new Date(2026, 11, 3, 9).toISOString() }], { period: 'weekly', now });
  assert.equal(days.length, 7);
  assert.equal(days.at(-1).total, 1);
  assert.equal(submissionSeries([], { period: 'weeks', now }).length, 14);
});

test('results by difficulty leave a level with no marked work empty, not zero', () => {
  const questions = [{ id: 'q1', difficulty: 'Easy' }, { id: 'q2', difficulty: 'HARD' }, { id: 'q3' }];
  const subs = [
    { questionId: 'q1', courseTitle: 'Python', score: 8, maxScore: 10 },
    { questionId: 'q1', courseTitle: 'Python', score: 6, maxScore: 10 },
    { questionId: 'q2', courseTitle: 'Python', score: 4, maxScore: 10 },
    { questionId: 'q3', courseTitle: 'Python', score: 10, maxScore: 10 }, // no difficulty
    { questionId: 'q1', courseTitle: 'C', score: null, maxScore: 10 }      // not marked
  ];
  const rows = resultsByCourseDifficulty(subs, questions);
  assert.equal(rows.length, 1);
  assert.deepEqual(rows[0].levels, [
    { level: 'Easy', avg: 70, count: 2 },
    { level: 'Medium', avg: null, count: 0 },
    { level: 'Hard', avg: 40, count: 1 }
  ]);
});

test('the ring shows a dash and no arc when there is no score', () => {
  assert.match(ringMarkup(null), /—/);
  assert.doesNotMatch(ringMarkup(null), /stroke-dasharray/);
  assert.match(ringMarkup(50), /stroke-dasharray/);
});

test('chart labels are escaped', () => {
  assert.doesNotMatch(lineChartMarkup([{ label: '<b>', value: 1 }], { label: '"x"' }), /<b>/);
});

// --- step 2: exams, courses and results ------------------------------------------------

test('an assessment is active, upcoming, closed or completed by the same window the server enforces', () => {
  const now = Date.parse('2026-06-01T12:00:00Z');
  const a = { id: 'a1', startsAt: '2026-05-01T00:00:00Z', endsAt: '2026-07-01T00:00:00Z' };
  assert.equal(assessmentStatus(a, [], now), 'active');
  assert.equal(assessmentStatus({ ...a, startsAt: '2026-06-02T00:00:00Z' }, [], now), 'upcoming');
  assert.equal(assessmentStatus({ ...a, endsAt: '2026-05-31T00:00:00Z' }, [], now), 'closed');
  assert.equal(assessmentStatus({ ...a, endsAt: '2026-05-31T00:00:00Z' }, [{ assessmentId: 'a1' }], now), 'completed');
  assert.equal(assessmentStatus({ id: 'open-ended' }, [{ assessmentId: 'other' }], now), 'active');
});

test('a course keeps one tile colour and a short abbreviation', () => {
  assert.equal(tileColour('CS101L'), tileColour('CS101L'));
  assert.equal(abbreviation('Data Structures & Algorithms Lab'), 'DSA');
  assert.equal(abbreviation(''), '?');
});

test('the topic heat map puts a mark in the week it was made and leaves other weeks empty', () => {
  const now = Date.parse('2026-12-03T12:00:00Z');
  const questions = [{ id: 'q1', topic: 'Loops' }, { id: 'q2' }];
  const subs = [
    { questionId: 'q1', score: 6, maxScore: 10, submittedAt: '2026-12-02T10:00:00Z' },
    { questionId: 'q1', score: 9, maxScore: 10, submittedAt: '2026-12-01T10:00:00Z' },
    { questionId: 'q1', score: 4, maxScore: 10, submittedAt: '2025-01-01T10:00:00Z' }, // too old for a square
    { questionId: 'q2', score: 10, maxScore: 10, submittedAt: '2026-12-02T10:00:00Z' }  // no topic
  ];
  const [row, ...rest] = topicWeeks(subs, questions, { now });
  assert.equal(rest.length, 0);
  assert.equal(row.topic, 'Loops');
  assert.equal(row.cells.at(-1), 90);
  assert.equal(row.cells.filter(c => c !== null).length, 1);
  assert.equal(row.avg, 63);
});

test('attempt growth follows the order of attempts on each question', () => {
  const g = attemptGrowth([
    { questionId: 'q', score: 4, maxScore: 10, submittedAt: '2026-01-01' },
    { questionId: 'q', score: 8, maxScore: 10, submittedAt: '2026-01-02' },
    { questionId: 'r', score: 6, maxScore: 10, submittedAt: '2026-01-01' }
  ]);
  assert.deepEqual(g.map(x => x.avg), [50, 80, null]);
});

test('an empty heat cell is not coloured as a low score', () => {
  assert.notEqual(heatColour(null), heatColour(0));
});
