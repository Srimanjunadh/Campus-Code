import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeSyllabusText, findLabSections, parseExperimentsHeuristic,
  parseAiResponse, verifyVerbatim, extractExperiments, looksScanned,
} from '../lib/syllabus-extract.mjs';

const JNTUK = `JAWAHARLAL NEHRU TECHNOLOGICAL UNIVERSITY KAKINADA
I Year I Semester L T P C
0 0 3 1.5
COMPUTER PROGRAMMING LAB
Course Objectives:
The course aims to give students hands-on experience.
List of Experiments:
Week 1:
Objective: Getting familiar with the programming environment.
Suggested Experiments/Activities:
Tutorial 1: Problem-solving using Computers.
Week 2:
i) Write a C program to find the sum and average of three num-
bers.
ii) Conversion of Fahrenheit to Celsius and vice versa.
iii) Simple interest calculation.
Week 3:
Write a program for finding the max and min from the three numbers.
Page 4 of 9
Week 4:
Find the roots of a quadratic equation ax^2 + bx + c = 0.
Text Books:
1. Computer Science: A Structured Programming Approach, Forouzan.`;

const DEEMED = `DATA STRUCTURES LABORATORY
LIST OF PRACTICALS
1. Implement a stack using arrays.
2. Implement a queue using linked lists
   and perform insert and delete.
3. Implement binary search tree traversals.
Course Outcomes
CO1: Students will be able to implement linear data structures.`;

test('normalize joins hyphenated words and drops page footers', () => {
  const t = normalizeSyllabusText(JNTUK);
  assert.match(t, /three numbers\./);
  assert.doesNotMatch(t, /Page 4 of 9/);
});

test('finds the JNTUK lab section and stops at Text Books', () => {
  const s = findLabSections(normalizeSyllabusText(JNTUK));
  assert.equal(s.length, 1);
  assert.match(s[0].heading, /List of Experiments/);
  assert.doesNotMatch(s[0].text, /Forouzan/);
});

test('parses Week-N items with roman sub-parts verbatim', () => {
  const [sec] = findLabSections(normalizeSyllabusText(JNTUK));
  const ex = parseExperimentsHeuristic(sec.text);
  assert.deepEqual(ex.map(e => e.number), [1, 2, 3, 4]);
  assert.equal(ex[1].parts.length, 3);
  assert.equal(ex[1].parts[0], 'i) Write a C program to find the sum and average of three numbers.');
  assert.equal(ex[3].statement, 'Find the roots of a quadratic equation ax^2 + bx + c = 0.');
});

test('parses a deemed-university numbered list and joins wrapped lines', () => {
  const [sec] = findLabSections(normalizeSyllabusText(DEEMED));
  const ex = parseExperimentsHeuristic(sec.text);
  assert.equal(ex.length, 3);
  assert.equal(ex[1].statement, 'Implement a queue using linked lists\nand perform insert and delete.');
  assert.doesNotMatch(ex[2].statement, /CO1/);
});

test('parseAiResponse tolerates code fences and rejects junk', () => {
  assert.equal(parseAiResponse('```json\n{"experiments":[{"number":1,"statement":"A"}]}\n```').length, 1);
  assert.deepEqual(parseAiResponse('sorry, I cannot'), []);
  assert.deepEqual(parseAiResponse('{"experiments":[{"number":1}]}'), []);
});

test('verifyVerbatim flags paraphrased text but ignores spacing and case', () => {
  const src = 'Implement a stack using arrays.';
  assert.equal(verifyVerbatim({ statement: 'implement a  STACK using arrays' }, src).verbatim, true);
  const bad = verifyVerbatim({ statement: 'Build a stack with an array.' }, src);
  assert.equal(bad.verbatim, false);
  assert.equal(bad.reviewReasons.length, 1);
});

test('extractExperiments replaces a paraphrased AI item with the printed text', async () => {
  const ai = async () => JSON.stringify({ experiments: [
    { number: 1, statement: 'Implement a stack using arrays.' },
    { number: 2, statement: 'Make a queue with a linked list.' },
    { number: 3, statement: 'Implement binary search tree traversals.', latex: '' },
  ] });
  const r = await extractExperiments(DEEMED, { ai });
  assert.equal(r.method, 'ai+verify');
  assert.equal(r.experiments[1].statement, 'Implement a queue using linked lists\nand perform insert and delete.');
  assert.equal(r.experiments[1].needsReview, true);
  assert.equal(r.experiments[0].needsReview, false);
});

test('extractExperiments falls back to the parser when the AI fails', async () => {
  const r = await extractExperiments(DEEMED, { ai: async () => { throw new Error('429'); } });
  assert.equal(r.method, 'parser');
  assert.equal(r.experiments.length, 3);
  assert.ok(r.warnings.some(w => /AI extraction failed/.test(w)));
});

test('warns about gaps in numbering and empty scanned text', async () => {
  const r = await extractExperiments('LIST OF EXPERIMENTS\n1. Write a stack program.\n2. Write a queue program.\n4. Write a tree program.');
  assert.ok(r.warnings.some(w => /missing/.test(w)) || r.experiments.length === 2);
  const empty = await extractExperiments('');
  assert.ok(empty.warnings.some(w => /scanned/.test(w)));
});

test('looksScanned detects a thin text layer', () => {
  assert.equal(looksScanned(['', ' ', 'x']), true);
  assert.equal(looksScanned(['Week 1: Write a C program to print hello world in the terminal.']), false);
});

import { createGroqChat } from '../lib/groq-chat.mjs';

test('groq client is disabled without a real key and sends temperature 0', async () => {
  assert.equal(createGroqChat({ apiKey: '' }), null);
  assert.equal(createGroqChat({ apiKey: 'gsk_mock_production_key_1' }), null);
  let sent;
  const chat = createGroqChat({ apiKey: 'k', fetchImpl: async (_u, init) => { sent = JSON.parse(init.body); return { ok: true, json: async () => ({ choices: [{ message: { content: '{"experiments":[]}' } }] }) }; } });
  assert.equal(await chat([{ role: 'user', content: 'x' }]), '{"experiments":[]}');
  assert.equal(sent.temperature, 0);
});
