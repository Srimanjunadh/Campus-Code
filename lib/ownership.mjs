// Where a newly created record belongs.
//
// Routes that create things -- a student, a member of staff, a course, a class, a question,
// an assessment -- all had to decide which university, department and class the new record
// joined. Every one of them decided it the same way:
//
//   tenantId:     user.tenant_id || 'ten-1'
//   departmentId: user.department_id || 'dept-cs'
//   classId:      className.includes('Section B') ? 'cls-2' : 'cls-1'
//
// Fifteen, seven and six occurrences respectively. All three are guesses, and all three guess
// the same institution: 'ten-1' is CampusCode, 'dept-cs' is its Computer Science department,
// and 'cls-1' and 'cls-2' are two of its four sections.
//
// The consequence is not a cosmetic one. A lecturer at Apex Institute registering a student
// created that student at CampusCode, in CampusCode's Computer Science department, in
// CampusCode's Section A -- a real person, with a real roll number and a real password,
// filed under an institution they have never attended and visible to its staff. The class
// mapping is the worst of the three, because `className.includes('Section B')` reads a
// free-text name the caller supplied and silently resolves anything else, including "Section
// C", "AIT Section 1" and the empty string, to one particular class at one particular
// university.
//
// This module decides it once, and refuses where the records do not say. A guess that is
// right for the demonstration campus and wrong everywhere else is worse than an error,
// because the error stops and the guess does not.

const tenantOf = thing => (thing || {}).tenantId ?? (thing || {}).tenant_id ?? null;
const deptOf = thing => (thing || {}).departmentId ?? (thing || {}).department_id ?? null;

const fail = error => ({ ok: false, error });

/**
 * The university, department and class a new record should belong to.
 *
 * Returns { ok: true, tenantId, departmentId, classId, class } or { ok: false, error } with
 * a message fit to hand to the caller. Nothing is guessed: an answer the records cannot give
 * is an error, not a default.
 *
 * `className` is accepted because several routes take a section name typed by a person or
 * read out of a spreadsheet. It is resolved against the classes of the chosen university by
 * name, exactly and case-insensitively, and an unrecognised name is an error rather than
 * whichever class a substring test happened to land on.
 */
export function ownershipFor(store = {}, {
  actor = null,
  tenantId = null,
  departmentId = null,
  classId = null,
  className = null,
  requireClass = false
} = {}) {
  if (!actor) return fail('You are not signed in.');

  const isRoot = actor.role === 'SUPER_ADMIN';

  // Only a super administrator may name a university other than their own. For everybody
  // else an explicit tenantId is either their own or a refusal -- silently ignoring it would
  // make the route look as though it had honoured the request.
  let tenant = tenantOf(actor);
  if (tenantId) {
    if (isRoot) tenant = tenantId;
    else if (tenantId !== tenant) return fail('You cannot create records for another university.');
  }
  if (!tenant) {
    return fail(isRoot
      ? 'Choose a university for this record.'
      : 'Your account is not attached to a university.');
  }
  if (!(store.tenants || []).some(t => t.id === tenant)) {
    return fail('That university was not found.');
  }

  // The department. A record may legitimately have none -- a university-wide notice, a
  // platform administrator -- so null is a real answer here, unlike the university.
  let dept = null;
  if (departmentId) {
    const found = (store.departments || []).find(d => d.id === departmentId);
    if (!found) return fail('That department was not found.');
    if (tenantOf(found) !== tenant) return fail('That department belongs to another university.');
    // A head of department or a lecturer cannot file a record into a department that is not
    // theirs, even within their own university.
    if (!isRoot && deptOf(actor) && deptOf(actor) !== found.id) {
      return fail('You cannot create records for another department.');
    }
    dept = found.id;
  } else {
    dept = deptOf(actor) ?? null;
  }

  // The class. Resolved by id, else by name, else absent.
  let cls = null;
  const classesHere = (store.classes || []).filter(c => tenantOf(c) === tenant);

  if (classId) {
    cls = classesHere.find(c => c.id === classId) || null;
    if (!cls) return fail('That class was not found in this university.');
  } else if (className != null && String(className).trim()) {
    const wanted = String(className).trim().toLowerCase();
    const matches = classesHere.filter(c => String(c.name || '').trim().toLowerCase() === wanted);
    if (matches.length === 1) {
      cls = matches[0];
    } else if (matches.length > 1) {
      return fail(`More than one class is called "${String(className).trim()}".`);
    } else {
      // Deliberately not a substring match, and deliberately not a default. The code this
      // replaces resolved every unrecognised name to one particular class.
      return fail(`No class called "${String(className).trim()}" exists in this university.`);
    }
  }

  if (cls && dept && deptOf(cls) && deptOf(cls) !== dept) {
    return fail(`${cls.name} belongs to a different department.`);
  }
  if (requireClass && !cls) return fail('Choose a class for this record.');

  return {
    ok: true,
    tenantId: tenant,
    departmentId: dept,
    classId: cls ? cls.id : null,
    class: cls,
    // Where the class carries a department and the caller named none, the class's is the
    // better answer: a section belongs to a department by definition.
    resolvedDepartmentId: cls && deptOf(cls) ? deptOf(cls) : dept
  };
}

/**
 * Whether a roll number is already taken, within one university.
 *
 * The routes that check this read the whole store:
 *
 *   dbStore.users.some(u => u.rollNumber && u.rollNumber.toUpperCase() === rollNumber)
 *
 * so one university's enrolment blocked another's. Two institutions can perfectly well both
 * number a student 001, and the seeded demonstration data works around this by giving Apex
 * Institute the prefix AIT -- a workaround for a defect rather than a fact about either
 * university. The database's own index agrees with this module and not with the routes: it is
 * on (tenant_id, upper(roll_number)).
 *
 * Email is deliberately not here. An email address has to be unique across the platform,
 * because it is what somebody signs in with.
 */
export function rollNumberTaken(store = {}, { tenantId, rollNumber, excludeUserId = null } = {}) {
  if (!tenantId || !rollNumber) return false;
  const wanted = String(rollNumber).trim().toUpperCase();
  if (!wanted) return false;

  return (store.users || []).some(u =>
    u.id !== excludeUserId
    && tenantOf(u) === tenantId
    && u.rollNumber
    && String(u.rollNumber).trim().toUpperCase() === wanted);
}

/**
 * Whether an email address is already in use anywhere.
 *
 * Platform-wide on purpose, unlike the roll number: this is the sign-in identifier.
 */
export function emailTaken(store = {}, { email, excludeUserId = null } = {}) {
  if (!email) return false;
  const wanted = String(email).trim().toLowerCase();
  if (!wanted) return false;

  return (store.users || []).some(u =>
    u.id !== excludeUserId
    && u.email
    && String(u.email).trim().toLowerCase() === wanted);
}
