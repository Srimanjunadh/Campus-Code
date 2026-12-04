// The AI-written Description and Algorithm of a lab record page.
// Run: node --test scripts/test-record-writeup.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { writeupPrompt, parseWriteup } from '../lib/record-writeup.mjs';
import { labRecord } from '../lib/lab-record.mjs';
import { recordHtml } from '../public/lab-record-screen.mjs';

test('the prompt carries the experiment and the student\'s own program', () => {
  const [, user] = writeupPrompt({ experiment: { statement: 'Write a program to reverse a string.' }, code: 'for (i = 0; i < n; i++)', language: 'c' });
  assert.match(user.content, /reverse a string/);
  assert.match(user.content, /for \(i = 0; i < n; i\+\+\)/);
  assert.match(user.content, /THIS program/);
});

test('a usable reply becomes a description and numbered steps; anything else is refused', () => {
  const w = parseWriteup(JSON.stringify({ description: '  Reverses   a string. ', algorithm: ['Step 1: Start', '2. Read s', '3) Swap ends', 'Stop'] }));
  assert.deepEqual(w, { aim: null, description: 'Reverses a string.', algorithm: ['Start', 'Read s', 'Swap ends', 'Stop'], coding: null, codingReason: null });
  const marked = parseWriteup(JSON.stringify({ description: 'd', algorithm: ['Start', 'Stop'], coding: 9, codingReason: ' Clear names. ' }));
  assert.deepEqual([marked.coding, marked.codingReason], [5, 'Clear names.'], 'the coding mark is kept between 0 and 5');
  assert.equal(parseWriteup('not json'), null);
  assert.equal(parseWriteup(JSON.stringify({ description: 'x', algorithm: ['only one'] })), null);
  assert.equal(parseWriteup(JSON.stringify({ description: '', algorithm: ['a', 'b'] })), null);
});

test('the page shows Description and Algorithm before the program, escaped', () => {
  const r = labRecord({
    lab: { id: 'l', name: 'C Lab' }, student: { id: 's1', fullName: 'A', rollNumber: 'R1' },
    experiments: [{ id: 'e1', number: 1, title: 'Rev' }],
    submissions: [{ id: 'sub1', userId: 's1', experimentId: 'e1', stage: 'LAB', sourceCode: 'PROGRAM_TEXT', language: 'c', scorePct: 100, submittedAt: '2027-01-05T10:00:00Z' }],
    vivas: [{ experimentId: 'e1', studentId: 's1', mark: { value: 4, outOf: 5 } }], statuses: { e1: 'COMPLETED' }
  });
  assert.equal(r.entries[0].program.id, 'sub1');
  const waiting = recordHtml(r);
  assert.match(waiting, /Being written/);
  r.entries[0].writeup = { description: 'Swaps <ends>.', algorithm: ['Start', 'Read <s>', 'Stop'] };
  const html = recordHtml(r);
  assert.match(waiting, /Aim:<\/p>\s*<p class="indent">To rev\.<\/p>/, 'without a written aim, one is made from the question');
  assert.ok(html.indexOf('Aim:') < html.indexOf('Description:') && html.indexOf('Description:') < html.indexOf('Algorithm:') && html.indexOf('Algorithm:') < html.indexOf('PROGRAM_TEXT'));
  assert.match(html, /<li>Read &lt;s&gt;<\/li>/);
  assert.match(html, /Swaps &lt;ends&gt;\./);
});
