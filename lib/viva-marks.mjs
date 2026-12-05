// The lab viva for a syllabus experiment: 5 to 10 questions about the student's own code,
// a mark out of 5 suggested by the AI, and a faculty member who confirms it.
//
// lib/viva.mjs keeps its rule that a viva on its own is never final. Here the AI suggests a
// mark with kind, specific feedback; the mark counts only once faculty accept it (one click
// for the whole lab) or change it.

export const MIN_QUESTIONS = 5;
export const MAX_QUESTIONS = 10;
export const MAX_MARK = 5;

const TONE = 'Be warm and encouraging. Speak to a nervous undergraduate in simple English. ' +
  'Never accuse or shame. Point to what they did well before what to improve.';

export function questionCountFor(lab) {
  const n = Number(lab?.vivaQuestionCount);
  return Number.isInteger(n) ? Math.min(MAX_QUESTIONS, Math.max(MIN_QUESTIONS, n)) : MIN_QUESTIONS;
}

export function setQuestionCount(lab, value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < MIN_QUESTIONS || n > MAX_QUESTIONS) {
    return { error: `A viva has ${MIN_QUESTIONS} to ${MAX_QUESTIONS} questions.` };
  }
  lab.vivaQuestionCount = n;
  return { count: n };
}

/** Ask the AI for questions about this student's own code. */
export function questionsPrompt({ experiment, code, count }) {
  return [
    { role: 'system', content: `You are a friendly lab examiner. ${TONE} Reply with JSON only.` },
    { role: 'user', content: `Lab experiment:\n"""\n${experiment.aim || experiment.title}\n"""\n\nThe student's program, which passed all test cases:\n"""\n${String(code).slice(0, 6000)}\n"""\n\nWrite exactly ${count} short viva questions, one at a time, that only the person who wrote this program could answer well. Start with "explain your approach", then ask about specific names, conditions and loops in THIS code, one edge case, and one concept from the experiment. Each question is one or two sentences. Write any formula or equation in LaTeX between $ signs, like $a^2 + b^2$. Do not reveal answers.\nJSON shape: {"questions": [{"text": string, "about": string}]}` }
  ];
}

export function parseQuestions(text, count) {
  let data;
  try { data = JSON.parse(text); } catch { return null; }
  const list = (Array.isArray(data?.questions) ? data.questions : [])
    .map(q => ({ text: String(q?.text || '').trim().slice(0, 500), about: q?.about ? String(q.about).slice(0, 80) : null }))
    .filter(q => q.text);
  if (list.length < MIN_QUESTIONS) return null;
  return list.slice(0, count).map((q, i) => ({ id: `ai-${i + 1}`, kind: 'ai', text: q.text, about: q.about, order: i + 1 }));
}

/** Ask the AI to mark the answers. Each answer scores 0, 0.5 or 1. */
export function markingPrompt({ experiment, code, questions, answers }) {
  const qa = questions.map((q, i) => {
    const a = answers.find(x => x.questionId === q.id);
    return `Q${i + 1}: ${q.text}\nA${i + 1}: ${a?.text ? a.text : '(no answer)'}`;
  }).join('\n\n');
  return [
    { role: 'system', content: `You mark lab vivas fairly. ${TONE} Reply with JSON only.` },
    { role: 'user', content: `Experiment: ${experiment.aim || experiment.title}\n\nThe student's program:\n"""\n${String(code).slice(0, 6000)}\n"""\n\nViva transcript (speech may have been transcribed imperfectly, so judge the meaning, not spelling or grammar):\n${qa}\n\nScore each answer: 1 = correct and shows they understand their own code, 0.5 = partly right, 0 = wrong or no answer. Give one short, kind sentence of feedback per answer, and two or three sentences of overall feedback addressed to the student ("you").\nJSON shape: {"scores": [{"score": 0 | 0.5 | 1, "feedback": string}], "overall": string}` }
  ];
}

/** Turn the AI's marking into a mark out of 5, rounded to the nearest half. */
export function parseMarking(text, questionCount) {
  let data;
  try { data = JSON.parse(text); } catch { return null; }
  const scores = Array.isArray(data?.scores) ? data.scores : [];
  if (scores.length !== questionCount) return null;
  const perQuestion = scores.map(s => ({
    score: [0, 0.5, 1].includes(Number(s?.score)) ? Number(s.score) : 0,
    feedback: String(s?.feedback || '').slice(0, 300)
  }));
  const total = perQuestion.reduce((a, s) => a + s.score, 0);
  return {
    suggestedMark: Math.round((total / questionCount) * MAX_MARK * 2) / 2,
    perQuestion,
    feedback: String(data?.overall || '').slice(0, 800)
  };
}

/** Faculty confirm a mark. A mark different from the AI's needs a short reason. */
export function confirmMark(viva, { lecturerId, mark, note, now = new Date() }) {
  if (!lecturerId) return { error: 'A viva mark can only be confirmed by a named lecturer.' };
  if (!viva.summary) return { error: 'This viva has not finished yet.' };
  const m = Number(mark);
  if (!Number.isFinite(m) || m < 0 || m > MAX_MARK || Math.round(m * 2) !== m * 2) {
    return { error: `The mark must be between 0 and ${MAX_MARK}, in steps of 0.5.` };
  }
  const suggested = viva.marking?.suggestedMark ?? null;
  const differs = suggested !== null && m !== suggested;
  if (differs && !String(note || '').trim()) return { error: 'Please add a short reason, since this differs from the suggested mark.' };
  return { mark: { value: m, outOf: MAX_MARK, confirmedBy: lecturerId, confirmedAt: now.toISOString(), note: String(note || '').trim() || null, differsFromSuggested: differs } };
}

/**
 * Where a student's viva stands for one experiment.
 * NOT_DUE (no passing run yet) | DUE (passed; questions still being written) |
 * READY (questions written, nothing answered yet) | IN_PROGRESS | WAITING_FACULTY | CONFIRMED
 */
export function vivaStateFor({ experimentId, studentId, submissions, vivas }) {
  const viva = (vivas || []).filter(v => v.experimentId === experimentId && v.studentId === studentId)
    .sort((a, b) => String(b.startedAt).localeCompare(String(a.startedAt)))[0];
  if (viva) {
    const status = viva.mark ? 'CONFIRMED' : viva.summary ? 'WAITING_FACULTY' : (viva.answers || []).length ? 'IN_PROGRESS' : 'READY';
    return { status, vivaId: viva.id, mark: viva.mark ? viva.mark.value : null, outOf: MAX_MARK, feedback: viva.summary ? viva.marking?.feedback || '' : '' };
  }
  const passed = (submissions || []).filter(s => s.userId === studentId && s.experimentId === experimentId && Number(s.scorePct) === 100)
    .sort((a, b) => String(b.submittedAt).localeCompare(String(a.submittedAt)))[0];
  return passed ? { status: 'DUE', submissionId: passed.id } : { status: 'NOT_DUE' };
}
