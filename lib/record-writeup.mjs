// The Description and Algorithm sections of a lab record page. The AI writes them from the
// student's own passing program, so the algorithm follows the steps that program really
// takes rather than a textbook answer, and they are written once and kept.

const MAX_DESCRIPTION = 1200;
const MAX_STEP = 300;
const MAX_STEPS = 20;

/** The messages that ask the AI for the write-up. */
export function writeupPrompt({ experiment, code, language }) {
  return [
    { role: 'system', content: 'You write the Description and Algorithm sections of a university lab record, in plain, simple English that a second-year engineering student would write. Reply with JSON only.' },
    { role: 'user', content: `Lab experiment:\n"""\n${String(experiment.statement || experiment.aim || experiment.title).slice(0, 2000)}\n"""\n\nThe student's program (${language || 'unknown language'}), which passed its test cases:\n"""\n${String(code).slice(0, 6000)}\n"""\n\nWrite:\n0. "aim": one sentence starting "To", stating the aim of the experiment as written in a lab record, for example "To find the largest of three numbers using the conditional operator."\n1. "description": two to four sentences on what the program does and the idea it uses.\n2. "algorithm": the numbered steps THIS program follows, in order, as pseudo code a student would write in a record book: start with "Start", end with "Stop", one short step each, using the variable names from the code where it helps. Do not describe steps the program does not take.\n3. "coding": a mark from 0 to 5 (halves allowed) for the quality of the code itself, not whether it works: clear names, sensible structure, no needless repetition, handles the obvious edge cases. 5 = clean and well organised, 3 = works but messy, 1 = very hard to follow. And "codingReason": one short, kind sentence to the student explaining the mark.\nJSON shape: {"aim": string, "description": string, "algorithm": [string], "coding": number, "codingReason": string}` }
  ];
}

/** The AI's reply as { aim, description, algorithm: [step], coding (0 to 5 or null), codingReason }, or null if it is not usable. */
export function parseWriteup(text) {
  let data;
  try { data = JSON.parse(text); } catch { return null; }
  const description = String(data?.description || '').replace(/\s+/g, ' ').trim().slice(0, MAX_DESCRIPTION);
  const algorithm = (Array.isArray(data?.algorithm) ? data.algorithm : [])
    .map(s => String(s ?? '').replace(/\s+/g, ' ').replace(/^\s*(?:step\s*)?\d+[.):-]\s*/i, '').trim().slice(0, MAX_STEP))
    .filter(Boolean)
    .slice(0, MAX_STEPS);
  if (!description || algorithm.length < 2) return null;
  const mark = Number(data?.coding);
  const coding = Number.isFinite(mark) ? Math.round(Math.min(5, Math.max(0, mark)) * 2) / 2 : null;
  const aim = String(data?.aim || '').replace(/\s+/g, ' ').trim().slice(0, 400) || null;
  return { aim, description, algorithm, coding, codingReason: coding === null ? null : String(data?.codingReason || '').replace(/\s+/g, ' ').trim().slice(0, 300) || null };
}
