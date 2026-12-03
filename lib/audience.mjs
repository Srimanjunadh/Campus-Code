// Who gets told about a piece of work.
//
// Three routes created work and then announced it -- POST /api/faculty/assessments,
// POST /api/faculty/lab-assignments and POST /api/faculty/announcements -- and all three
// wrote a notification row for
//
//   dbStore.users.filter(u => u.role === 'STUDENT')
//
// every student in the store, in every university. A lecturer at Apex Institute publishing an
// announcement delivered its title and her message to all twenty-six CampusCode students,
// and a lecturer at CampusCode did the same in the other direction.
//
// Each of those routes returned 201 with a clean body, so the sweep of sixty-seven
// parameterless GETs that found the thirteen read leaks could not see any of this. A write
// path leaks by what it writes and to whom. That is the lesson this module exists to hold:
// the audience of a piece of work is computed in one place, and that place is tested.
//
// The audience is never "everybody". It is, in order of how much the records actually say:
//
//   the class the work is set to          -- the strongest answer, and an explicit one
//   the cohort of the course it belongs to -- from lib/enrolment.mjs, which prefers a real
//                                             enrolment and falls back to the classes the
//                                             course's own assessments are set to
//   nobody                                -- the work is not attached to anyone yet
//
// A lecturer's own university bounds all three. There is deliberately no "all students in the
// university" case: that is what the defect did, and a route that genuinely wants to address
// a whole university is a broadcast, which is a different thing with its own record.

import { isActive } from './people.mjs';
import { cohortFor } from './enrolment.mjs';

const tenantOf = thing => (thing || {}).tenantId ?? (thing || {}).tenant_id ?? null;

/**
 * The students a new piece of work should be announced to.
 *
 * Returns { students, basis, text }. `basis` says which of the three answers above was used,
 * so a caller can tell a lecturer who was told rather than implying it reached everyone.
 */
export function audienceFor(store = {}, { actor = null, course = null, targetClass = null } = {}) {
  const actorTenant = tenantOf(actor);
  const students = (store.users || []).filter(u => u.role === 'STUDENT' && isActive(u));

  // A super administrator acts across universities, so the work's own university bounds the
  // audience rather than the actor's. Everybody else is confined to their own.
  const bound = actor && actor.role === 'SUPER_ADMIN'
    ? (tenantOf(course) ?? tenantOf(targetClass) ?? null)
    : actorTenant;

  // No university to bound the audience means no audience. Not everybody: an actor whose
  // university is unknown is exactly the case the `|| 'ten-1'` fallback used to paper over,
  // and the result of papering over it was one institution's students hearing from another.
  if (!bound) return { students: [], basis: 'none', text: 'No university is recorded, so nobody was notified' };

  const inTenant = students.filter(u => tenantOf(u) === bound);

  if (targetClass) {
    const inClass = inTenant.filter(u => u.classId === targetClass.id);
    return {
      students: inClass,
      basis: 'class',
      text: inClass.length
        ? `${inClass.length} student${inClass.length === 1 ? '' : 's'} in ${targetClass.name}`
        : `Nobody is in ${targetClass.name} yet, so nobody was notified`
    };
  }

  if (course) {
    const cohort = cohortFor(store, course);
    // cohortFor draws from the whole store, so it is re-bounded here rather than trusted.
    const ids = new Set(cohort.students.map(u => u.id));
    const inCohort = inTenant.filter(u => ids.has(u.id));
    return {
      students: inCohort,
      basis: cohort.basis === 'none' ? 'none' : 'course',
      text: inCohort.length
        ? `${inCohort.length} student${inCohort.length === 1 ? '' : 's'} on ${course.code || course.id}`
        : `Nobody is on ${course.code || course.id} yet, so nobody was notified`
    };
  }

  return {
    students: [],
    basis: 'none',
    text: 'This work is not attached to a class or a subject, so nobody was notified'
  };
}

// A counter, not a timestamp. Ids were built as `'notif-' + Date.now() + '-' + s.id`, and
// Date.now() is the same millisecond for every row in the loop, so two announcements to the
// same student in the same millisecond produced the same id twice -- and a row that collides
// with an existing one is a row that overwrites somebody's notification.
//
// My first fix added the array index, which fixes collisions within one call and not across
// two: `notif-<same ms>-0-<same student>` is identical for both. The test caught that, which
// is the only reason this is a counter.
let sequence = 0;

/**
 * The notification rows for an audience.
 */
export function notificationsFor(audience, { title, body, now = new Date().toISOString() } = {}) {
  return (audience.students || []).map(student => ({
    id: `notif-${Date.now()}-${++sequence}-${student.id}`,
    userId: student.id,
    tenantId: tenantOf(student),
    title,
    body,
    readAt: null,
    createdAt: now
  }));
}
