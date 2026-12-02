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
