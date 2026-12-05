// The viva — a short spoken examination about code the student actually wrote.
//
// A lecturer with sixty students cannot sit with each one and ask "why did you use a stack
// here?", which is the only question that reliably separates a student who wrote their
// answer from one who pasted it. This runs that conversation, in the student's own language,
// about their own submission.
//
// The hard decision in this file is what the result is allowed to be, and the answer is:
// never a mark.
//
// A viva decides whether someone understands their own work. Getting that wrong in either
// direction is serious — a false accusation of copying is worse than a missed one, and both
// are worse than asking a lecturer to spend two minutes reading a transcript. So what comes
// out of here is a transcript, a set of signals, and a recommendation that says plainly it
// is provisional. A lecturer confirms it. The code below will not produce a final grade, and
// that is deliberate rather than unfinished.
//
// The questions are generated from the submission itself, so they cannot be prepared for:
// they are about the particular names, branches and choices in that student's code.

export const LANGUAGES = {
  en: { label: 'English', speech: 'en-IN' },
  te: { label: 'తెలుగు', speech: 'te-IN' },
  hi: { label: 'हिन्दी', speech: 'hi-IN' }
};

export const OUTCOMES = {
  CONFIDENT: 'confident',       // answered their own code well
  PARTIAL: 'partial',           // knew some of it, not all
  UNCLEAR: 'unclear',           // could not account for their own code
  NOT_ENOUGH: 'not-enough'      // too short a conversation to say anything
};

// How many questions a viva asks. Long enough to tell something, short enough that a whole
// class can be got through.
export const QUESTION_COUNT = 5;

// Below this, nothing is concluded at all. A student who gave up after one question has not
// been examined; they have been interrupted.
export const MIN_ANSWERED = 3;

// ---------------------------------------------------------------------------
// Reading the code
// ---------------------------------------------------------------------------

/**
 * What is actually in this submission, as plain facts.
 *
 * Deliberately shallow: this is not a parser and does not pretend to be one. It finds the
 * things a viva question can be hung on — a name the student chose, a branch they wrote, a
 * loop they nested — because a question about a real line of their code is unanswerable by
 * someone who did not write it, and a question about the topic in general is not.
 */
export function readCode(code, language = 'python') {
  const text = String(code || '');
  const lines = text.split('\n');

  const identifiers = new Set();
  const calls = new Set();
  let branches = 0, loops = 0, maxIndent = 0, comments = 0;

  const identifierPattern = language === 'python'
    ? /(?:^|\s)(?:def|class)\s+([A-Za-z_]\w*)|^\s*([A-Za-z_]\w*)\s*=(?!=)/
    : /(?:\b(?:int|float|double|char|long|String|var|let|const|void|bool|boolean)\s+)([A-Za-z_]\w*)|(?:\b(?:function|def|class)\s+)([A-Za-z_]\w*)/;

  for (const line of lines) {
    const bare = line.trim();
    if (!bare) continue;

    if (/^(#|\/\/|\/\*|\*)/.test(bare)) { comments++; continue; }

    const indent = line.length - line.trimStart().length;
    if (indent > maxIndent) maxIndent = indent;

    if (/\b(if|elif|else\s+if|switch|case)\b/.test(bare)) branches++;
    if (/\b(for|while|do)\b/.test(bare)) loops++;

    const named = identifierPattern.exec(line);
    if (named) {
      const name = named[1] || named[2];
      if (name && name.length > 1) identifiers.add(name);
    }

    for (const call of bare.matchAll(/\b([A-Za-z_]\w{2,})\s*\(/g)) {
      calls.add(call[1]);
    }
  }

  // Names that mean something, as opposed to i, j, tmp and the rest. These are what a
  // student can be asked to justify.
  const KEYWORDS = new Set([
    // control flow and declarations
    'if', 'for', 'while', 'return', 'def', 'class', 'function', 'const', 'let', 'var',
    'public', 'private', 'static', 'void', 'new', 'try', 'catch', 'throw', 'import', 'from',
    // input and output
    'print', 'input', 'printf', 'scanf', 'sprintf', 'cout', 'cin', 'cerr', 'println',
    'readLine', 'console', 'log', 'System', 'Scanner', 'BufferedReader',
    // types and conversions
    'int', 'str', 'float', 'bool', 'double', 'long', 'char', 'String', 'Integer', 'Double',
    'list', 'dict', 'set', 'tuple', 'array', 'Array', 'vector', 'std',
    // the library functions every one of these problems uses
    'range', 'len', 'sum', 'min', 'max', 'abs', 'map', 'filter', 'zip', 'sorted', 'sort',
    'reversed', 'reverse', 'enumerate', 'join', 'split', 'strip', 'lower', 'upper',
    'append', 'pop', 'push', 'size', 'length', 'count', 'index', 'find', 'replace',
    'main', 'math', 'sqrt', 'pow', 'floor', 'ceil', 'round'
  ]);

  const chosenNames = [...identifiers].filter(n => n.length >= 3 && !KEYWORDS.has(n));
  const usedCalls = [...calls].filter(c => !KEYWORDS.has(c));

  return {
    lineCount: lines.filter(l => l.trim()).length,
    branches,
    loops,
    nested: maxIndent >= 8,
    comments,
    chosenNames,
    usedCalls,
    // Honest about its own limits: a one-line answer gives a viva almost nothing to ask about.
    thin: lines.filter(l => l.trim()).length < 4
  };
}

// ---------------------------------------------------------------------------
// The questions
// ---------------------------------------------------------------------------

const ASK = {
  en: {
    walkthrough: title => `Tell me in your own words what your solution to "${title}" does, step by step.`,
    name: name => `You called something "${name}". Why that name, and what does it hold?`,
    branch: () => 'You have an if in your code. What case is it there for, and what happens when it is not true?',
    loop: () => 'What is your loop going over, and how does it know when to stop?',
    nested: () => 'You have a loop inside another loop. How many times does the inner one run in total?',
    call: name => `You used "${name}". What does it do, and what would you have written if it did not exist?`,
    edge: () => 'What happens if the input is empty, or just one item?',
    change: () => 'If the input were a hundred times bigger, would your solution still work? What would slow down first?',
    alternative: () => 'Is there another way you could have solved this? Why did you choose this one?',
    thin: () => 'Your answer is quite short. Talk me through how you arrived at it.'
  },
  te: {
    walkthrough: title => `"${title}" కోసం మీరు రాసిన పరిష్కారం ఏం చేస్తుందో మీ మాటల్లో దశలవారీగా చెప్పండి.`,
    name: name => `మీరు ఒకదానికి "${name}" అని పేరు పెట్టారు. ఆ పేరు ఎందుకు, అందులో ఏముంటుంది?`,
    branch: () => 'మీ కోడ్‌లో ఒక if ఉంది. అది ఏ సందర్భం కోసం, అది నిజం కానప్పుడు ఏమవుతుంది?',
    loop: () => 'మీ loop దేని మీద నడుస్తుంది, అది ఎప్పుడు ఆగాలో ఎలా తెలుసుకుంటుంది?',
    nested: () => 'ఒక loop లోపల ఇంకో loop ఉంది. లోపలి loop మొత్తం ఎన్నిసార్లు నడుస్తుంది?',
    call: name => `మీరు "${name}" వాడారు. అది ఏం చేస్తుంది, అది లేకపోతే మీరు ఏం రాసేవారు?`,
    edge: () => 'ఇన్‌పుట్ ఖాళీగా ఉంటే, లేదా ఒకే ఒక అంశం ఉంటే ఏమవుతుంది?',
    change: () => 'ఇన్‌పుట్ వంద రెట్లు పెద్దదైతే మీ పరిష్కారం పని చేస్తుందా? ముందుగా ఏది నెమ్మదిస్తుంది?',
    alternative: () => 'దీన్ని మరో విధంగా పరిష్కరించగలరా? ఈ పద్ధతిని ఎందుకు ఎంచుకున్నారు?',
    thin: () => 'మీ సమాధానం చాలా చిన్నది. దీనికి ఎలా వచ్చారో వివరించండి.'
  },
  hi: {
    walkthrough: title => `"${title}" के लिए आपने जो हल लिखा है, वह क्या करता है — अपने शब्दों में, कदम दर कदम बताइए।`,
    name: name => `आपने एक चीज़ का नाम "${name}" रखा है। यह नाम क्यों, और इसमें क्या रहता है?`,
    branch: () => 'आपके कोड में एक if है। वह किस स्थिति के लिए है, और जब वह सही नहीं होता तो क्या होता है?',
    loop: () => 'आपका loop किस पर चल रहा है, और उसे कैसे पता चलता है कि कब रुकना है?',
    nested: () => 'एक loop के अंदर दूसरा loop है। अंदर वाला कुल कितनी बार चलता है?',
    call: name => `आपने "${name}" का इस्तेमाल किया। वह क्या करता है, और अगर वह न होता तो आप क्या लिखते?`,
    edge: () => 'अगर इनपुट खाली हो, या उसमें सिर्फ़ एक चीज़ हो, तो क्या होगा?',
    change: () => 'अगर इनपुट सौ गुना बड़ा हो तो क्या आपका हल चलेगा? सबसे पहले क्या धीमा पड़ेगा?',
    alternative: () => 'क्या इसे किसी और तरीके से हल किया जा सकता था? आपने यही तरीका क्यों चुना?',
    thin: () => 'आपका जवाब काफ़ी छोटा है। बताइए आप इस तक कैसे पहुँचे।'
  }
};

/**
 * The questions for one viva, drawn from this student's own code.
 *
 * Always starts with the walkthrough: it is the question that tells you most, and a student
 * who cannot answer it has already told you what you needed to know. The rest are picked
 * from what is actually in the code, in order of how specific they are, because a question
 * about a name they chose is harder to bluff than a question about loops in general.
 */
export function questionsFor(submission, question, { language = 'en', count = QUESTION_COUNT, seed } = {}) {
  const lang = LANGUAGES[language] ? language : 'en';
  const ask = ASK[lang];
  const code = readCode(submission?.code, submission?.language);
  const title = question?.title || 'this problem';

  const pool = [{ id: 'walkthrough', kind: 'walkthrough', text: ask.walkthrough(title), about: null }];

  if (code.thin) pool.push({ id: 'thin', kind: 'thin', text: ask.thin(), about: null });

  // Questions about particular things in their code, which is the whole point.
  const names = pick(code.chosenNames, 2, seed);
  for (const name of names) {
    pool.push({ id: `name:${name}`, kind: 'name', text: ask.name(name), about: name });
  }
  const calls = pick(code.usedCalls.filter(c => !names.includes(c)), 1, seed);
  for (const call of calls) {
    pool.push({ id: `call:${call}`, kind: 'call', text: ask.call(call), about: call });
  }

  if (code.nested) pool.push({ id: 'nested', kind: 'nested', text: ask.nested(), about: null });
  if (code.loops) pool.push({ id: 'loop', kind: 'loop', text: ask.loop(), about: null });
  if (code.branches) pool.push({ id: 'branch', kind: 'branch', text: ask.branch(), about: null });

  // Always worth asking, and they come last so the specific ones are definitely included.
  pool.push({ id: 'edge', kind: 'edge', text: ask.edge(), about: null });
  pool.push({ id: 'change', kind: 'change', text: ask.change(), about: null });
  pool.push({ id: 'alternative', kind: 'alternative', text: ask.alternative(), about: null });

  const chosen = pool.slice(0, Math.max(1, count));
  return {
    language: lang,
    speechLanguage: LANGUAGES[lang].speech,
    questions: chosen.map((q, i) => ({ ...q, order: i + 1 })),
    // Said out loud so no screen can imply more than this is.
    // Grounded means: there is something here the student themselves decided, which a
    // question can be hung on. A call into the language's own library is not that — anyone
    // who can read the line can say what sum() does. So only names they bound count.
    about: { questionTitle: title, codeLines: code.lineCount, grounded: names.length > 0 }
  };
}

/** A small deterministic pick, so the same submission asks the same questions on a retry. */
function pick(items, n, seed) {
  if (!items.length || n <= 0) return [];
  const key = String(seed ?? items.join('|'));
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); }
  const start = Math.abs(h) % items.length;
  const out = [];
  for (let i = 0; i < Math.min(n, items.length); i++) out.push(items[(start + i) % items.length]);
  return out;
}

// ---------------------------------------------------------------------------
// What the answers show
// ---------------------------------------------------------------------------

/**
 * Signals from one answer. Not a score — things a lecturer would notice.
 *
 * Everything here is countable and checkable. There is no judgement of whether an answer is
 * "good", because that judgement is what the lecturer is for, and an automatic one dressed
 * up with a number would be trusted more than it deserves.
 */
export function readAnswer(answer, question, { code } = {}) {
  const text = String(answer?.text || '').trim();
  const words = text ? text.split(/\s+/).length : 0;

  // Did they talk about the thing they were asked about? For a question about a name they
  // chose, saying that name back is weak evidence; not saying it at all, having been asked
  // directly about it, is stronger evidence the other way.
  const mentionedSubject = question?.about
    ? new RegExp(`\\b${escapeRegex(question.about)}\\b`, 'i').test(text)
    : null;

  // Did they refer to their own code at all, by any of the names in it?
  const ownNames = (code?.chosenNames || []).concat(code?.usedCalls || []);
  const referencedOwnCode = ownNames.some(n => new RegExp(`\\b${escapeRegex(n)}\\b`, 'i').test(text));

  return {
    questionId: question?.id || null,
    kind: question?.kind || null,
    words,
    seconds: Number.isFinite(answer?.seconds) ? answer.seconds : null,
    answered: words >= 3,
    mentionedSubject,
    referencedOwnCode,
    // A near-empty answer is a fact, not a verdict.
    veryShort: words > 0 && words < 8
  };
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * What the whole conversation suggests — provisionally.
 *
 * Read the return value carefully: `outcome` is a word, `confirmed` is always false, and
 * `needsLecturer` is always true. Nothing in this file marks anyone. The recommendation
 * exists so a lecturer knows which five transcripts out of sixty to read first, not so the
 * other fifty-five can go unread.
 */
export function summarise(answers, { language = 'en' } = {}) {
  const answered = answers.filter(a => a.answered);
  const asked = answers.length;

  if (answered.length < MIN_ANSWERED) {
    return {
      outcome: OUTCOMES.NOT_ENOUGH,
      asked,
      answered: answered.length,
      confirmed: false,
      needsLecturer: true,
      // The important part: a short viva says nothing about the student. It says the viva
      // did not happen.
      meaning: 'Too few questions were answered for this to show anything. It is not a result, ' +
        'and it should not be treated as one.',
      signals: []
    };
  }

  const subjectQuestions = answers.filter(a => a.mentionedSubject !== null);
  const subjectHits = subjectQuestions.filter(a => a.mentionedSubject).length;
  const referenced = answered.filter(a => a.referencedOwnCode).length;
  const short = answered.filter(a => a.veryShort).length;

  const signals = [];
  if (subjectQuestions.length) {
    signals.push({
      name: 'answered-about-their-own-code',
      value: `${subjectHits} of ${subjectQuestions.length}`,
      good: subjectHits >= Math.ceil(subjectQuestions.length / 2)
    });
  }
  signals.push({
    name: 'referred-to-their-own-names',
    value: `${referenced} of ${answered.length}`,
    good: referenced >= Math.ceil(answered.length / 3)
  });
  signals.push({
    name: 'very-short-answers',
    value: `${short} of ${answered.length}`,
    good: short <= answered.length / 2
  });

  const good = signals.filter(s => s.good).length;
  const outcome = good === signals.length ? OUTCOMES.CONFIDENT
    : good === 0 ? OUTCOMES.UNCLEAR
      : OUTCOMES.PARTIAL;

  return {
    outcome,
    asked,
    answered: answered.length,
    signals,
    // Three statements that no screen is allowed to drop.
    confirmed: false,
    needsLecturer: true,
    meaning: outcome === OUTCOMES.UNCLEAR
      ? 'This student did not account for their own code in the answers given. That is worth ' +
        'a conversation, not a conclusion: a nervous student and a student who did not write ' +
        'the code sound similar in a transcript.'
      : outcome === OUTCOMES.CONFIDENT
        ? 'This student spoke about their own code in their own words. Nothing here needs following up.'
        : 'Some answers were about their own code and some were not. A lecturer should read the transcript.',
    language
  };
}

/** The sentence that must appear wherever a viva result is shown. */
export const DISCLAIMER =
  'A viva is conducted by SmartCompile and read by a lecturer. The outcome below is provisional ' +
  'and is not a mark. Nothing is recorded against a student until a lecturer confirms it.';

/**
 * A lecturer confirming, changing or throwing out the provisional outcome.
 *
 * This is the only function here that produces something final, and it takes a named human
 * to call it.
 */
export function confirmOutcome(viva, { lecturerId, outcome, note, now = Date.now() } = {}) {
  if (!lecturerId) return { error: 'A viva can only be confirmed by a named lecturer.' };
  if (!Object.values(OUTCOMES).includes(outcome)) {
    return { error: `Outcome must be one of: ${Object.values(OUTCOMES).join(', ')}.` };
  }
  if (outcome !== viva?.summary?.outcome && !String(note || '').trim()) {
    // Overriding the machine is fine and expected. Overriding it silently is not: the note
    // is what a student can be shown if they ask why.
    return { error: 'Please say why, since this differs from what the viva suggested.' };
  }
  return {
    confirmed: {
      outcome,
      confirmedBy: lecturerId,
      confirmedAt: new Date(now).toISOString(),
      note: String(note || '').trim() || null,
      differsFromProvisional: outcome !== viva?.summary?.outcome
    }
  };
}
