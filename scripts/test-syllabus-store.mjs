import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractExperiments } from '../lib/syllabus-extract.mjs';
import { buildSyllabusDraft, applyFacultyEdits, confirmSyllabus, titleFromStatement, syllabusSummary } from '../lib/syllabus-store.mjs';

const TEXT = `DATA STRUCTURES LABORATORY
LIST OF PRACTICALS
1. Implement a stack using arrays.
2. Implement a queue using linked lists
   and perform insert and delete.
3. Implement binary search tree traversals.
Course Outcomes
CO1: Students will be able to implement linear data structures.`;

const lab = { id: 'lab-1', departmentId: 'dept-cs', tenantId: 't1' };
const faculty = { id: 'usr-faculty', tenant_id: 't1' };

async function draft() {
  const extraction = await extractExperiments(TEXT);
  return buildSyllabusDraft({ extraction, rawText: TEXT, lab, meta: { fileName: 'ds.pdf', regulation: 'R23' }, user: faculty });
}

test('a draft keeps the experiments verbatim and starts in review', async () => {
  const d = await draft();
  assert.equal(d.status, 'REVIEW');
  assert.equal(d.regulation, 'R23');
  assert.equal(d.experiments.length, 3);
  assert.equal(d.experiments[0].statement, 'Implement a stack using arrays.');
  assert.ok(d.experiments.every(e => e.verbatim));
  assert.equal('extractedText' in syllabusSummary(d), false);
});

test('faculty edits are re-checked against the PDF and marked as edited', async () => {
  const d = await draft();
  const list = d.experiments.map(e => ({ ...e }));
  list[0].statement = 'Build a stack.';
  list.reverse();
  const { draft: out, error } = applyFacultyEdits(d, list);
  assert.equal(error, undefined);
  const edited = out.experiments.at(-1);
  assert.equal(edited.statement, 'Build a stack.');
  assert.equal(edited.verbatim, false);
  assert.equal(edited.editedByFaculty, true);
  assert.equal(out.experiments[0].editedByFaculty, false);
});

test('edits reject empty text and confirmed drafts', async () => {
  const d = await draft();
  assert.match(applyFacultyEdits(d, [{ statement: '  ' }]).error, /no text/);
  d.status = 'CONFIRMED';
  assert.match(applyFacultyEdits(d, []).error, /no longer in review/);
});

test('confirming creates locked syllabus experiments and supersedes the old syllabus', async () => {
  const old = await draft();
  const store = { syllabi: [old], experiments: [{ id: 'seed-1', labId: 'lab-1' }], submissions: [] };
  confirmSyllabus(store, old.id, faculty);
  const fresh = await draft();
  store.syllabi.push(fresh);
  store.submissions.push({ experimentId: `exp-${old.id}-2`, userId: 's1' });

  const r = confirmSyllabus(store, fresh.id, faculty);
  assert.equal(r.created.length, 3);
  assert.equal(r.archived, 1);
  assert.equal(r.removed, 2);
  assert.equal(old.status, 'SUPERSEDED');
  assert.equal(fresh.status, 'CONFIRMED');
  assert.ok(r.created.every(e => e.status === 'LOCKED' && e.openAt === null && e.source === 'SYLLABUS'));
  assert.ok(store.experiments.some(e => e.id === 'seed-1'), 'experiments not from a syllabus are left alone');
  assert.equal(store.experiments.find(e => e.id === `exp-${old.id}-2`).status, 'ARCHIVED');
  assert.equal(confirmSyllabus(store, fresh.id, faculty).status, 409);
});

test('titles come from the first sentence', () => {
  assert.equal(titleFromStatement('i) Write a C program to find the sum. Then print it.'), 'Write a C program to find the sum');
  assert.ok(titleFromStatement('word '.repeat(40)).endsWith('…'));
});
