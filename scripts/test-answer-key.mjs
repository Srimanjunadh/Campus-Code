import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseSpec, parseProgram, generateAnswerKey, chooseVersion, testsFor, keySummary, HIDDEN_COUNT } from '../lib/answer-key.mjs';

const experiment = { id: 'exp-1', labId: 'lab-1', aim: 'Write a program to find the largest of three numbers.' };
const INPUTS = Array.from({ length: 12 }, (_, i) => `${i} ${i * 2} ${-i}`);

// A fake AI: the spec, then three "programs" named by what they compute.
function fakeChat(programs, spec = {}) {
  const replies = [JSON.stringify({ inputFormat: 'three integers', outputFormat: 'the largest', needsInput: true, multipleCorrectAnswers: false, inputs: INPUTS, ...spec }), ...programs.map(code => JSON.stringify({ code }))];
  return async () => replies.shift();
}
const IMPL = {
  max: s => String(Math.max(...s.trim().split(/\s+/).map(Number))),
  sortLast: s => String(s.trim().split(/\s+/).map(Number).sort((a, b) => a - b).at(-1)),
  firstWins: s => String(Number(s.trim().split(/\s+/)[0])),
  crash: () => { throw new Error('boom'); }
};
const fakeRun = async (code, stdin) => {
  try { return { stdout: IMPL[code](stdin) + '\n', stderr: '', status: 'Accepted' }; } catch (e) { return { stdout: '', stderr: e.message, status: 'Error' }; }
};

test('parseSpec cleans inputs and parseProgram strips fences', () => {
  const { spec } = parseSpec(JSON.stringify({ inputs: ['1 2', '1 2', 3, null], outputFormat: 'x' }));
  assert.deepEqual(spec.inputs, ['1 2\n', '3\n']);
  assert.match(parseSpec('nope').error, /valid JSON/);
  assert.match(parseSpec('{"inputs":[]}').error, /no test inputs/);
  assert.deepEqual(parseSpec('{"needsInput":false,"inputs":[]}').spec.inputs, ['']);
  assert.equal(parseProgram('{"code":"```python\\nprint(1)\\n```"}'), 'print(1)');
  assert.equal(parseProgram('{"code":""}'), null);
});

test('three agreeing versions give a ready key without faculty', async () => {
  const { key } = await generateAnswerKey({ experiment, chat: fakeChat(['max', 'sortLast', 'max']), run: fakeRun });
  assert.equal(key.status, 'READY');
  assert.equal(key.decidedBy, 'AI');
  assert.equal(key.cases.length, 12);
  assert.equal(key.cases[3].expected, '6\n');
  assert.equal('programs' in keySummary(key), false, 'faculty never see the programs');
});

test('disagreement goes to faculty, who pick the right version with one click', async () => {
  const { key } = await generateAnswerKey({ experiment, chat: fakeChat(['max', 'firstWins', 'sortLast']), run: fakeRun });
  assert.equal(key.status, 'NEEDS_FACULTY');
  assert.equal(key.reason, 'VERSIONS_DISAGREE');
  assert.ok(key.examples.length > 0 && key.examples[0].outputs.length === 3);
  assert.equal(testsFor(key, 's1'), null, 'no tests until decided');
  assert.match(chooseVersion(key, 7, { id: 'f' }).error, /Choose one/);
  chooseVersion(key, 0, { id: 'f' });
  assert.equal(key.status, 'READY');
  assert.equal(key.decidedBy, 'f');
  assert.equal(key.cases[5].expected, '10\n');
});

test('a version that crashes everywhere cannot be chosen', async () => {
  const { key } = await generateAnswerKey({ experiment, chat: fakeChat(['max', 'crash', 'max']), run: fakeRun });
  assert.equal(key.status, 'NEEDS_FACULTY');
  assert.match(chooseVersion(key, 1, { id: 'f' }).error, /too few inputs/);
});

test('multiple correct answers always go to faculty', async () => {
  const { key } = await generateAnswerKey({ experiment, chat: fakeChat(['max', 'max', 'max'], { multipleCorrectAnswers: true }), run: fakeRun });
  assert.equal(key.reason, 'MULTIPLE_ANSWERS');
});

test('each student gets 2 personal cases no one else has, plus the shared hidden ones', async () => {
  const { key } = await generateAnswerKey({ experiment, chat: fakeChat(['max', 'max', 'max']), run: fakeRun });
  const pairs = new Set();
  for (let s = 0; s < 28; s++) {
    const t = testsFor(key, `s${s}`);
    assert.equal(t.visible.length, 2);
    assert.equal(t.hidden.length, HIDDEN_COUNT);
    assert.ok(t.hidden.every(c => c.hidden));
    assert.ok(t.visible.every(c => !t.hidden.some(h => h.id === c.id)), 'personal cases are not hidden ones');
    pairs.add(t.visible.map(c => c.id).join());
  }
  assert.equal(pairs.size, 28, '8 personal cases make 28 different pairs');
  assert.deepEqual(testsFor(key, 's3'), testsFor(key, 's3'), 'a student keeps the same pair');
});
