// Weekly coding challenges: the practice stage of a lab, run like a CodeChef contest.
//
// - Each lab has one challenge a week, in a slot faculty choose (default Saturday 10:00 to
//   12:00, India time). It is a timed contest with a live leaderboard (lib/contests.mjs).
// - The AI writes three problems, each based on an experiment the class has already had its
//   lab session for, and builds hidden test cases for each with the same three-answer-program
//   check as the lab experiments (lib/answer-key.mjs). The levels (Supriya, 2026-12-03):
//   Easy is like the lab exercises; Intermediate is like HackerRank, HackerEarth or LeetCode;
//   Expert is industry-standard placement preparation, like company written coding tests.
// - Everyone gets the same test cases, so the leaderboard is fair. Challenges are not
//   marked and do not gate the exams; they build skill.
import { generateAnswerKey, testsFor } from './answer-key.mjs';

export const DIFFICULTIES = ['EASY', 'MEDIUM', 'HARD'];
/** What students and faculty see for each level. */
export const LEVEL_NAMES = { EASY: 'Easy', MEDIUM: 'Intermediate', HARD: 'Expert' };
export const DEFAULT_SLOT = { day: 6, time: '10:00', minutes: 120 };
export const FREEZE_MINUTES = 15;
const IST_OFFSET_MIN = 330;
const DAY = 86_400_000;
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function slotOf(lab) {
  return { ...DEFAULT_SLOT, ...(lab.challengeSlot || {}) };
}

export function slotText(slot) {
  return `${DAY_NAMES[slot.day]} ${slot.time}, ${slot.minutes} minutes`;
}

/** Faculty choose the weekly slot. */
export function setSlot(lab, { day, time, minutes }) {
  const d = Number(day);
  const m = Number(minutes);
  if (!Number.isInteger(d) || d < 0 || d > 6) return { error: 'Choose a day of the week.' };
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(time))) return { error: 'Choose a start time like 10:00.' };
  if (!Number.isInteger(m) || m < 30 || m > 240) return { error: 'A challenge lasts between 30 and 240 minutes.' };
  lab.challengeSlot = { day: d, time: String(time), minutes: m };
  return { slot: lab.challengeSlot };
}

/** Monday 00:00 India time of the week holding `t`, as a UTC timestamp. */
function weekStart(t) {
  const local = new Date(t + IST_OFFSET_MIN * 60_000);
  const sinceMonday = (local.getUTCDay() + 6) % 7;
  const midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
  return midnight - sinceMonday * DAY - IST_OFFSET_MIN * 60_000;
}

/** The ISO week of `t` in India time, like "2026-W49": one challenge per lab per week. */
export function weekKey(t) {
  const local = new Date(Date.parse(new Date(t).toISOString()) + IST_OFFSET_MIN * 60_000);
  const d = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()));
  d.setUTCDate(d.getUTCDate() + 3 - ((d.getUTCDay() + 6) % 7));
  const firstThursday = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  const week = 1 + Math.round(((d - firstThursday) / DAY - 3 + ((firstThursday.getUTCDay() + 6) % 7)) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

/** This week's window for the lab (it may already be over). */
export function windowFor(lab, now = Date.now()) {
  const slot = slotOf(lab);
  const [h, m] = slot.time.split(':').map(Number);
  const offsetDays = (slot.day + 6) % 7; // days after Monday
  const start = weekStart(now) + offsetDays * DAY + (h * 60 + m) * 60_000;
  return { startsAt: new Date(start).toISOString(), endsAt: new Date(start + slot.minutes * 60_000).toISOString(), weekKey: weekKey(start) };
}

/**
 * The experiments the class has had a lab session for, most recent first. A challenge only
 * asks about what students have already met in the lab.
 */
export function coveredExperiments(experiments, sessions, now = Date.now()) {
  const lastEnd = new Map();
  for (const s of sessions || []) {
    if (s.kind && s.kind !== 'REGULAR') continue;
    const end = Date.parse(s.endsAt);
    if (end <= now) lastEnd.set(s.experimentId, Math.max(lastEnd.get(s.experimentId) || 0, end));
  }
  return experiments.filter(e => lastEnd.has(e.id)).sort((a, b) => lastEnd.get(b.id) - lastEnd.get(a.id));
}

/** Three experiments to base the Easy, Intermediate and Expert problems on; repeats when fewer. */
export function pickExperiments(covered) {
  if (!covered.length) return [];
  return DIFFICULTIES.map((difficulty, i) => ({ difficulty, experiment: covered[i % covered.length] }));
}

const LEVEL = {
  EASY: 'EASY. Make it like a university lab exercise: a direct use of the same idea, a clear task, small inputs.',
  MEDIUM: 'INTERMEDIATE. Make it in the style of a HackerRank, HackerEarth or LeetCode easy-to-medium problem: a precise statement, input constraints, and edge cases that need some thought.',
  HARD: 'EXPERT. Make it in the style of an industry-standard placement coding round, like the written coding tests companies give in campus recruitment: a realistic task, stated constraints, and an efficient solution needed for the largest inputs.'
};

export function problemPrompt(experiment, difficulty) {
  return [
    { role: 'system', content: 'You write short competitive programming problems for first and second year engineering students in India. Friendly, clear, plain English. Reply with JSON only.' },
    { role: 'user', content: `The students have done this lab experiment:\n"""\n${experiment.aim || experiment.title}\n"""\n\nWrite ONE new, original problem that practises the same idea. Level: ${LEVEL[difficulty] || LEVEL.EASY}\nDo not copy a problem from any website; write your own in that style. It must be different from the experiment itself, read everything from standard input, print to standard output, and have exactly one correct output for each input. Put the input limits in the input format. No story longer than two sentences.\nJSON shape: {"title": string, "statement": string, "inputFormat": string, "outputFormat": string}` }
  ];
}

export function parseProblem(text) {
  try {
    const raw = String(text || '');
    const o = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
    const clean = (v, n) => String(v || '').trim().slice(0, n);
    const p = { title: clean(o.title, 120), statement: clean(o.statement, 3000), inputFormat: clean(o.inputFormat, 600), outputFormat: clean(o.outputFormat, 600) };
    return p.title && p.statement ? p : null;
  } catch {
    return null;
  }
}

/**
 * One problem: the AI writes it, then builds and cross-checks its test cases. Returns the
 * problem; its `key` (with the answer programs) must never leave the server.
 */
export async function buildProblem({ id, experiment, difficulty, chat, run }) {
  const problem = parseProblem(await chat(problemPrompt(experiment, difficulty)));
  if (!problem) return { id, experimentId: experiment.id, difficulty, status: 'FAILED', error: 'The AI did not write a usable problem.' };
  const statement = `${problem.statement}\n\nInput: ${problem.inputFormat}\nOutput: ${problem.outputFormat}`;
  const result = await generateAnswerKey({ experiment: { id, labId: experiment.labId, title: problem.title, aim: statement }, chat, run });
  if (result.error) return { id, experimentId: experiment.id, difficulty, ...problem, status: 'FAILED', error: result.error };
  return { id, experimentId: experiment.id, difficulty, ...problem, key: result.key, status: result.key.status === 'READY' ? 'READY' : 'FAILED', error: result.key.status === 'READY' ? null : 'The AI answer programs did not agree, so this problem will be written again.' };
}

/** The test cases: the same for everyone, so the leaderboard is fair. */
export function challengeTests(problem) {
  if (!problem?.key || problem.status !== 'READY') return null;
  const t = testsFor(problem.key, 'everyone');
  return t ? [...t.visible, ...t.hidden] : null;
}

/** A challenge is ready to open once every problem has its test cases. */
export function challengeReady(challenge) {
  return challenge.problems.length === DIFFICULTIES.length && challenge.problems.every(p => p.status === 'READY');
}

/** What a student or faculty member may see of a problem: never the key. */
export function problemView(problem, { withTests = false } = {}) {
  const tests = withTests ? (challengeTests(problem) || []).filter(t => !t.hidden) : [];
  return {
    id: problem.id, questionId: `chq:${problem.id}`, difficulty: problem.difficulty, title: problem.title || '', statement: problem.statement || '',
    inputFormat: problem.inputFormat || '', outputFormat: problem.outputFormat || '', status: problem.status, error: problem.error || null,
    experimentId: problem.experimentId, examples: tests.map(t => ({ id: t.id, input: t.input, expected: t.expected }))
  };
}
