// Tests for lib/student-remarks.mjs.
//
// POST /api/faculty/students/:id/remarks read the remark out of the body, stored nothing,
// wrote an audit entry saying it had saved a confidential academic remark, and answered
// "saved". The textarea is filled from `st.remarks`, so the lecturer reopened the student and
// found it empty, while the audit trail said otherwise.
//
// Run: node --test scripts/test-student-remarks.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recordRemark, remarksFor, latestRemark } from '../lib/student-remarks.mjs';

const STUDENT = { id: 'u1', tenantId: 'ten-1', role: 'STUDENT', fullName: 'Asha' };
const OTHER = { id: 'x1', tenantId: 'ten-2', role: 'STUDENT', fullName: 'Ravi' };
const TEACHER = { id: 'f1', tenantId: 'ten-1', role: 'FACULTY', fullName: 'Prof. Anjali Singh' };

test('a remark that was written can be read back', () => {
  // The whole defect in one assertion: the old route returned success and this was empty.
  const store = {};
  recordRemark(store, { student: STUDENT, author: TEACHER, remarks: 'Struggling with recursion.' });

  const back = latestRemark(store, TEACHER, 'u1');
  assert.equal(back.remarks, 'Struggling with recursion.');
  assert.equal(back.authorId, 'f1');
  assert.equal(back.authorName, 'Prof. Anjali Singh', 'and who wrote it is recorded');
  assert.equal(back.tenantId, 'ten-1');
  assert.ok(back.createdAt, 'and when');
});

test('the remark is kept off the student record', () => {
  // These are confidential to staff. On the student's own record, any route serving a student
  // their profile would return them.
  const store = {};
  const student = { ...STUDENT };
  recordRemark(store, { student, author: TEACHER, remarks: 'Confidential.' });

  assert.equal(student.remarks, undefined, 'the student record is untouched');
  assert.equal(store.studentRemarks.length, 1, 'it is in its own collection');
});

test('an empty remark stores nothing rather than an empty record', () => {
  const store = {};
  assert.equal(recordRemark(store, { student: STUDENT, author: TEACHER, remarks: '   ' }), null);
  assert.equal(recordRemark(store, { student: STUDENT, author: TEACHER, remarks: null }), null);
  assert.deepEqual(store.studentRemarks ?? [], []);
});

test('a recommendation alone is worth storing', () => {
  const store = {};
  const rec = recordRemark(store, { student: STUDENT, author: TEACHER, recommendation: 'Extra practice on arrays' });
  assert.equal(rec.recommendation, 'Extra practice on arrays');
  assert.equal(rec.remarks, null, 'and the absent half is null, not an empty string');
});

test('history is kept, newest first, rather than overwritten', () => {
  const store = {};
  recordRemark(store, { student: STUDENT, author: TEACHER, remarks: 'First', now: '2026-03-01T09:00:00Z' });
  recordRemark(store, { student: STUDENT, author: TEACHER, remarks: 'Second', now: '2026-03-05T09:00:00Z' });

  assert.deepEqual(remarksFor(store, TEACHER, 'u1').map(r => r.remarks), ['Second', 'First']);
  assert.equal(latestRemark(store, TEACHER, 'u1').remarks, 'Second',
    'the screen fills one box, so it gets the current one');
});

test('a remark about another university is not returned', () => {
  const store = {};
  recordRemark(store, { student: STUDENT, author: TEACHER, remarks: 'Mine' });
  recordRemark(store, { student: OTHER, author: { id: 'f9', tenantId: 'ten-2', role: 'FACULTY' }, remarks: 'Theirs' });

  assert.deepEqual(remarksFor(store, TEACHER, 'x1'), [],
    "another university's student has no remarks visible here");
  assert.equal(remarksFor(store, TEACHER, 'u1').length, 1);
});

test('a platform administrator is not bound to one university', () => {
  const store = {};
  const admin = { id: 'a', role: 'SUPER_ADMIN', tenantId: null };
  recordRemark(store, { student: OTHER, author: { id: 'f9', tenantId: 'ten-2', role: 'FACULTY' }, remarks: 'Theirs' });
  assert.equal(remarksFor(store, admin, 'x1').length, 1);
});

test('no remarks reads as none, not as an empty remark', () => {
  const store = { studentRemarks: [] };
  assert.equal(latestRemark(store, TEACHER, 'u1'), null,
    "an empty string would be indistinguishable from one somebody cleared");
  assert.deepEqual(remarksFor(store, TEACHER, 'u1'), []);
  assert.deepEqual(remarksFor(store, TEACHER, null), []);
  assert.deepEqual(remarksFor({}, TEACHER, 'u1'), []);
});

test('a remark with no student or no author is refused', () => {
  const store = {};
  assert.equal(recordRemark(store, { student: null, author: TEACHER, remarks: 'x' }), null);
  assert.equal(recordRemark(store, { student: STUDENT, author: null, remarks: 'x' }), null);
  assert.equal(recordRemark(null, { student: STUDENT, author: TEACHER, remarks: 'x' }), null);
  assert.deepEqual(store.studentRemarks ?? [], [], 'nothing half-written');
});
