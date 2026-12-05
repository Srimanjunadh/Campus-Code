// Who may see which records.
//
// SmartCompile sells to universities. Each one is a tenant, and the single most important
// property of the system is that one university's staff never see another's students. When
// this file was written, that property did not hold: a sweep of all 67 parameterless GET
// routes as staff of a second university found 13 that handed over the first university's
// courses, assessments, certificates, submissions and students by name.
//
// The cause was a pattern repeated across the server:
//
//   dbStore.courses.filter(c => c.facultyId === user.id
//                            || user.role === 'SUPER_ADMIN'
//                            || user.role === 'HOD')
//
// which matches every course in every university for anyone holding either role. Searching
// the whole server, not one filter compared a record's tenant to the signed-in user's, and
// there was no helper to call -- so each route invented its own rule, and most of them
// invented a wrong one.
//
// Two things to know about the shapes involved, both of which have caused silent failures:
//
//   The actor from profile() carries `tenant_id` and `department_id`. The records carry
//   `tenantId` and `departmentId`. Write `user.tenantId` and you get undefined, which
//   compares equal to nothing and quietly filters a list down to empty -- or, next to an
//   `||`, quietly lets everything through.
//
//   Records persisted through lib/collections.mjs come back with snake_case columns, so a
//   record may carry either spelling depending on where it was read from.
//
// Everything here therefore reads both spellings, and nothing here is permissive by default:
// a record whose tenant cannot be determined is not visible, because guessing in favour of
// access is how the 13 happened.

/** A record's tenant, whichever spelling it arrived in. Null when it has none. */
export function tenantIdOf(record) {
  if (!record || typeof record !== 'object') return null;
  return record.tenantId ?? record.tenant_id ?? null;
}

/** A record's department, whichever spelling it arrived in. Null when it has none. */
export function departmentIdOf(record) {
  if (!record || typeof record !== 'object') return null;
  return record.departmentId ?? record.department_id ?? null;
}

/** The signed-in person's tenant. Reads both spellings for the same reason. */
export function actorTenantId(actor) {
  if (!actor || typeof actor !== 'object') return null;
  return actor.tenant_id ?? actor.tenantId ?? null;
}

/** The signed-in person's department. */
export function actorDepartmentId(actor) {
  if (!actor || typeof actor !== 'object') return null;
  return actor.department_id ?? actor.departmentId ?? null;
}

/**
 * Whether `actor` may see `record` at all, on grounds of tenancy alone.
 *
 * A super administrator operates the platform across universities, so they may. Everyone
 * else is confined to their own, and an actor with no tenant sees nothing -- an unscoped
 * session must not be the one that sees everything.
 */
export function sameTenant(actor, record) {
  if (!actor) return false;
  if (actor.role === 'SUPER_ADMIN') return true;

  const mine = actorTenantId(actor);
  const theirs = tenantIdOf(record);
  if (!mine || !theirs) return false;      // not permissive: an unknown tenant is not mine
  return mine === theirs;
}

/**
 * Whether `actor` may see `record` given both their tenancy and their role's reach.
 *
 *   SUPER_ADMIN  the whole platform.
 *   HOD          their own university, and within it their own department. A record with no
 *                department -- something university-wide -- is theirs to see.
 *   FACULTY      their own university. Narrowing to the courses they teach is a separate
 *                question each route answers for itself; this is the floor, not the ceiling.
 *   STUDENT      their own university. A student's own records are matched by owner
 *                elsewhere; tenancy is the outer bound.
 */
export function visibleTo(actor, record) {
  if (!sameTenant(actor, record)) return false;
  if (actor.role !== 'HOD') return true;

  const theirDept = departmentIdOf(record);
  if (theirDept === null) return true;     // university-wide, not another department's
  return theirDept === actorDepartmentId(actor);
}

/**
 * The subset of `rows` that `actor` may see. The one call a route should make before it
 * returns a list of anything.
 */
export function scopeToTenant(actor, rows) {
  if (!Array.isArray(rows)) return [];
  return rows.filter(row => visibleTo(actor, row));
}

/**
 * Tenancy for a record that does not carry a tenant of its own but belongs to one that
 * does -- a submission belonging to an assessment, an assessment to a course.
 *
 * `resolve` is given the row and must return the record that holds the tenant, or null.
 * A row whose parent cannot be found is dropped rather than kept: an orphan is exactly the
 * case where guessing in favour of access would leak.
 */
export function scopeByParent(actor, rows, resolve) {
  if (!Array.isArray(rows)) return [];
  return rows.filter(row => {
    const parent = resolve(row);
    return parent ? visibleTo(actor, parent) : false;
  });
}

/**
 * The courses a member of staff is entitled to work with.
 *
 * This replaces the specific line that caused most of the 13:
 *   c.facultyId === user.id || user.role === 'SUPER_ADMIN' || user.role === 'HOD'
 *
 * A faculty member gets the courses they teach. A head of department gets their
 * department's, within their own university. A super administrator gets all of them.
 */
export function coursesForStaff(actor, courses) {
  if (!actor || !Array.isArray(courses)) return [];
  if (actor.role === 'SUPER_ADMIN') return [...courses];

  const mine = scopeToTenant(actor, courses);
  if (actor.role === 'HOD') return mine;
  return mine.filter(c => (c.facultyId ?? c.faculty_id ?? null) === actor.id);
}
