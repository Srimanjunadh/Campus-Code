// Tests for lib/tenant-scope.mjs -- who may see which records.
// Run: node --test scripts/test-tenant-scope.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  tenantIdOf, departmentIdOf, actorTenantId, actorDepartmentId,
  sameTenant, visibleTo, scopeToTenant, scopeByParent, coursesForStaff
} from '../lib/tenant-scope.mjs';

// profile() hands routes an actor spelled in snake_case; records are camelCase. Both shapes
// appear below on purpose, because mixing them up is what made this file necessary.
const hodA = { id: 'usr-hod-a', role: 'HOD', tenant_id: 'ten-1', department_id: 'dept-cs' };
const hodB = { id: 'usr-hod-b', role: 'HOD', tenant_id: 'ten-2', department_id: 'dept-ait-cs' };
const facA = { id: 'usr-fac-a', role: 'FACULTY', tenant_id: 'ten-1', department_id: 'dept-cs' };
const facB = { id: 'usr-fac-b', role: 'FACULTY', tenant_id: 'ten-2', department_id: 'dept-ait-cs' };
const stuA = { id: 'usr-stu-a', role: 'STUDENT', tenant_id: 'ten-1', department_id: 'dept-cs' };
const root = { id: 'usr-root', role: 'SUPER_ADMIN', tenant_id: null, department_id: null };

const courseA1 = { id: 'crs-1', tenantId: 'ten-1', departmentId: 'dept-cs', facultyId: 'usr-fac-a' };
const courseA2 = { id: 'crs-2', tenantId: 'ten-1', departmentId: 'dept-ds', facultyId: 'usr-fac-x' };
const courseB1 = { id: 'crs-5', tenantId: 'ten-2', departmentId: 'dept-ait-cs', facultyId: 'usr-fac-b' };

test('1 - both spellings of a tenant are read', () => {
  assert.equal(tenantIdOf({ tenantId: 'ten-1' }), 'ten-1');
  assert.equal(tenantIdOf({ tenant_id: 'ten-1' }), 'ten-1', 'as it comes back from Postgres');
  assert.equal(tenantIdOf({}), null);
  assert.equal(tenantIdOf(null), null);
  assert.equal(departmentIdOf({ department_id: 'dept-cs' }), 'dept-cs');
  assert.equal(actorTenantId(hodA), 'ten-1', 'the actor is snake_case');
  assert.equal(actorDepartmentId(hodA), 'dept-cs');
});

test('2 - a tenantId of null is not confused with one of 0 or empty', () => {
  // ?? rather than ||, so a falsy-but-real id survives. Ids are strings here, but a route
  // reading a numeric column should not have its tenant 0 silently become null.
  assert.equal(tenantIdOf({ tenantId: 0 }), 0);
  assert.equal(tenantIdOf({ tenantId: '' }), '');
});

test('3 - the breach this file exists to stop: staff of one university, records of another', () => {
  assert.equal(visibleTo(hodB, courseA1), false, 'an Apex head of department sees no CampusCode course');
  assert.equal(visibleTo(facB, courseA1), false, 'nor an Apex lecturer');
  assert.equal(visibleTo(hodA, courseB1), false, 'and the reverse');
});

test('4 - staff see their own university', () => {
  assert.equal(visibleTo(hodA, courseA1), true);
  assert.equal(visibleTo(facA, courseA1), true);
  assert.equal(visibleTo(stuA, courseA1), true);
});

test('5 - a super administrator crosses universities, because that is the job', () => {
  assert.equal(visibleTo(root, courseA1), true);
  assert.equal(visibleTo(root, courseB1), true);
  assert.equal(sameTenant(root, { tenantId: 'anything' }), true);
});

test('6 - a head of department is confined to their department', () => {
  assert.equal(visibleTo(hodA, courseA1), true, 'dept-cs is theirs');
  assert.equal(visibleTo(hodA, courseA2), false, 'dept-ds is not, though the university is');
});

test('7 - a record with no department is university-wide, not another department’s', () => {
  // An announcement or a certificate template belongs to the university rather than to one
  // department. Treating a missing department as "not mine" would hide it from everyone.
  assert.equal(visibleTo(hodA, { tenantId: 'ten-1' }), true);
  assert.equal(visibleTo(hodA, { tenantId: 'ten-1', departmentId: null }), true);
  assert.equal(visibleTo(hodB, { tenantId: 'ten-1' }), false, 'but still only their own university');
});

test('8 - a faculty member is not narrowed to their own department', () => {
  // Faculty often teach across departments; the route that cares narrows by course instead.
  assert.equal(visibleTo(facA, courseA2), true);
});

test('9 - nothing is visible when either side has no tenant', () => {
  // The important half: an actor with no tenant must not be the one who sees everything.
  // The old code's `|| user.role === 'HOD'` was permissive in exactly this way.
  assert.equal(sameTenant({ id: 'x', role: 'HOD' }, courseA1), false, 'an unscoped session sees nothing');
  assert.equal(sameTenant(facA, { id: 'orphan' }), false, 'a record with no tenant is not mine');
  assert.equal(sameTenant(null, courseA1), false);
  assert.equal(sameTenant(undefined, courseA1), false);
});

test('10 - scopeToTenant keeps only what the actor may see', () => {
  const all = [courseA1, courseA2, courseB1];
  assert.deepEqual(scopeToTenant(facA, all).map(c => c.id), ['crs-1', 'crs-2']);
  assert.deepEqual(scopeToTenant(facB, all).map(c => c.id), ['crs-5']);
  assert.deepEqual(scopeToTenant(hodA, all).map(c => c.id), ['crs-1'], 'department too');
  assert.deepEqual(scopeToTenant(root, all).map(c => c.id), ['crs-1', 'crs-2', 'crs-5']);
});

test('11 - scopeToTenant copes with a missing list rather than throwing', () => {
  assert.deepEqual(scopeToTenant(facA, undefined), []);
  assert.deepEqual(scopeToTenant(facA, null), []);
});

test('12 - a record is scoped through the parent that holds the tenant', () => {
  // A submission carries no tenant; the assessment it belongs to carries one.
  const assessments = [{ id: 'asm-1', tenantId: 'ten-1' }, { id: 'asm-5', tenantId: 'ten-2' }];
  const subs = [{ id: 's1', assessmentId: 'asm-1' }, { id: 's2', assessmentId: 'asm-5' }];
  const resolve = s => assessments.find(a => a.id === s.assessmentId) || null;

  assert.deepEqual(scopeByParent(facA, subs, resolve).map(s => s.id), ['s1']);
  assert.deepEqual(scopeByParent(facB, subs, resolve).map(s => s.id), ['s2']);
});

test('13 - an orphan is dropped, not kept', () => {
  // The case where being permissive leaks: a submission whose assessment has been deleted.
  const subs = [{ id: 's9', assessmentId: 'asm-gone' }];
  assert.deepEqual(scopeByParent(facA, subs, () => null), []);
  assert.deepEqual(scopeByParent(root, subs, () => null), [], 'not even for a super administrator');
});

test('14 - coursesForStaff replaces the line that caused the breach', () => {
  // The original was:
  //   c.facultyId === user.id || user.role === 'SUPER_ADMIN' || user.role === 'HOD'
  // which handed every course in every university to anyone holding either role.
  const all = [courseA1, courseA2, courseB1];

  assert.deepEqual(coursesForStaff(facA, all).map(c => c.id), ['crs-1'], 'the courses they teach');
  assert.deepEqual(coursesForStaff(facB, all).map(c => c.id), ['crs-5']);
  assert.deepEqual(coursesForStaff(hodA, all).map(c => c.id), ['crs-1'], 'their department’s');
  assert.deepEqual(coursesForStaff(hodB, all).map(c => c.id), ['crs-5']);
  assert.deepEqual(coursesForStaff(root, all).map(c => c.id), ['crs-1', 'crs-2', 'crs-5']);
});

test('15 - coursesForStaff reads a faculty id in either spelling', () => {
  const snake = { id: 'crs-9', tenant_id: 'ten-1', department_id: 'dept-cs', faculty_id: 'usr-fac-a' };
  assert.deepEqual(coursesForStaff(facA, [snake]).map(c => c.id), ['crs-9']);
});

test('16 - coursesForStaff gives a student nothing, so a caller cannot misuse it', () => {
  // It is about staff entitlement. A student's courses come from their enrolment, and
  // returning their whole university's catalogue here would be the wrong answer.
  assert.deepEqual(coursesForStaff(stuA, [courseA1, courseA2]), []);
  assert.deepEqual(coursesForStaff(null, [courseA1]), []);
});
