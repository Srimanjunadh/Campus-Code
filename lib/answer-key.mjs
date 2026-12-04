// The hidden AI answer program for one syllabus experiment, and the test cases it produces.
//
// Faculty write no solutions. For each experiment the AI:
//   1. writes a set of test inputs (plain text, what a program reads on stdin),
//   2. writes three answer programs independently, each told to take a different approach,
//   3. runs all three on every input.
// If all three print the same output for every input, those outputs are the answer key.
// If they disagree, faculty see the inputs and each version's outputs (never the code) and
// pick the version that is right with one click, or ask for a fresh attempt.
// The programs are never shown to students or faculty; they exist only to produce outputs.
//
// Every student then gets 2 test cases of their own, plus hidden cases shared by everyone.
//
// SQL and shell experiments (lib/lab-kinds.mjs) go through the same steps: for SQL each test
// input is a small database (tables and rows) and the answer programs are SQL queries; for a
// shell experiment the answer programs are bash scripts.
import { outputMatches } from './exam-rules.mjs';
import { KINDS, SQL_CODE_MARK, sqlOutputMatches } from './lab-kinds.mjs';

export const PROGRAM_LANGUAGE = 'python';

/** The language the hidden answer programs are written in for an experiment's kind. */
export function answerLanguage(kind) {
  return KINDS[kind]?.language || PROGRAM_LANGUAGE;
}

/** How a student's output is compared with the key's for this kind of experiment. */
export function matcherFor(key) {
  if (key?.kind === 'SQL') return (actual, expected) => sqlOutputMatches(actual, expected, { ordered: key.spec?.orderMatters === true });
  return outputMatches;
}
export const VERSIONS = 3;
export const HIDDEN_COUNT = 4;
export const MIN_CASES = 8;
const MAX_INPUTS = 30;
const MAX_INPUT_LEN = 2000;
const MAX_OUTPUT_LEN = 4000;

const APPROACHES = [
  'Write the most direct, readable solution.',
  'Use a different algorithm or structure from the obvious one, written from scratch.',
  'Be especially careful with edge cases (empty input, zero, negatives, one element, large values).'
];

function statementOf(experiment) {
  const parts = (experiment.parts || []).map((p, i) => `  (${i + 1}) ${p}`).join('\n');
  return `${experiment.aim || experiment.title}${parts ? `\n${parts}` : ''}`;
}

/** Ask for the input/output format and a set of test inputs. */
export function specPrompt(experiment) {
  if (experiment.kind === 'SQL') {
    return [
      { role: 'system', content: 'You design test databases for university DBMS lab experiments that run on SQLite. Reply with JSON only.' },
      { role: 'user', content: `Lab experiment (verbatim from the syllabus):\n"""\n${statementOf(experiment)}\n"""\n\nStudents write SQL for this task and it runs on SQLite (sqlite3, default list output, no headers).\nWrite:\n- "schema": the CREATE TABLE statements for the tables the student is given. Leave out any table the task asks the student to create.\n- "datasets": ${MAX_INPUTS - 6} different sets of INSERT statements for those tables (small and varied, with edge cases such as NULLs, ties and empty results). Use "" for each if the task needs no given data.\n- "check": SELECT statements that run after the student's SQL to show its effect, for tasks that create, change or delete tables or rows (for example SELECT * FROM emp ORDER BY empno;). Use "" when the task's own queries print the answer.\n- "orderMatters": true only if the task asks for the rows in a particular order.\n- "outputFormat": one line saying what is printed.\nUse only SQLite syntax.\nJSON shape: {"schema": string, "datasets": [string], "check": string, "orderMatters": boolean, "outputFormat": string}` }
    ];
  }
  return [
    { role: 'system', content: 'You design test data for university programming lab experiments. Reply with JSON only.' },
    { role: 'user', content: `Lab experiment (verbatim from the syllabus):\n"""\n${statementOf(experiment)}\n"""\n\nDecide a simple stdin/stdout format for a program that solves it, then write ${MAX_INPUTS - 6} different test inputs.\nRules:\n- Each input is the exact text the program reads on standard input, as plain text (no LaTeX, no explanations).\n- Start with 4 small edge cases, then normal cases, then a few larger ones.\n- If the program needs no input, use an empty string for every input and set "needsInput" to false.\n- Set "multipleCorrectAnswers" to true if more than one output can be correct for the same input (for example any valid ordering, any one path, random output, or floating-point results with no fixed precision).\nJSON shape: {"inputFormat": string, "outputFormat": string, "needsInput": boolean, "multipleCorrectAnswers": boolean, "inputs": [string]}` }
  ];
}

export function parseSpec(text, kind = 'PROGRAM') {
  let data;
  try { data = JSON.parse(text); } catch { return { error: 'The AI did not return valid JSON for the test inputs.' }; }
  if (kind === 'SQL') return parseSqlSpec(data);
  const raw = Array.isArray(data?.inputs) ? data.inputs : [];
  const seen = new Set();
  const inputs = [];
  for (const item of raw) {
    if (typeof item !== 'string' && typeof item !== 'number') continue;
    const input = String(item).replace(/\r\n/g, '\n').slice(0, MAX_INPUT_LEN);
    const k = input.trim();
    if (seen.has(k) && data.needsInput !== false) continue;
    seen.add(k);
    inputs.push(input.endsWith('\n') || !input ? input : input + '\n');
    if (inputs.length >= MAX_INPUTS) break;
  }
  if (data?.needsInput === false && !inputs.length) inputs.push('');
  if (!inputs.length) return { error: 'The AI returned no test inputs.' };
  return {
    spec: {
      inputFormat: String(data.inputFormat || '').slice(0, 1000),
      outputFormat: String(data.outputFormat || '').slice(0, 1000),
      needsInput: data.needsInput !== false,
      multipleCorrectAnswers: data.multipleCorrectAnswers === true,
      inputs: data.needsInput === false ? [''] : inputs
    }
  };
}

// A SQL experiment's test inputs: the given tables, one data set, where the student's SQL
// goes, then the checking queries.
function parseSqlSpec(data) {
  const schema = String(data?.schema || '').slice(0, MAX_INPUT_LEN);
  const check = String(data?.check || '').slice(0, 1000);
  const sets = (Array.isArray(data?.datasets) ? data.datasets : []).filter(d => typeof d === 'string').slice(0, MAX_INPUTS);
  const seen = new Set();
  const inputs = [];
  for (const set of sets.length ? sets : ['']) {
    const input = `${schema}\n${set.slice(0, MAX_INPUT_LEN)}\n${SQL_CODE_MARK}\n${check}`.replace(/\r\n/g, '\n');
    if (seen.has(input)) continue;
    seen.add(input);
    inputs.push(input);
  }
  return {
    spec: {
      inputFormat: schema ? `Tables you are given:\n${schema}` : 'No tables are given; create them as the task asks.',
      outputFormat: String(data?.outputFormat || 'The rows your SQL returns, one per line, columns separated by |.').slice(0, 1000),
      needsInput: true,
      multipleCorrectAnswers: false,
      orderMatters: data?.orderMatters === true,
      schema,
      inputs
    }
  };
}

/** Ask for one answer program; `n` picks the approach so the three are independent. */
export function programPrompt(experiment, spec, n) {
  if (experiment.kind === 'SQL') {
    return [
      { role: 'system', content: 'You write correct SQLite SQL for university DBMS lab experiments. Reply with JSON only: {"code": string}.' },
      { role: 'user', content: `Experiment:\n"""\n${statementOf(experiment)}\n"""\nThe database already has these tables:\n${spec.schema || '(none)'}\nOutput: ${spec.outputFormat}\n\nWrite only the SQL for the task, in SQLite syntax. Do not create or fill the tables above, and print nothing but what the task asks for. ${APPROACHES[n % APPROACHES.length]}` }
    ];
  }
  if (experiment.kind === 'SHELL') {
    return [
      { role: 'system', content: 'You write correct bash scripts for university Unix and Linux lab experiments. Reply with JSON only: {"code": string}.' },
      { role: 'user', content: `Experiment:\n"""\n${statementOf(experiment)}\n"""\nInput format: ${spec.inputFormat || 'none'}\nOutput format: ${spec.outputFormat}\n\nWrite a complete bash script that reads standard input and prints exactly the output format, with no prompts or extra text. ${APPROACHES[n % APPROACHES.length]}` }
    ];
  }
  return [
    { role: 'system', content: `You write correct ${PROGRAM_LANGUAGE} 3 programs for university lab experiments. Reply with JSON only: {"code": string}.` },
    { role: 'user', content: `Experiment:\n"""\n${statementOf(experiment)}\n"""\nInput format: ${spec.inputFormat || 'none'}\nOutput format: ${spec.outputFormat}\n\nWrite a complete program that reads standard input and prints exactly the output format, with no prompts or extra text. ${APPROACHES[n % APPROACHES.length]}` }
  ];
}

export function parseProgram(text) {
  let code = '';
  try { code = JSON.parse(text)?.code || ''; } catch { code = text || ''; }
  code = String(code).replace(/^```[a-z0-9]*\n?/i, '').replace(/\n?```\s*$/, '');
  return code.trim() ? code : null;
}

const ok = r => r && !r.stderr && !r.compileOutput && r.status !== 'Timed out' && String(r.stdout ?? '').length <= MAX_OUTPUT_LEN;

/**
 * Compare the versions. runs[v][i] = { stdout, stderr, compileOutput, status } for version v on input i.
 * Returns the agreed cases and the inputs where the versions differ.
 */
export function crossCheck(inputs, runs, match = outputMatches) {
  const agreed = [];
  const differ = [];
  inputs.forEach((input, i) => {
    const results = runs.map(r => r?.[i]);
    if (results.every(r => !ok(r))) return; // nobody could run it: a bad input, dropped
    const allOk = results.every(ok);
    const same = allOk && results.every(r => match(r.stdout, results[0].stdout));
    if (same) agreed.push({ index: i, input, expected: results[0].stdout });
    else differ.push({ index: i, input, outputs: results.map(r => (ok(r) ? r.stdout : null)) });
  });
  return { agreed, differ };
}

/** Decide the key's status from the cross-check. */
export function decideKey({ spec, runs, match = outputMatches }) {
  const { agreed, differ } = crossCheck(spec.inputs, runs, match);
  if (spec.multipleCorrectAnswers) {
    return { status: 'NEEDS_FACULTY', reason: 'MULTIPLE_ANSWERS', cases: [], examples: differ.slice(0, 5) };
  }
  if (!differ.length && agreed.length >= Math.min(MIN_CASES, spec.inputs.length)) {
    return { status: 'READY', reason: 'ALL_AGREE', cases: agreed.map(({ input, expected }) => ({ input, expected })), examples: [] };
  }
  const reason = agreed.length + differ.length === 0 ? 'NOTHING_RAN' : 'VERSIONS_DISAGREE';
  return { status: 'NEEDS_FACULTY', reason, cases: [], examples: differ.slice(0, 5) };
}

/**
 * The whole pipeline. `chat(messages)` returns the AI's text; `run(code, stdin)` runs Python
 * and returns { stdout, stderr, compileOutput, status }. Returns the key document (with the
 * programs, which must never leave the server) or { error }.
 */
export async function generateAnswerKey({ experiment, chat, run, now = new Date() }) {
  const kind = KINDS[experiment.kind] ? experiment.kind : 'PROGRAM';
  const parsed = parseSpec(await chat(specPrompt(experiment)), kind);
  if (parsed.error) return { error: parsed.error };
  const { spec } = parsed;

  const programs = [];
  for (let n = 0; n < VERSIONS; n++) {
    const code = parseProgram(await chat(programPrompt(experiment, spec, n)));
    if (!code) return { error: `The AI did not return answer program ${n + 1}.` };
    programs.push(code);
  }

  const runs = [];
  for (const code of programs) {
    const out = [];
    for (const input of spec.inputs) {
      try { out.push(await run(code, input)); } catch (err) { out.push({ stdout: '', stderr: String(err.message || err) }); }
    }
    runs.push(out);
  }

  const decision = decideKey({ spec, runs, match: matcherFor({ kind, spec }) });
  return {
    key: {
      id: `ak-${experiment.id}`,
      experimentId: experiment.id,
      labId: experiment.labId,
      kind,
      language: answerLanguage(kind),
      spec,
      programs,
      outputs: runs.map(r => r.map(x => (ok(x) ? x.stdout : null))),
      ...decision,
      assigned: {},
      decidedBy: decision.status === 'READY' ? 'AI' : null,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString()
    }
  };
}

/** Faculty pick the version whose outputs are right. */
export function chooseVersion(key, version, user, now = new Date()) {
  const v = Number(version);
  if (key.status !== 'NEEDS_FACULTY') return { error: 'This answer key does not need a decision.' };
  if (!Number.isInteger(v) || v < 0 || v >= key.outputs.length) return { error: 'Choose one of the versions.' };
  const cases = key.spec.inputs
    .map((input, i) => ({ input, expected: key.outputs[v][i] }))
    .filter(c => c.expected !== null);
  if (cases.length < Math.min(MIN_CASES, key.spec.inputs.length)) return { error: 'That version ran on too few inputs to use. Ask for a fresh attempt instead.' };
  Object.assign(key, { status: 'READY', reason: 'FACULTY_CHOSE', chosenVersion: v, cases, examples: [], decidedBy: user.id, updatedAt: now.toISOString() });
  return { key };
}

// A small seeded shuffle, so every student's pair is fixed and reproducible.
function seeded(seed) {
  let h = 2166136261;
  for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/**
 * The student's own 2 visible test cases and the shared hidden ones. The first time a
 * student asks, they get the next pair nobody else has; the pair is then kept on the key.
 */
export function testsFor(key, studentId) {
  if (key.status !== 'READY') return null;
  const n = key.cases.length;
  const hiddenIdx = [...Array(Math.min(HIDDEN_COUNT, Math.max(0, n - 2))).keys()];
  const pool = [...Array(n).keys()].filter(i => !hiddenIdx.includes(i));

  key.assigned ||= {};
  if (!key.assigned[studentId]) {
    const pairs = [];
    for (let a = 0; a < pool.length; a++) for (let b = a + 1; b < pool.length; b++) pairs.push([pool[a], pool[b]]);
    if (!pairs.length) pairs.push(pool.length ? [pool[0]] : []);
    const rand = seeded(key.experimentId);
    for (let i = pairs.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [pairs[i], pairs[j]] = [pairs[j], pairs[i]]; }
    const taken = new Set(Object.values(key.assigned).map(p => p.join(',')));
    key.assigned[studentId] = pairs.find(p => !taken.has(p.join(','))) || pairs[Object.keys(key.assigned).length % pairs.length];
  }
  const tc = (i, hidden) => ({ id: `${key.experimentId}-tc${i + 1}`, input: key.cases[i].input, expected: key.cases[i].expected, hidden });
  return { visible: key.assigned[studentId].map(i => tc(i, false)), hidden: hiddenIdx.map(i => tc(i, true)) };
}

/** What faculty may see: status, inputs and outputs, never the programs. */
export function keySummary(key) {
  if (!key) return { status: 'NOT_STARTED' };
  return {
    status: key.status,
    reason: key.reason,
    caseCount: key.cases?.length || 0,
    inputFormat: key.spec?.inputFormat || '',
    outputFormat: key.spec?.outputFormat || '',
    examples: key.examples || [],
    studentsAssigned: Object.keys(key.assigned || {}).length,
    decidedBy: key.decidedBy,
    error: key.error || null,
    updatedAt: key.updatedAt
  };
}
