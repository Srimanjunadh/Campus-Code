// The external examiner: a person from outside the college who moderates an external lab exam.
//
// - Faculty (or the HOD) assign examiner accounts to an external exam.
// - After the exam closes, the examiner sees every student's result and proctoring record,
//   can change a mark (a reason is required), and then finalises the exam.
// - Once finalised, marks are locked for everyone.

/** Whether this user is an examiner on this exam. */
export function examinerOf(exam, user) {
  return user?.role === 'EXTERNAL_EXAMINER' && exam.kind === 'EXTERNAL' && (exam.examinerIds || []).includes(user.id);
}

/** Validate and set the examiners of an external exam. `users` is every user record. */
export function assignExaminers(exam, ids, users, tenantId) {
  if (exam.kind !== 'EXTERNAL') return { error: 'Examiners are only for the external exam.' };
  if (exam.finalizedAt) return { error: 'This exam is already finalised.' };
  if (!Array.isArray(ids)) return { error: 'Choose the examiners.' };
  const unique = [...new Set(ids)];
  for (const id of unique) {
    const u = users.find(x => x.id === id);
    if (!u || u.role !== 'EXTERNAL_EXAMINER' || u.active === false || (tenantId && u.tenantId !== tenantId)) {
      return { error: 'Only external examiner accounts of this college can be assigned.' };
    }
  }
  exam.examinerIds = unique;
  return { examinerIds: unique };
}

/** The mark that counts: the examiner's if they changed it, otherwise the automatic one. */
export function finalMark(auto, attempt) {
  if (attempt?.moderation) return { ...auto, autoMark: auto.mark, mark: attempt.moderation.mark, moderated: true };
  return { ...auto, moderated: false };
}

/** The examiner changes one student's mark. */
export function moderate({ exam, attempt, auto, mark, reason, examinerId, now = Date.now() }) {
  if (exam.finalizedAt) return { error: 'This exam is already finalised, so marks are locked.' };
  if (now < Date.parse(exam.endsAt)) return { error: 'Marks can be changed after the exam closes.' };
  const m = Number(mark);
  if (!Number.isFinite(m) || m < 0 || m > exam.marks || Math.round(m * 2) !== m * 2) {
    return { error: `The mark must be between 0 and ${exam.marks}, in steps of 0.5.` };
  }
  const why = String(reason || '').trim();
  if (m !== auto.mark && why.length < 5) return { error: 'Please write a short reason for changing the mark.' };
  if (m === auto.mark) {
    delete attempt.moderation;
    return { cleared: true };
  }
  attempt.moderation = { mark: m, reason: why, by: examinerId, at: new Date(now).toISOString() };
  return { moderation: attempt.moderation };
}

/** The examiner signs off the exam. */
export function finalize({ exam, examinerId, now = Date.now() }) {
  if (exam.finalizedAt) return { error: 'This exam is already finalised.' };
  if (now < Date.parse(exam.endsAt)) return { error: 'The exam can be finalised after it closes.' };
  exam.finalizedAt = new Date(now).toISOString();
  exam.finalizedBy = examinerId;
  return { finalizedAt: exam.finalizedAt };
}
