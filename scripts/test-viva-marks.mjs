import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { questionCountFor, setQuestionCount, parseQuestions, parseMarking, confirmMark, vivaStateFor } from '../lib/viva-marks.mjs';

test('a lab viva asks 5 to 10 questions, 5 unless faculty choose otherwise', () => {
  assert.equal(questionCountFor({}), 5);
  const lab = {};
  assert.match(setQuestionCount(lab, 11).error, /5 to 10/);
  assert.equal(setQuestionCount(lab, 8).count, 8);
  assert.equal(questionCountFor(lab), 8);
});

test('AI questions are trimmed to the count and rejected if too few', () => {
  const qs = Array.from({ length: 7 }, (_, i) => ({ text: `Question ${i}` }));
  const out = parseQuestions(JSON.stringify({ questions: qs }), 6);
  assert.equal(out.length, 6);
  assert.deepEqual(out[0], { id: 'ai-1', kind: 'ai', text: 'Question 0', about: null, order: 1 });
  assert.equal(parseQuestions(JSON.stringify({ questions: qs.slice(0, 3) }), 5), null);
  assert.equal(parseQuestions('not json', 5), null);
});

test('the suggested mark is out of 5, in halves', () => {
  const m = parseMarking(JSON.stringify({ scores: [1, 1, 0.5, 0, 1].map(score => ({ score, feedback: 'ok' })), overall: 'Well done.' }), 5);
  assert.equal(m.suggestedMark, 3.5);
  assert.equal(m.feedback, 'Well done.');
  assert.equal(parseMarking(JSON.stringify({ scores: [{ score: 1 }] }), 5), null, 'a score for every question');
  assert.equal(parseMarking(JSON.stringify({ scores: Array(6).fill({ score: 7 }) }), 6).suggestedMark, 0, 'nonsense scores count as 0');
});

test('faculty confirm the mark; a different mark needs a reason', () => {
  const viva = { summary: {}, marking: { suggestedMark: 4 } };
  assert.equal(confirmMark(viva, { lecturerId: 'f', mark: 4 }).mark.value, 4);
  assert.match(confirmMark(viva, { lecturerId: 'f', mark: 3 }).error, /reason/);
  assert.equal(confirmMark(viva, { lecturerId: 'f', mark: 3, note: 'Q2 was right' }).mark.differsFromSuggested, true);
  assert.match(confirmMark(viva, { lecturerId: 'f', mark: 4.3 }).error, /steps of 0.5/);
  assert.match(confirmMark({ marking: {} }, { lecturerId: 'f', mark: 1 }).error, /not finished/);
});

test('the viva is due after a passing run, then waits for faculty, then shows the mark', () => {
  const base = { experimentId: 'e1', studentId: 's1' };
  assert.equal(vivaStateFor({ ...base, submissions: [{ userId: 's1', experimentId: 'e1', scorePct: 50 }], vivas: [] }).status, 'NOT_DUE');
  const due = vivaStateFor({ ...base, submissions: [{ id: 'sub', userId: 's1', experimentId: 'e1', scorePct: 100 }], vivas: [] });
  assert.deepEqual(due, { status: 'DUE', submissionId: 'sub' });
  const v = { id: 'v', experimentId: 'e1', studentId: 's1', startedAt: '1' };
  assert.equal(vivaStateFor({ ...base, submissions: [], vivas: [v] }).status, 'READY', 'questions written, nothing answered yet');
  v.answers = [{ questionId: 'q1' }];
  assert.equal(vivaStateFor({ ...base, submissions: [], vivas: [v] }).status, 'IN_PROGRESS');
  v.summary = {}; v.marking = { suggestedMark: 4, feedback: 'Nice work.' };
  const waiting = vivaStateFor({ ...base, submissions: [], vivas: [v] });
  assert.equal(waiting.status, 'WAITING_FACULTY');
  assert.equal(waiting.mark, null, 'no mark shown before faculty confirm');
  v.mark = { value: 4 };
  assert.equal(vivaStateFor({ ...base, submissions: [], vivas: [v] }).mark, 4);
});

test('a viva written in the background is saved straight away, not left to the timer', () => {
  const server = readFileSync(new URL('../server.mjs', import.meta.url), 'utf8');
  const body = server.slice(server.indexOf('function prepareLabViva('), server.indexOf('/** An exam uses its own pair of test cases'));
  const pushed = body.indexOf('dbStore.vivas.push(viva)');
  assert.ok(pushed > 0, 'prepareLabViva stores the viva');
  assert.ok(body.indexOf('stateStore.scheduleSave()', pushed) > pushed, 'and schedules a save after storing it');
  assert.ok(body.indexOf('scheduleCollectionSync()', pushed) > pushed, 'and syncs the collections after storing it');
});
