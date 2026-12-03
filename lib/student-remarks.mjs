// Confidential academic remarks a member of staff records about a student.
//
// POST /api/faculty/students/:id/remarks read `remarks` out of the request body, stored
// nothing at all, wrote an audit entry reading "Faculty saved confidential academic remark
// for <id>", and answered { success: true, message: 'Academic remark and recommendation
// saved.' }. The screen toasted "Confidential academic remark and practice recommendation
// saved." and closed.
//
// The textarea it came from is filled with `st.remarks`, so a lecturer who wrote a remark,
// saved it, and opened the same student again found the box empty. The audit trail -- the one
// place you would look to find out whether it had been saved -- positively asserted that it
// had been.
//
// Remarks are confidential to staff. They live in their own collection rather than on the
// student's own record, so that no route serving a student their own profile can return them
// by accident.

import { tenantIdOf, actorTenantId } from './tenant-scope.mjs';

export const REMARK_AUTHOR_ROLES = ['FACULTY', 'HOD', 'SUPER_ADMIN'];

/**
 * Record a remark. Returns the stored record.
 *
 * The caller has already established that this member of staff may see this student; this
 * function does not re-derive that, but it does stamp the tenant and author so that what was
 * written can always be attributed.
 */
export function recordRemark(store, { student, author, remarks, recommendation, now = new Date().toISOString() }) {
  if (!store || !student?.id || !author?.id) return null;

  const text = String(remarks ?? '').trim();
  const advice = String(recommendation ?? '').trim();
  if (!text && !advice) return null;

  if (!Array.isArray(store.studentRemarks)) store.studentRemarks = [];

  const record = {
    id: `rem-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    tenantId: tenantIdOf(student) ?? actorTenantId(author) ?? null,
    studentId: student.id,
    authorId: author.id,
    authorName: author.fullName ?? author.full_name ?? null,
    remarks: text || null,
    recommendation: advice || null,
    createdAt: now
  };

  store.studentRemarks.push(record);
  return record;
}

/**
 * The remarks recorded about one student, newest first.
 *
 * A member of staff sees the remarks for their own university. Nothing here is ever returned
 * to the student: that is the caller's responsibility and the reason these are not kept on the
 * student record.
 */
export function remarksFor(store = {}, actor = null, studentId = null) {
  if (!studentId) return [];
  const bound = actorTenantId(actor);

  return (store.studentRemarks || [])
    .filter(r => r && r.studentId === studentId)
    .filter(r => !bound || tenantIdOf(r) === bound)
    .slice()
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

/**
 * The latest remark about a student, or null.
 *
 * The screen fills one textarea, so it needs the current text rather than the history. Null
 * where there is none -- an empty string would be indistinguishable from a remark somebody
 * deliberately cleared.
 */
export function latestRemark(store = {}, actor = null, studentId = null) {
  return remarksFor(store, actor, studentId)[0] ?? null;
}
