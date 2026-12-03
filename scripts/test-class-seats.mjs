import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seatState, placeStudent, fillFromWaitlist, setCapacity, waitlistOf } from '../lib/class-seats.mjs';

const stu = (id, extra = {}) => ({ id, role: 'STUDENT', active: true, fullName: id, ...extra });

test('a class takes students up to its seats, then keeps a waitlist in order', () => {
  const cls = { id: 'c', name: 'A', maxCapacity: 2 };
  const users = [stu('a', { classId: 'c' })];
  const b = stu('b'); users.push(b);
  assert.equal(placeStudent(cls, users, b).placed, 'ENROLLED');
  const c = stu('c1'); users.push(c);
  assert.deepEqual(placeStudent(cls, users, c, new Date('2026-12-01')), { placed: 'WAITLISTED', position: 1 });
  const d = stu('d'); users.push(d);
  assert.equal(placeStudent(cls, users, d, new Date('2026-12-02')).position, 2);
  assert.deepEqual(seatState(cls, users), { capacity: 2, used: 2, left: 0, waiting: 2 });
  assert.deepEqual(waitlistOf(users, 'c').map(u => u.id), ['c1', 'd']);
});

test('a freed seat or more seats go to the waitlist, oldest first', () => {
  const cls = { id: 'c', name: 'A', maxCapacity: 1 };
  const users = [stu('a', { classId: 'c' }), stu('w2', { waitlistClassId: 'c', waitlistedAt: '2026-12-02' }), stu('w1', { waitlistClassId: 'c', waitlistedAt: '2026-12-01' })];
  assert.deepEqual(fillFromWaitlist(cls, users), []);
  users[0].active = false;
  assert.deepEqual(fillFromWaitlist(cls, users).map(u => u.id), ['w1']);
  assert.equal(users[2].classId, 'c');
  assert.equal(setCapacity(cls, users, 2).moved[0].id, 'w2');
  assert.equal(seatState(cls, users).waiting, 0);
});

test('seats cannot drop below the students already in the class', () => {
  const cls = { id: 'c', name: 'A', maxCapacity: 5 };
  const users = [stu('a', { classId: 'c' }), stu('b', { classId: 'c' })];
  assert.match(setCapacity(cls, users, 1).error, /already in this class/);
  assert.match(setCapacity(cls, users, 'x').error, /whole number/);
  assert.equal(cls.maxCapacity, 5);
});

test('no seat limit means everyone gets in', () => {
  const cls = { id: 'c', name: 'A' };
  const s = stu('a');
  assert.equal(placeStudent(cls, [s], s).placed, 'ENROLLED');
  assert.equal(seatState(cls, [s]).left, null);
});
