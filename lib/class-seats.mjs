// Class seats: faculty set how many students a class takes. A student who registers for a
// full class goes on its waitlist and gets the next free seat, first come first served.
// A class with no seat limit set takes everyone.
import { isActive } from './people.mjs';

const inClass = (users, classId) => users.filter(u => u.role === 'STUDENT' && isActive(u) && u.classId === classId);

/** The waitlist of a class, oldest first. */
export function waitlistOf(users, classId) {
  return users
    .filter(u => u.role === 'STUDENT' && isActive(u) && !u.classId && u.waitlistClassId === classId)
    .sort((a, b) => String(a.waitlistedAt).localeCompare(String(b.waitlistedAt)));
}

export function seatState(cls, users) {
  const capacity = Number.isInteger(cls.maxCapacity) && cls.maxCapacity > 0 ? cls.maxCapacity : null;
  const used = inClass(users, cls.id).length;
  return { capacity, used, left: capacity === null ? null : Math.max(0, capacity - used), waiting: waitlistOf(users, cls.id).length };
}

/** Put a new student in the class, or on its waitlist when it is full. Mutates the student. */
export function placeStudent(cls, users, student, now = new Date()) {
  const { left } = seatState(cls, users);
  if (left === null || left > 0) {
    student.classId = cls.id;
    student.className = cls.name;
    student.waitlistClassId = null;
    student.waitlistedAt = null;
    return { placed: 'ENROLLED' };
  }
  student.classId = null;
  student.className = null;
  student.waitlistClassId = cls.id;
  student.waitlistedAt = now.toISOString();
  return { placed: 'WAITLISTED', position: waitlistOf(users, cls.id).filter(u => u !== student).length + 1 };
}

/** Give free seats to the waitlist, oldest first. Returns the students moved in. */
export function fillFromWaitlist(cls, users) {
  const moved = [];
  let { left } = seatState(cls, users);
  for (const student of waitlistOf(users, cls.id)) {
    if (left !== null && left <= 0) break;
    student.classId = cls.id;
    student.className = cls.name;
    student.waitlistClassId = null;
    student.waitlistedAt = null;
    moved.push(student);
    if (left !== null) left--;
  }
  return moved;
}

/** Faculty change the seat count. It cannot go below the students already in the class. */
export function setCapacity(cls, users, value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 500) return { error: 'Seats must be a whole number from 1 to 500.' };
  const { used } = seatState(cls, users);
  if (n < used) return { error: `${used} students are already in this class. Seats cannot be fewer than that.` };
  cls.maxCapacity = n;
  return { moved: fillFromWaitlist(cls, users) };
}
