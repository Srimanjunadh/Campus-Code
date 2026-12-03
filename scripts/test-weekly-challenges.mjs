import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  slotOf, slotText, setSlot, weekKey, windowFor, coveredExperiments, pickExperiments,
  parseProblem, buildProblem, challengeTests, challengeReady, problemView, DEFAULT_SLOT
} from '../lib/weekly-challenges.mjs';

const H = 3_600_000;
// Thursday 3 December 2026, 18:00 India time.
const THU = Date.parse('2026-12-03T12:30:00Z');

test('the slot defaults to Saturday 10:00 for two hours, and faculty can change it', () => {
  assert.deepEqual(slotOf({}), DEFAULT_SLOT);
  assert.equal(slotText(slotOf({})), 'Saturday 10:00, 120 minutes');
  const lab = {};
  assert.match(setSlot(lab, { day: 9, time: '10:00', minutes: 60 }).error, /day of the week/);
  assert.match(setSlot(lab, { day: 3, time: '25:00', minutes: 60 }).error, /start time/);
  assert.match(setSlot(lab, { day: 3, time: '14:30', minutes: 10 }).error, /30 and 240/);
  assert.deepEqual(setSlot(lab, { day: 3, time: '14:30', minutes: 90 }).slot, { day: 3, time: '14:30', minutes: 90 });
  assert.equal(slotOf(lab).time, '14:30');
});

test("this week's window is in India time, once a week", () => {
  const win = windowFor({}, THU);
  assert.equal(win.startsAt, '2026-12-05T04:30:00.000Z', 'Saturday 10:00 IST');
  assert.equal(win.endsAt, '2026-12-05T06:30:00.000Z');
  assert.equal(win.weekKey, '2026-W49');
  // Sunday night in India is still the same week; Monday 00:30 IST is the next.
  assert.equal(windowFor({}, Date.parse('2026-12-06T18:00:00Z')).weekKey, '2026-W49');
  assert.equal(windowFor({}, Date.parse('2026-12-06T19:00:00Z')).weekKey, '2026-W50');
  assert.equal(weekKey(Date.parse('2027-01-01T06:00:00Z')), '2026-W53');
});

test('a challenge only uses experiments whose regular lab session is over, most recent first', () => {
  const exps = [{ id: 'e1' }, { id: 'e2' }, { id: 'e3' }];
  const s = (id, end, kind = 'REGULAR') => ({ experimentId: id, kind, endsAt: new Date(end).toISOString() });
  const covered = coveredExperiments(exps, [s('e1', THU - 48 * H), s('e2', THU - H), s('e3', THU + H), s('e3', THU - 2 * H, 'MAKEUP')], THU);
  assert.deepEqual(covered.map(e => e.id), ['e2', 'e1']);
  assert.deepEqual(pickExperiments(covered).map(p => [p.difficulty, p.experiment.id]), [['EASY', 'e2'], ['MEDIUM', 'e1'], ['HARD', 'e2']]);
  assert.deepEqual(pickExperiments([]), []);
});

test('the AI problem is read safely', () => {
  assert.equal(parseProblem('nonsense'), null);
  assert.equal(parseProblem('{"title":""}'), null);
  assert.deepEqual(parseProblem('Here: {"title":"Pairs","statement":"Count pairs.","inputFormat":"n","outputFormat":"count"}'),
    { title: 'Pairs', statement: 'Count pairs.', inputFormat: 'n', outputFormat: 'count' });
});

test('a problem gets test cases that are the same for everyone, and its key never leaves the server', async () => {
  // The fake AI writes a problem, then three answer programs that agree on doubling a number.
  const chat = async messages => {
    const prompt = messages.at(-1).content;
    if (prompt.includes('JSON shape: {"title"')) return '{"title":"Double it","statement":"Print twice the number.","inputFormat":"One integer n.","outputFormat":"2n"}';
    if (/test inputs/.test(prompt)) return JSON.stringify({ inputFormat: 'n', outputFormat: '2n', needsInput: true, multipleCorrectAnswers: false, inputs: ['1', '2', '3', '4', '5', '6', '7', '8'] });
    return JSON.stringify({ code: 'print(2*int(input()))' });
  };
  const run = async (code, stdin) => ({ stdout: String(2 * Number(stdin)), stderr: '', compileOutput: '', status: 'OK' });
  const p = await buildProblem({ id: 'wch-1-p1', experiment: { id: 'e1', labId: 'lab-1', aim: 'Find the largest of three numbers.' }, difficulty: 'EASY', chat, run });
  if (p.status !== 'READY') return assert.fail(`the fake AI did not give a ready problem: ${p.error}`);
  const a = challengeTests(p);
  assert.ok(a.length >= 3);
  assert.deepEqual(challengeTests(p), a, 'the same cases each time, for everyone');
  assert.ok(a.some(t => t.hidden) && a.some(t => !t.hidden));
  const view = problemView(p, { withTests: true });
  assert.equal(view.questionId, 'chq:wch-1-p1');
  assert.equal(JSON.stringify(view).includes('print(2*'), false, 'no answer program in the view');
  assert.equal(view.examples.length, a.filter(t => !t.hidden).length, 'only the visible cases as examples');
  assert.equal(challengeReady({ problems: [p, p, p] }), true);
  assert.equal(challengeReady({ problems: [p, p, { ...p, status: 'FAILED' }] }), false);
  assert.equal(challengeTests({ ...p, status: 'FAILED' }), null);
});

test('each level asks the AI for its own style of problem', async () => {
  const { problemPrompt, LEVEL_NAMES } = await import('../lib/weekly-challenges.mjs');
  const exp = { aim: 'Find the largest of three numbers.' };
  const ask = d => problemPrompt(exp, d)[1].content;
  assert.match(ask('EASY'), /lab exercise/);
  assert.match(ask('MEDIUM'), /HackerRank, HackerEarth or LeetCode/);
  assert.match(ask('HARD'), /placement/);
  for (const d of ['EASY', 'MEDIUM', 'HARD']) assert.match(ask(d), /original/);
  assert.deepEqual(Object.values(LEVEL_NAMES), ['Easy', 'Intermediate', 'Expert']);
});
