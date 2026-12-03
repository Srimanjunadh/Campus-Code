// Finding submissions that are the same work, and code that reads as though nobody wrote it.
//
// Two separate jobs, deliberately kept apart:
//
//   1. Similarity between two submissions. This is a measurement. Renaming variables,
//      reformatting and re-commenting do not change it, because it compares structure.
//   2. Signals that a piece of code may not have been written by the student. These are
//      NOT a measurement and never proof. They are reasons a human might look closer. The
//      code says so, the API says so, and anything built on this must say so too: no
//      detector can tell AI-written code from a careful student's, and a student who writes
//      tidily must never be penalised for it.
//
// The similarity method is the standard one: normalise the code, hash overlapping k-grams
// of tokens, keep a sample of those hashes by winnowing, and compare the sets. Winnowing
// keeps the comparison cheap and stable under insertions, which a diff is not.

const K = 5;       // tokens per k-gram: long enough to be meaningful, short enough to survive edits
const WINDOW = 4;  // winnowing window

// Words that carry meaning in the languages this platform runs. Everything else becomes a
// placeholder, so `total`, `sum` and `t` all look alike and renaming hides nothing.
const KEYWORDS = new Set([
  'if', 'else', 'elif', 'while', 'for', 'do', 'switch', 'case', 'default', 'break', 'continue',
  'return', 'def', 'class', 'struct', 'public', 'private', 'protected', 'static', 'void', 'int',
  'long', 'float', 'double', 'char', 'bool', 'boolean', 'string', 'str', 'var', 'let', 'const',
  'function', 'lambda', 'new', 'delete', 'try', 'catch', 'except', 'finally', 'throw', 'raise',
  'import', 'from', 'include', 'using', 'namespace', 'this', 'self', 'null', 'none', 'nullptr',
  'true', 'false', 'and', 'or', 'not', 'in', 'is', 'print', 'println', 'printf', 'cout', 'cin',
  'scanf', 'input', 'range', 'len', 'append', 'push_back', 'sort', 'map', 'set', 'vector',
  'list', 'dict', 'tuple', 'yield', 'await', 'async', 'with', 'pass', 'elseif', 'end'
]);

// Comments and string contents are stripped: copied work is usually re-commented, and the
// text inside a string says nothing about the shape of the program.
export function stripNoise(code) {
  let out = String(code ?? '');
  out = out.replace(/"""[\s\S]*?"""|'''[\s\S]*?'''/g, ' ');    // Python docstrings
  out = out.replace(/\/\*[\s\S]*?\*\//g, ' ');                  // C-style blocks
  out = out.replace(/(^|[^:])\/\/[^\n]*/g, '$1 ');              // // to end of line, not a URL's //
  out = out.replace(/#[^\n]*/g, ' ');                           // Python and shell comments
  out = out.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, '"S"'); // strings become one token
  return out;
}

export function tokenise(code) {
  const text = stripNoise(code);
  const tokens = [];
  const pattern = /[A-Za-z_][A-Za-z0-9_]*|\d+(?:\.\d+)?|"S"|[+\-*/%=<>!&|^~?:;,.()[\]{}]/g;
  for (const [raw] of text.matchAll(pattern)) {
    if (/^[A-Za-z_]/.test(raw)) {
      const word = raw.toLowerCase();
      tokens.push(KEYWORDS.has(word) ? word : 'N'); // every identifier becomes the same token
    } else if (/^\d/.test(raw)) {
      tokens.push('#'); // every number becomes the same token
    } else {
      tokens.push(raw);
    }
  }
  return tokens;
}

// A stable 32-bit hash. It does not need to be cryptographic, only to spread evenly and to
// give the same answer on every machine and every run.
function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Winnowing: slide a window over the k-gram hashes and keep the smallest in each window.
// Two programs sharing a passage keep the same hashes for it, wherever it sits in the file.
export function fingerprint(code, { k = K, window = WINDOW } = {}) {
  const tokens = tokenise(code);
  if (tokens.length < k) return new Set();

  const grams = [];
  for (let i = 0; i + k <= tokens.length; i++) grams.push(hash(tokens.slice(i, i + k).join(' ')));

  const kept = new Set();
  for (let i = 0; i + window <= grams.length; i++) {
    let min = grams[i];
    for (let j = 1; j < window; j++) if (grams[i + j] < min) min = grams[i + j];
    kept.add(min);
  }
  // A program shorter than one window still deserves a fingerprint.
  if (!kept.size) grams.forEach(g => kept.add(g));
  return kept;
}

// How much of the two fingerprints is shared, as a percentage. 100 means the same structure.
export function similarity(a, b) {
  const left = a instanceof Set ? a : fingerprint(a);
  const right = b instanceof Set ? b : fingerprint(b);
  if (!left.size || !right.size) return 0;
  let shared = 0;
  for (const h of left) if (right.has(h)) shared++;
  const union = left.size + right.size - shared;
  return union ? Math.round((shared / union) * 100) : 0;
}

// Every pair of submissions on one question, above a threshold, most alike first. Pairs are
// compared once each, and a student is never compared with themselves.
export function similarPairs(submissions, { threshold = 70, limit = 50 } = {}) {
  const prints = submissions
    .filter(s => String(s.sourceCode || '').trim())
    .map(s => ({ submission: s, print: fingerprint(s.sourceCode) }));

  const pairs = [];
  for (let i = 0; i < prints.length; i++) {
    for (let j = i + 1; j < prints.length; j++) {
      if (prints[i].submission.userId === prints[j].submission.userId) continue;
      const score = similarity(prints[i].print, prints[j].print);
      if (score < threshold) continue;
      pairs.push({
        similarityPct: score,
        questionId: prints[i].submission.questionId || null,
        assessmentId: prints[i].submission.assessmentId || null,
        left: describe(prints[i].submission),
        right: describe(prints[j].submission)
      });
    }
  }
  pairs.sort((a, b) => b.similarityPct - a.similarityPct);
  return pairs.slice(0, limit);
}

const describe = s => ({
  submissionId: s.id,
  userId: s.userId,
  name: s.studentName || null,
  rollNumber: s.rollNumber || null,
  language: s.language || null,
  submittedAt: s.submittedAt || s.createdAt || null
});

// ---------------------------------------------------------------------------------------
// Signals, not findings.
//
// Each one is something a person could check for themselves by reading the code. None of
// them means the student did not write it: a careful student writes tidy, well-commented,
// consistently named code, which is exactly what these notice. They exist so that a
// marker can decide where to spend their reading time, and the wording never says more.

export const AI_SIGNALS = [
  {
    id: 'comment-on-every-line',
    note: 'Nearly every line carries a comment, which is unusual in work written under time pressure.',
    test: f => f.lines >= 8 && f.commentRatio >= 0.6
  },
  {
    id: 'docstring-on-every-function',
    note: 'Every function has a full docstring.',
    test: f => f.functions >= 2 && f.docstrings >= f.functions
  },
  {
    id: 'no-leftovers',
    note: 'No debugging leftovers, commented-out lines or stray prints anywhere in the file.',
    test: f => f.lines >= 25 && f.debugLeftovers === 0 && f.commentRatio > 0
  },
  {
    id: 'uniform-naming',
    note: 'Every name follows one convention exactly, with no abbreviations or single letters.',
    test: f => f.identifiers >= 8 && f.shortNames === 0 && f.mixedConventions === false
  },
  {
    id: 'defensive-beyond-the-question',
    note: 'Input is validated and errors handled well beyond what the question asks for.',
    test: f => f.tryBlocks >= 2 || (f.tryBlocks >= 1 && f.lines <= 30)
  },
  {
    id: 'textbook-explanation',
    note: 'The comments explain the approach and its complexity, in the register of a textbook.',
    test: f => f.complexityMentions >= 1
  }
];

export function codeFacts(code) {
  const text = String(code ?? '');
  const lines = text.split(/\r?\n/);
  const codeLines = lines.filter(l => l.trim()).length;

  const commentLines = lines.filter(l => /^\s*(#|\/\/|\*|\/\*)/.test(l)).length;
  const trailing = lines.filter(l => /\S/.test(l) && /\s(#|\/\/)\s*\S/.test(l)).length;
  const stripped = stripNoise(text);

  const identifiers = [...stripped.matchAll(/[A-Za-z_][A-Za-z0-9_]*/g)]
    .map(m => m[0]).filter(w => !KEYWORDS.has(w.toLowerCase()));
  const unique = [...new Set(identifiers)];

  const snake = unique.filter(n => /^[a-z][a-z0-9]*(_[a-z0-9]+)+$/.test(n)).length;
  const camel = unique.filter(n => /^[a-z][a-z0-9]*([A-Z][a-z0-9]*)+$/.test(n)).length;

  return {
    lines: codeLines,
    commentRatio: codeLines ? (commentLines + trailing) / codeLines : 0,
    functions: (text.match(/\b(def|function)\s+[A-Za-z_]|\b(?:public|private|protected|static)\s+[\w<>[\]]+\s+\w+\s*\(/g) || []).length,
    docstrings: (text.match(/"""[\s\S]*?"""|'''[\s\S]*?'''|\/\*\*[\s\S]*?\*\//g) || []).length,
    debugLeftovers: (text.match(/^\s*(#|\/\/)\s*(print|console\.log|System\.out|cout|TODO|FIXME|debug)/gim) || []).length,
    identifiers: unique.length,
    shortNames: unique.filter(n => n.length <= 2).length,
    mixedConventions: snake > 0 && camel > 0,
    tryBlocks: (text.match(/\btry\b/g) || []).length,
    complexityMentions: (text.match(/\b(time|space)\s+complexity\b|\bO\(\s*n\s*(\^|\*|log)/gi) || []).length
  };
}

// Returns the signals that fired, with the plain statement that none of them is evidence.
export function aiSignals(code) {
  const facts = codeFacts(code);
  const signals = AI_SIGNALS.filter(s => s.test(facts)).map(s => ({ id: s.id, note: s.note }));
  return {
    facts,
    signals,
    // Deliberately a count and not a score or a percentage. A number out of a hundred reads
    // like a verdict and would be acted on as one.
    signalCount: signals.length,
    disclaimer: 'These are reasons to read the code, not evidence about who wrote it. Tidy, '
      + 'well-commented work looks the same. Nobody should be marked down on this alone.'
  };
}

/**
 * Copy detection for a lab: on each experiment, every student's latest lab-session code is
 * compared with their classmates'. Each pair carries both pieces of code for faculty to read.
 */
export function labSimilarity({ experiments, students, submissions, threshold = 80 }) {
  const studentIds = new Set(students.map(s => s.id));
  return experiments.map(e => {
    const latest = new Map();
    for (const sub of submissions) {
      if (sub.experimentId !== e.id || !studentIds.has(sub.userId) || (sub.stage && sub.stage !== 'LAB')) continue;
      const prev = latest.get(sub.userId);
      if (!prev || String(sub.submittedAt) > String(prev.submittedAt)) latest.set(sub.userId, sub);
    }
    const subs = [...latest.values()];
    const code = Object.fromEntries(subs.map(x => [x.id, x.sourceCode || '']));
    const pairs = similarPairs(subs, { threshold, limit: 30 })
      .map(p => ({ ...p, left: { ...p.left, code: code[p.left.submissionId] }, right: { ...p.right, code: code[p.right.submissionId] } }));
    return { id: e.id, number: e.number, title: e.title, compared: subs.length, pairs };
  });
}
