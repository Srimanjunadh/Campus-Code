// Tests for lib/ownership.mjs -- where a newly created record belongs.
//
// The defects these guard against created real records at the wrong institution. A lecturer
// at Apex Institute registering a student created that student at CampusCode, in CampusCode's
// Computer Science department, in CampusCode's Section A, because the three fields were
// filled in by `|| 'ten-1'`, `|| 'dept-cs'` and a substring test on a section name.
//
// Run: node --test scripts/test-ownership.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ownershipFor, rollNumberTaken, emailTaken } from '../lib/ownership.mjs';

const store = () => ({
  tenants: [
    { id: 'uni-a', name: 'A University' },
    { id: 'uni-b', name: 'B Institute' }
  ],
  departments: [
    { id: 'a-cs', tenantId: 'uni-a', name: 'Computer Science' },
    { id: 'a-me', tenantId: 'uni-a', name: 'Mechanical' },
    { id: 'b-cs', tenantId: 'uni-b', name: 'Computer Science' }
  ],
  classes: [
    { id: 'a-cls-1', tenantId: 'uni-a', departmentId: 'a-cs', name: 'Section A' },
    { id: 'a-cls-2', tenantId: 'uni-a', departmentId: 'a-cs', name: 'Section B' },
    { id: 'a-cls-me', tenantId: 'uni-a', departmentId: 'a-me', name: 'Mech Section A' },
    // Same human-readable name as a-cls-1, at the other university. The old substring test
    // could not tell these apart at all.
    { id: 'b-cls-1', tenantId: 'uni-b', departmentId: 'b-cs', name: 'Section A' }
  ],
  users: [
    { id: 'a-stu-1', role: 'STUDENT', tenantId: 'uni-a', rollNumber: 'CS-001', email: 'one@a.edu' },
    { id: 'b-stu-1', role: 'STUDENT', tenantId: 'uni-b', rollNumber: 'CS-001', email: 'one@b.edu' }
  ]
});

const lecturerA = { id: 'a-staff', role: 'FACULTY', tenant_id: 'uni-a', department_id: 'a-cs' };
const lecturerB = { id: 'b-staff', role: 'FACULTY', tenant_id: 'uni-b', department_id: 'b-cs' };
const root = { id: 'root', role: 'SUPER_ADMIN', tenant_id: null };

test('a new record joins the actor\'s own university and department', () => {
  const r = ownershipFor(store(), { actor: lecturerA });
  assert.equal(r.ok, true);
  assert.equal(r.tenantId, 'uni-a');
  assert.equal(r.departmentId, 'a-cs');
  assert.equal(r.classId, null, 'no class was asked for, so none is invented');
});

test('an actor with no university cannot create a record anywhere', () => {
  // This is the defect itself. `user.tenant_id || "ten-1"` turned exactly this case into one
  // particular university, and that is how records came to be filed at the wrong institution.
  const nowhere = { id: 'ghost', role: 'FACULTY', tenant_id: null };
  const r = ownershipFor(store(), { actor: nowhere });
  assert.equal(r.ok, false);
  assert.match(r.error, /not attached to a university/);

  assert.equal(ownershipFor(store(), {}).ok, false, 'and nor can nobody');
});

test('a lecturer cannot file a record at another university, even by asking plainly', () => {
  const r = ownershipFor(store(), { actor: lecturerA, tenantId: 'uni-b' });
  assert.equal(r.ok, false);
  assert.match(r.error, /another university/);

  // And the refusal is explicit rather than a silent substitution of her own university. A
  // route that quietly used uni-a here would report success for something it had not done.
  assert.notEqual(r.tenantId, 'uni-a');
});

test('a super administrator must name a university rather than defaulting to one', () => {
  const vague = ownershipFor(store(), { actor: root });
  assert.equal(vague.ok, false);
  assert.match(vague.error, /Choose a university/);

  const named = ownershipFor(store(), { actor: root, tenantId: 'uni-b' });
  assert.equal(named.ok, true);
  assert.equal(named.tenantId, 'uni-b');
});

test('an unknown university or department is an error, not a fallback', () => {
  assert.match(ownershipFor(store(), { actor: root, tenantId: 'uni-zzz' }).error, /not found/);
  assert.match(
    ownershipFor(store(), { actor: lecturerA, departmentId: 'nope' }).error, /not found/);
});

test('a department at another university is refused', () => {
  const r = ownershipFor(store(), { actor: root, tenantId: 'uni-a', departmentId: 'b-cs' });
  assert.equal(r.ok, false);
  assert.match(r.error, /another university/);
});

test('a lecturer cannot file a record into another department of her own university', () => {
  const r = ownershipFor(store(), { actor: lecturerA, departmentId: 'a-me' });
  assert.equal(r.ok, false);
  assert.match(r.error, /another department/);
});

test('a class name is resolved within the university, never across it', () => {
  // Both universities have a class called "Section A". The code this replaces tested
  // `className.includes('Section B') ? 'cls-2' : 'cls-1'`, which cannot tell them apart and
  // always answered with one university's class.
  const a = ownershipFor(store(), { actor: lecturerA, className: 'Section A' });
  assert.equal(a.ok, true);
  assert.equal(a.classId, 'a-cls-1');

  const b = ownershipFor(store(), { actor: lecturerB, className: 'Section A' });
  assert.equal(b.ok, true);
  assert.equal(b.classId, 'b-cls-1', 'the same name resolves to her own university\'s class');

  assert.notEqual(a.classId, b.classId);
});

test('a class name nobody recognises is an error, not Section A', () => {
  // The substring test resolved every one of these to 'cls-1'.
  for (const name of ['Section C', 'AIT Section 1', 'Section', 'Secton B', '  ', 'B.Tech CSE']) {
    const r = ownershipFor(store(), { actor: lecturerA, className: name });
    if (!String(name).trim()) {
      // An empty name asked for no class, which is different from asking for one that does
      // not exist.
      assert.equal(r.ok, true, 'an empty name is not a request for a class');
      assert.equal(r.classId, null);
      continue;
    }
    assert.equal(r.ok, false, `"${name}" must not resolve to a class`);
    assert.match(r.error, /No class called/);
  }
});

test('a class name is matched exactly, not by substring', () => {
  // "Section B" is a substring of nothing here, but "Mech Section A" contains "Section A".
  // A substring match would make the two ambiguous; an exact one does not.
  const r = ownershipFor(store(), { actor: lecturerA, className: 'Mech Section A' });
  // Her department is a-cs and that class is a-me's, so this is refused on the department
  // rather than silently accepted.
  assert.equal(r.ok, false);
  assert.match(r.error, /different department/);
});

test('case and surrounding space do not change which class is meant', () => {
  for (const name of ['section a', '  Section A  ', 'SECTION A']) {
    const r = ownershipFor(store(), { actor: lecturerA, className: name });
    assert.equal(r.ok, true, `"${name}" names a real class`);
    assert.equal(r.classId, 'a-cls-1');
  }
});

test('a class at another university is refused even when named by id', () => {
  const r = ownershipFor(store(), { actor: lecturerA, classId: 'b-cls-1' });
  assert.equal(r.ok, false);
  assert.match(r.error, /not found in this university/);
});

test('requireClass refuses a record that needs a class and has none', () => {
  assert.equal(ownershipFor(store(), { actor: lecturerA }).ok, true);
  const r = ownershipFor(store(), { actor: lecturerA, requireClass: true });
  assert.equal(r.ok, false);
  assert.match(r.error, /Choose a class/);
});

test('a roll number is unique within a university, not across the platform', () => {
  const s = store();
  // CS-001 exists at both universities already, which is legitimate and which the old
  // platform-wide check made impossible. The database index agrees: it is on
  // (tenant_id, upper(roll_number)).
  assert.equal(rollNumberTaken(s, { tenantId: 'uni-a', rollNumber: 'CS-001' }), true);
  assert.equal(rollNumberTaken(s, { tenantId: 'uni-b', rollNumber: 'CS-001' }), true);
  assert.equal(rollNumberTaken(s, { tenantId: 'uni-a', rollNumber: 'CS-002' }), false,
    'a number nobody at this university holds is free');

  // A third university could number somebody CS-001 without colliding with either.
  assert.equal(rollNumberTaken(s, { tenantId: 'uni-c', rollNumber: 'CS-001' }), false);

  // Case and space do not let a duplicate through.
  assert.equal(rollNumberTaken(s, { tenantId: 'uni-a', rollNumber: ' cs-001 ' }), true);

  // Editing a student does not collide with themselves.
  assert.equal(
    rollNumberTaken(s, { tenantId: 'uni-a', rollNumber: 'CS-001', excludeUserId: 'a-stu-1' }),
    false);

  assert.equal(rollNumberTaken(s, { tenantId: 'uni-a', rollNumber: '' }), false);
  assert.equal(rollNumberTaken(s, { rollNumber: 'CS-001' }), false, 'no university, no answer');
});

test('an email address is unique across the whole platform', () => {
  // Unlike the roll number, and on purpose: this is what somebody signs in with, and two
  // accounts sharing one would make the sign-in ambiguous.
  const s = store();
  assert.equal(emailTaken(s, { email: 'one@a.edu' }), true);
  assert.equal(emailTaken(s, { email: 'ONE@A.EDU' }), true, 'case does not create a new account');
  assert.equal(emailTaken(s, { email: ' one@b.edu ' }), true);
  assert.equal(emailTaken(s, { email: 'two@a.edu' }), false);
  assert.equal(emailTaken(s, { email: 'one@a.edu', excludeUserId: 'a-stu-1' }), false);
  assert.equal(emailTaken(s, { email: '' }), false);
});

test('the class\'s own department outranks a guess when none was named', () => {
  // A section belongs to a department by definition, so where the caller named no department
  // the class's is the better answer.
  const s = store();
  const r = ownershipFor(s, { actor: root, tenantId: 'uni-a', classId: 'a-cls-me' });
  assert.equal(r.ok, true);
  assert.equal(r.resolvedDepartmentId, 'a-me');
});
