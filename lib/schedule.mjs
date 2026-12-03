// What is actually in a member of staff's diary.
//
// GET /api/faculty/calendar returned five events written into the route, with fixed dates in
// March 2026: two lab sessions, a practice deadline, a submission window and a "CS201
// Mid-Term Proctored Coding Examination" on the 25th. Nothing read the store, so every
// lecturer at every university saw the same five, including an examination that does not
// exist. It also returned a `conflicts` array that was always empty, under a comment reading
// "Safe by default, detector is active". There was no detector.
//
// What this system records that belongs in a diary is assessments: each has a title, a kind,
// a course, a class and a startsAt/endsAt. So that is what this builds, and the conflict
// detector is real -- it finds assessments whose windows overlap for the same class, which is
// the thing a lecturer would want to be warned about and the thing the empty array implied
// had been checked.

import { tenantIdOf, actorTenantId } from './tenant-scope.mjs';

// The colours the page draws each kind with. Kept here rather than in the response so the
// route is not asserting a presentation choice as though it were data... but the page already
// reads `ev.color`, so it is returned and this is the one place it is decided.
const KIND_COLOUR = {
  PRACTICE: '#2563eb',
  ASSIGNMENT: '#d97706',
  EXAM: '#dc2626',
  EXAMINATION: '#dc2626',
  VIVA: '#7c3aed',
  LAB: '#0d3832'
};

const DEFAULT_COLOUR = '#0d3832';

function overlaps(a, b) {
  // Touching at an endpoint is not an overlap: one window closing as another opens is fine.
  return a.startsAt < b.endsAt && b.startsAt < a.endsAt;
}

/**
 * The diary entries for a member of staff, from the assessments of their own subjects.
 *
 * `courses` is passed in already scoped to what this person is entitled to, so this module
 * cannot become a way around the checks the caller has applied.
 */
export function scheduleFor(store = {}, actor = null, courses = []) {
  const bound = actorTenantId(actor);
  const byCourse = new Map(courses.map(c => [c.id, c]));
  const classesById = new Map((store.classes || []).map(c => [c.id, c]));

  const events = [];

  for (const asm of (store.assessments || [])) {
    if (!asm || !byCourse.has(asm.courseId)) continue;
    if (bound && tenantIdOf(asm) !== bound) continue;

    const course = byCourse.get(asm.courseId);
    const classId = asm.classId ?? asm.class_id ?? null;
    const cls = classId ? classesById.get(classId) : null;

    events.push({
      id: asm.id,
      // The subject's own code and the assessment's own title, rather than a sentence
      // somebody wrote into the route.
      title: [course.code, asm.title].filter(Boolean).join(' ') || null,
      kind: asm.kind ?? null,
      type: asm.kind ?? null,
      courseId: asm.courseId,
      classId,
      // Null where no class is recorded. This was 'All Sections' and 'Section A & B', which
      // assert a breadth nothing records.
      section: cls ? (cls.name ?? null) : null,
      startsAt: asm.startsAt ?? null,
      endsAt: asm.endsAt ?? null,
      published: asm.published === true,
      color: KIND_COLOUR[asm.kind] || DEFAULT_COLOUR,
      // Whether this is something the class sits at a time or a window they submit within.
      // The screen needs it: drawing the clock times of a ten-month practice window gave
      // "5:30 AM - 5:29 AM", which reads as a twenty-four hour session.
      sitting: isSitting(asm)
    });
  }

  // Soonest first; anything with no window recorded goes last rather than being given a date.
  events.sort((a, b) => {
    if (!a.startsAt && !b.startsAt) return 0;
    if (!a.startsAt) return 1;
    if (!b.startsAt) return -1;
    return a.startsAt < b.startsAt ? -1 : a.startsAt > b.startsAt ? 1 : 0;
  });

  return { events, conflicts: conflictsIn(events), conflictRule: CONFLICT_RULE };
}

// A sitting is something a class attends at a time. An availability window is something they
// submit within. The distinction matters because the seeded practice sessions are open for
// about ten months and the lab assignments for about three weeks, so a rule of "these two
// overlap" reported six clashes on one lecturer's diary of which exactly one was real: two
// examinations, two hours and three hours, set for the same section at the same time.
//
// Reporting the other five would have replaced an always-empty array that claimed everything
// was fine with a list that cried wolf, and a warning nobody can trust is worse than none.
//
// Eight hours is the line, and it is here rather than buried in a comparison so it can be
// argued with: a window that cannot be sat in a single working day is not a sitting. It is a
// judgement about what the dates mean, not a fact about the data, which is also why the
// result carries `rule` -- the screen can tell the reader what was actually checked.
const SITTING_MAX_HOURS = 8;
const SITTING_MAX_MS = SITTING_MAX_HOURS * 60 * 60 * 1000;

export function isSitting(event = {}) {
  if (!event.startsAt || !event.endsAt) return false;
  const span = new Date(event.endsAt) - new Date(event.startsAt);
  if (!Number.isFinite(span) || span < 0) return false;
  return span <= SITTING_MAX_MS;
}

export const CONFLICT_RULE =
  `Two assessments clash when both must be sat within ${SITTING_MAX_HOURS} hours, they are `
  + 'set for the same class, and their times overlap. An assessment left open for longer than '
  + 'that is a submission window rather than a sitting, so it is not counted as a clash.';

/**
 * Overlapping sittings for the same class.
 *
 * Only where both windows are recorded: two assessments with no dates are not in conflict,
 * they are simply unscheduled, and reporting them as a clash would be a different invention
 * from the one this replaces.
 */
export function conflictsIn(events = []) {
  const dated = events.filter(e => e.startsAt && e.endsAt && e.classId && isSitting(e));
  const found = [];

  for (let i = 0; i < dated.length; i++) {
    for (let k = i + 1; k < dated.length; k++) {
      const a = dated[i];
      const b = dated[k];
      if (a.classId !== b.classId) continue;
      if (!overlaps(a, b)) continue;
      found.push({
        classId: a.classId,
        section: a.section,
        events: [
          { id: a.id, title: a.title, startsAt: a.startsAt, endsAt: a.endsAt },
          { id: b.id, title: b.title, startsAt: b.startsAt, endsAt: b.endsAt }
        ],
        text: `${a.title ?? 'An assessment'} and ${b.title ?? 'another'} are both set for `
          + `${a.section ?? 'the same class'} at the same time.`
      });
    }
  }

  return found;
}

export { KIND_COLOUR };
