// Syllabus drafts and their confirmation into a lab's experiments.
//
// A syllabus moves REVIEW -> CONFIRMED (or SUPERSEDED when a newer one is confirmed for the
// same lab). Nothing reaches students until faculty confirm, and confirmed experiments stay
// locked until a timetabled lab session opens them (phase 2).
import { randomBytes } from 'node:crypto';
import { normalizeSyllabusText, verifyVerbatim } from './syllabus-extract.mjs';

export const MAX_EXPERIMENTS = 60;
const MAX_STATEMENT = 4000;
const MAX_TEXT = 200_000;

const newId = prefix => `${prefix}-${Date.now().toString(36)}-${randomBytes(4).toString('hex')}`;

/** A short title from the verbatim statement: its first sentence, cut at a word boundary. */
export function titleFromStatement(statement = '') {
  const firstLine = String(statement).split('\n')[0].replace(/^\s*(?:\(?[a-z]\)|\(?(?:i|ii|iii|iv|v)\))\s+/i, '').trim();
  const sentence = firstLine.split(/(?<=[.?!])\s/)[0];
  if (sentence.length <= 90) return sentence.replace(/[.\s]+$/, '');
  return sentence.slice(0, 90).replace(/\s+\S*$/, '') + '…';
}

export function buildSyllabusDraft({ extraction, rawText, lab, meta = {}, user, now = new Date() }) {
  const text = normalizeSyllabusText(rawText || '');
  return {
    id: newId('syl'),
    tenantId: lab.tenantId ?? user.tenant_id ?? null,
    labId: lab.id,
    departmentId: lab.departmentId ?? null,
    fileName: String(meta.fileName || 'syllabus.pdf').slice(0, 200),
    university: String(meta.university || 'JNTUK').slice(0, 80),
    regulation: meta.regulation ? String(meta.regulation).slice(0, 20) : null,
    pageCount: Number.isInteger(meta.pageCount) ? meta.pageCount : null,
    ocrUsed: Boolean(meta.ocrUsed),
    extractedText: text.slice(0, MAX_TEXT),
    method: extraction.method,
    warnings: extraction.warnings,
    sections: extraction.sections,
    experiments: extraction.experiments.slice(0, MAX_EXPERIMENTS).map((e, i) => ({
      key: `x${i + 1}`,
      label: e.label || '',
      statement: e.statement,
      parts: e.parts || [],
      latex: e.latex || '',
      verbatim: e.verbatim !== false,
      reviewReasons: e.reviewReasons || [],
      editedByFaculty: false
    })),
    status: 'REVIEW',
    uploadedBy: user.id,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    confirmedBy: null,
    confirmedAt: null
  };
}

/**
 * Faculty edits: the full list, in the order they want. Edited text is re-checked against the
 * PDF so the review screen can still say which lines are not word for word, but faculty have
 * the final say. Returns { draft } or { error }.
 */
export function applyFacultyEdits(draft, list, now = new Date()) {
  if (draft.status !== 'REVIEW') return { error: 'This syllabus is no longer in review.' };
  if (!Array.isArray(list)) return { error: 'Send the experiment list.' };
  if (list.length > MAX_EXPERIMENTS) return { error: `At most ${MAX_EXPERIMENTS} experiments.` };

  const before = new Map(draft.experiments.map(e => [e.key, e]));
  const next = [];
  for (const [i, item] of list.entries()) {
    const statement = typeof item?.statement === 'string' ? item.statement.trim() : '';
    if (!statement) return { error: `Experiment ${i + 1} has no text.` };
    if (statement.length > MAX_STATEMENT) return { error: `Experiment ${i + 1} is too long.` };
    const parts = Array.isArray(item.parts) ? item.parts.filter(p => typeof p === 'string' && p.trim()).map(p => p.trim().slice(0, MAX_STATEMENT)) : [];
    const old = before.get(item.key);
    const changed = !old || old.statement !== statement || JSON.stringify(old.parts) !== JSON.stringify(parts);
    const checked = changed ? verifyVerbatim({ statement, parts }, draft.extractedText) : old;
    next.push({
      key: old ? old.key : `x${Date.now().toString(36)}${i}`,
      label: typeof item.label === 'string' ? item.label.trim().slice(0, 40) : (old?.label || ''),
      statement,
      parts,
      latex: typeof item.latex === 'string' ? item.latex.slice(0, MAX_STATEMENT) : (old?.latex || ''),
      verbatim: checked.verbatim,
      reviewReasons: changed ? checked.reviewReasons : old.reviewReasons,
      editedByFaculty: Boolean(old?.editedByFaculty || changed)
    });
  }
  draft.experiments = next;
  draft.updatedAt = now.toISOString();
  return { draft };
}

/**
 * Confirm a draft: it becomes the lab's syllabus, and its experiments become the lab's
 * syllabus experiments, locked until a lab session opens them. Earlier syllabus experiments
 * that students have already submitted against are archived, never deleted.
 * Returns { syllabus, created, archived, removed } or { error }.
 */
export function confirmSyllabus(store, syllabusId, user, now = new Date()) {
  const syllabus = (store.syllabi || []).find(s => s.id === syllabusId);
  if (!syllabus) return { error: 'Syllabus not found.', status: 404 };
  if (syllabus.status !== 'REVIEW') return { error: 'This syllabus is no longer in review.', status: 409 };
  if (!syllabus.experiments.length) return { error: 'There are no experiments to confirm.', status: 400 };

  for (const other of store.syllabi) {
    if (other !== syllabus && other.labId === syllabus.labId && other.status === 'CONFIRMED') {
      other.status = 'SUPERSEDED';
      other.updatedAt = now.toISOString();
    }
  }

  store.experiments ||= [];
  const submitted = new Set((store.submissions || []).map(s => s.experimentId).filter(Boolean));
  let archived = 0;
  let removed = 0;
  store.experiments = store.experiments.filter(e => {
    if (e.labId !== syllabus.labId || e.source !== 'SYLLABUS' || e.status === 'ARCHIVED') return true;
    if (submitted.has(e.id)) { e.status = 'ARCHIVED'; archived++; return true; }
    removed++;
    return false;
  });

  // The university this syllabus's lab belongs to. A record without one is refused by every
  // route that scopes to a university, which is correct: an unknown university is not mine.
  const lab = (store.labs || []).find(l => l.id === syllabus.labId) || null;
  const labTenantId = lab
    ? (lab.tenantId ?? (store.departments || []).find(d => d.id === lab.departmentId)?.tenantId ?? null)
    : null;

  const created = syllabus.experiments.map((e, i) => ({
    id: `exp-${syllabus.id}-${i + 1}`,
    labId: syllabus.labId,
    tenantId: labTenantId,
    departmentId: lab ? (lab.departmentId ?? null) : null,
    number: i + 1,
    label: e.label,
    title: titleFromStatement(e.statement),
    aim: e.statement,
    parts: e.parts,
    latex: e.latex,
    source: 'SYLLABUS',
    syllabusId: syllabus.id,
    status: 'LOCKED',
    difficulty: null,
    marks: null,
    questionId: null,
    openAt: null,
    closeAt: null,
    practiceCompletedUsers: [],
    examUnlockedUsers: [],
    facultyOverrideUnlocked: false,
    createdAt: now.toISOString()
  }));
  store.experiments.push(...created);

  syllabus.status = 'CONFIRMED';
  syllabus.confirmedBy = user.id;
  syllabus.confirmedAt = now.toISOString();
  syllabus.updatedAt = now.toISOString();
  return { syllabus, created, archived, removed };
}

/** What the review screen needs, without the full extracted text. */
export function syllabusSummary(s) {
  const { extractedText, ...rest } = s;
  return { ...rest, textLength: extractedText ? extractedText.length : 0 };
}
