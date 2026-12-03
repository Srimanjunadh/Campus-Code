// What it means for a person's record to be active, in one place.
//
// This was the cause of two department screens disagreeing by exactly two students. Most of
// server.mjs filtered on `u.active`, which is falsy when the field is absent; the department
// report filtered on `u.active !== false`, which treats an absent field as active. Every
// record the seed creates sets `active: true`, so the two agreed -- until a record was created
// without the field, by an import, a migration, or a route that forgot it. Then one screen
// counted that person and the other did not, and there was no way to tell which was right.
//
// An absent field counts as active. A person exists until somebody deactivates them, and
// `active: false` is how that is recorded; a missing field is a record nobody has said
// anything about, not a person who has been switched off. The alternative -- treating a
// missing field as inactive -- means a bug that drops the field silently hides people.

export function isActive(person) {
  return (person || {}).active !== false;
}

export function isDeactivated(person) {
  return (person || {}).active === false;
}

/** Everyone in `people` with this role whose record is active. */
export function activeWithRole(people = [], role) {
  return people.filter(p => p && p.role === role && isActive(p));
}

/**
 * One shape for the signed-in actor, whichever store resolved them.
 *
 * profile() had two branches that returned different objects. The in-memory branch returned
 * `full_name` and `fullName`, `tenant_id`, `department_id`, `rollNumber`, `classId` and
 * `tenantName`. The Postgres branch returned the database row as it stood: `full_name`,
 * `tenant_id`, `department_id` and nothing else.
 *
 * So every route reading `user.fullName`, `user.classId` or `user.tenantName` worked against
 * the seeded campus and silently produced undefined against the hosted database -- which is
 * the configuration that will actually run. `user.classId` undefined beside a `||` lets
 * every class through; in a filter it matches none. Neither says anything on the way past.
 *
 * Both casings are kept because routes use both, and changing 179 routes to agree is a
 * larger and riskier edit than making the two branches agree here. What matters is that
 * there is now one place where the actor's shape is decided.
 */
export function normaliseActor(row, { tenantName = null, departmentName = null } = {}) {
  if (!row) return null;

  const fullName = row.fullName ?? row.full_name ?? null;
  const tenantId = row.tenantId ?? row.tenant_id ?? null;
  const departmentId = row.departmentId ?? row.department_id ?? null;
  const rollNumber = row.rollNumber ?? row.roll_number ?? null;
  const classId = row.classId ?? row.class_id ?? null;

  return {
    id: row.id,
    email: row.email ?? null,
    role: row.role ?? null,
    full_name: fullName,
    fullName,
    tenant_id: tenantId,
    tenantId,
    department_id: departmentId,
    departmentId,
    rollNumber,
    classId,
    // Null, not a stand-in name. This was 'CodeLab Campus System' -- a product name shown to
    // a lecturer at a university that is not called that.
    tenantName,
    // The department's own name, for the screens that print it. Without this they had
    // the id only, and what they printed instead was one department's name for everybody.
    departmentName
  };
}
