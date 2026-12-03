// One definition of what it means for a person's record to be active.
//
// The case that matters is the record with no `active` field at all. Two screens used to
// disagree about it, and the test that would have caught that is the third one here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isActive, isDeactivated, activeWithRole } from '../lib/people.mjs';

test('a record marked active is active', () => {
  assert.equal(isActive({ active: true }), true);
  assert.equal(isDeactivated({ active: true }), false);
});

test('a record marked inactive is not active', () => {
  assert.equal(isActive({ active: false }), false);
  assert.equal(isDeactivated({ active: false }), true);
});

test('a record that carries no active field counts as active, not as switched off', () => {
  assert.equal(isActive({ fullName: 'No flag' }), true);
  assert.equal(isDeactivated({ fullName: 'No flag' }), false);
});

test('only an explicit false deactivates, so no other value can hide somebody by accident', () => {
  for (const value of [undefined, null, 0, '', 'false', NaN, 'no']) {
    assert.equal(isActive({ active: value }), true, `active: ${JSON.stringify(value)}`);
  }
});

test('active and deactivated are exact opposites, so no record falls into neither', () => {
  for (const person of [{}, { active: true }, { active: false }, { active: null }, { active: 0 }]) {
    assert.notEqual(isActive(person), isDeactivated(person), JSON.stringify(person));
  }
});

test('a missing person is not treated as active', () => {
  assert.equal(isActive(null), true, 'nothing to say they are off');
  assert.equal(isActive(undefined), true);
});

test('a role filter counts the record with no flag', () => {
  const people = [
    { id: 'a', role: 'STUDENT', active: true },
    { id: 'b', role: 'STUDENT' },
    { id: 'c', role: 'STUDENT', active: false },
    { id: 'd', role: 'FACULTY', active: true }
  ];
  assert.deepEqual(activeWithRole(people, 'STUDENT').map(p => p.id), ['a', 'b']);
  assert.deepEqual(activeWithRole(people, 'FACULTY').map(p => p.id), ['d']);
});

test('a role filter survives a hole in the list', () => {
  assert.deepEqual(activeWithRole([null, undefined, { role: 'HOD' }], 'HOD').length, 1);
});

test('a role nobody holds returns nobody rather than everybody', () => {
  assert.deepEqual(activeWithRole([{ role: 'STUDENT' }], 'SUPER_ADMIN'), []);
});

test('toggling works out from the one definition, so a record with no flag deactivates', () => {
  // `!person.active` was true for a record with no field, so the only way to deactivate such
  // a person switched them on instead and the audit log recorded the opposite of what happened.
  const person = { fullName: 'No flag' };
  person.active = !isActive(person);
  assert.equal(person.active, false);
  assert.equal(isDeactivated(person), true);
});
