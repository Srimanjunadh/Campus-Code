// Tests for lib/viva.mjs: a short spoken examination about code the student actually wrote.
//
// The most important tests here are not about whether the questions are good. They are about
// what the result is allowed to be. A viva decides whether someone understands their own
// work, and an automatic answer to that — in either direction — is a thing nobody should
// ship. So: nothing produces a mark, nothing is final without a named lecturer, and a short
// conversation concludes nothing at all.
//
// Run: node --test scripts/test-viva.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  readCode, questionsFor, readAnswer, summarise, confirmOutcome,
  LANGUAGES, OUTCOMES, QUESTION_COUNT, MIN_ANSWERED, DISCLAIMER
} from '../lib/viva.mjs';

const PYTHON = `
# count the vowels in a word
def count_vowels(word):
    vowel_set = "aeiou"
    total = 0
    for letter in word:
        if letter.lower() in vowel_set:
            total = total + 1
    return total

print(count_vowels(input()))
`.trim();

const QUESTION = { id: 'q1', title: 'Count the vowels', topic: 'Strings & Text Processing' };
const SUBMISSION = { code: PYTHON, language: 'python', questionId: 'q1', userId: 'u1' };

const answer = (text, seconds = 20) => ({ text, seconds });

// ---------------------------------------------------------------------------
// The result is never a mark
// ---------------------------------------------------------------------------

test('nothing in a viva produces a mark, a score or a percentage', () => {
  const { questions } = questionsFor(SUBMISSION, QUESTION);
  const code = readCode(PYTHON, 'python');
  const answers = questions.map((q, i) =>
    readAnswer(answer(`I used vowel_set to hold the vowels and total to count them, question ${i}`), q, { code }));
  const out = summarise(answers);

  const asText = JSON.stringify(out);
  assert.ok(!/score|percent|marks|grade|\bpass\b|\bfail\b/i.test(asText),
    'a viva that produced a number would be trusted more than it deserves');
  assert.equal(out.confirmed, false);
  assert.equal(out.needsLecturer, true);
});

test('every outcome still needs a lecturer, including the good one', () => {
  const code = readCode(PYTHON, 'python');
  const { questions } = questionsFor(SUBMISSION, QUESTION);

  const strong = questions.map(q => readAnswer(answer('I wrote vowel_set and total, and the loop goes over each letter of the word'), q, { code }));
  const weak = questions.map(q => readAnswer(answer('it just works'), q, { code }));

  for (const answers of [strong, weak]) {
    const out = summarise(answers);
    assert.equal(out.confirmed, false, `${out.outcome} came back confirmed`);
    assert.equal(out.needsLecturer, true, `${out.outcome} did not need a lecturer`);
    assert.ok(out.meaning.length > 30, `${out.outcome} has no explanation`);
  }
});

test('a conversation too short to show anything says exactly that', () => {
  const out = summarise([
    readAnswer(answer('yes'), { id: 'a' }),
    readAnswer(answer(''), { id: 'b' })
  ]);
  assert.equal(out.outcome, OUTCOMES.NOT_ENOUGH);
  assert.match(out.meaning, /not a result/i);
  assert.ok(!out.signals.length, 'and no signals are offered, because there is nothing to signal');
});

test('a student who could not account for their code is a conversation, not a conclusion', () => {
  const code = readCode(PYTHON, 'python');
  const { questions } = questionsFor(SUBMISSION, QUESTION);
  const out = summarise(questions.map(q => readAnswer(answer('I do not know'), q, { code })));

  assert.equal(out.outcome, OUTCOMES.UNCLEAR);
  assert.match(out.meaning, /conversation, not a conclusion/i);
  assert.match(out.meaning, /nervous student/i,
    'because a nervous student and one who did not write it sound the same in a transcript');
  assert.ok(!/cheat|copied|plagiar|dishonest|guilty/i.test(JSON.stringify(out)),
    'and nothing here accuses anyone of anything');
});

test('the sentence that must appear wherever a result is shown exists and says the right thing', () => {
  assert.match(DISCLAIMER, /not a mark/i);
  assert.match(DISCLAIMER, /until a lecturer confirms/i);
});

// ---------------------------------------------------------------------------
// Only a named lecturer makes anything final
// ---------------------------------------------------------------------------

test('a viva cannot be confirmed by nobody', () => {
  const viva = { summary: { outcome: OUTCOMES.PARTIAL } };
  assert.match(confirmOutcome(viva, { outcome: OUTCOMES.CONFIDENT }).error, /named lecturer/i);
  assert.match(confirmOutcome(viva, { lecturerId: '', outcome: OUTCOMES.CONFIDENT }).error, /named lecturer/i);
});

test('a lecturer agreeing with the viva needs no explanation', () => {
  const viva = { summary: { outcome: OUTCOMES.CONFIDENT } };
  const out = confirmOutcome(viva, { lecturerId: 'usr-faculty', outcome: OUTCOMES.CONFIDENT, now: Date.parse('2026-12-02T09:00:00Z') });
  assert.equal(out.confirmed.outcome, OUTCOMES.CONFIDENT);
  assert.equal(out.confirmed.confirmedBy, 'usr-faculty');
  assert.equal(out.confirmed.differsFromProvisional, false);
});

test('a lecturer overruling the viva must say why, and it is recorded', () => {
  // Overruling is expected and fine. Overruling silently is not: the note is what a student
  // can be shown if they ask.
  const viva = { summary: { outcome: OUTCOMES.UNCLEAR } };
  assert.match(confirmOutcome(viva, { lecturerId: 'usr-faculty', outcome: OUTCOMES.CONFIDENT }).error, /say why/i);

  const out = confirmOutcome(viva, {
    lecturerId: 'usr-faculty', outcome: OUTCOMES.CONFIDENT,
    note: 'Spoke to her in the lab; she explained it clearly. She is nervous speaking to a machine.'
  });
  assert.equal(out.confirmed.outcome, OUTCOMES.CONFIDENT);
  assert.equal(out.confirmed.differsFromProvisional, true);
  assert.match(out.confirmed.note, /nervous/);
});

test('an outcome that is not one of the four is refused', () => {
  const viva = { summary: { outcome: OUTCOMES.PARTIAL } };
  assert.match(confirmOutcome(viva, { lecturerId: 'f', outcome: 'excellent' }).error, /must be one of/i);
  assert.match(confirmOutcome(viva, { lecturerId: 'f', outcome: 'FAIL' }).error, /must be one of/i);
});

// ---------------------------------------------------------------------------
// The questions are about their code
// ---------------------------------------------------------------------------

test('the questions are about this student\'s own code, not about the topic in general', () => {
  const out = questionsFor(SUBMISSION, QUESTION);
  const all = out.questions.map(q => q.text).join(' ');
  assert.match(all, /vowel_set|count_vowels|total/,
    'a question about a name they chose cannot be answered by someone who did not write it');
  assert.equal(out.about.grounded, true);
});

test('the first question is always the walkthrough, because it tells you most', () => {
  assert.equal(questionsFor(SUBMISSION, QUESTION).questions[0].kind, 'walkthrough');
  assert.match(questionsFor(SUBMISSION, QUESTION).questions[0].text, /Count the vowels/);
});

test('the same submission asks the same questions, so a retry is the same viva', () => {
  const a = questionsFor(SUBMISSION, QUESTION).questions.map(q => q.id);
  const b = questionsFor(SUBMISSION, QUESTION).questions.map(q => q.id);
  assert.deepEqual(a, b);
});

test('a one-line answer is admitted to be thin rather than questioned as if it were not', () => {
  const thin = { code: 'print(sum(map(int,input().split())))', language: 'python' };
  const out = questionsFor(thin, QUESTION);
  assert.ok(out.questions.some(q => q.kind === 'thin'));
  assert.equal(out.about.grounded, false, 'and it says there was little to ground a question in');
});

test('calling a library function is not something the student chose, so it is not grounding', () => {
  // A viva is grounded when there is something here the student decided. Anyone who can read
  // the line can say what permutations() does, so a viva resting on that is claiming to ask
  // about their work while asking about the language's. It may still ask — it may not call
  // itself grounded.
  const borrowed = { code: 'print(itertools.permutations(input()))', language: 'python' };
  const out = questionsFor(borrowed, QUESTION);
  assert.ok(readCode(borrowed.code, 'python').usedCalls.includes('permutations'),
    'the call really is there to be found');
  assert.deepEqual(readCode(borrowed.code, 'python').chosenNames, [],
    'and they bound no name of their own');
  assert.equal(out.about.grounded, false);
  assert.ok(out.questions.some(q => q.kind === 'call'), 'it can still ask about it');
});

test('a name the student bound is grounding, which is the other side of that rule', () => {
  const own = { code: `vowel_total = 0
for c in input():
    vowel_total += 1
print(vowel_total)`, language: 'python' };
  assert.equal(questionsFor(own, QUESTION).about.grounded, true);
});

test('what is read out of the code is what is actually there', () => {
  const code = readCode(PYTHON, 'python');
  assert.ok(code.loops >= 1);
  assert.ok(code.branches >= 1);
  assert.ok(code.comments >= 1);
  assert.ok(code.chosenNames.includes('vowel_set') || code.chosenNames.includes('count_vowels'));
  assert.equal(code.thin, false);

  const c = readCode('int main(){int total=0;for(int i=0;i<10;i++){if(i%2==0) total+=i;}return 0;}', 'c');
  assert.ok(c.loops >= 1 && c.branches >= 1);
});

test('nested loops are noticed, because that is a question worth asking', () => {
  const nested = {
    code: 'def f(grid):\n    for row in grid:\n        for cell in row:\n            if cell > 0:\n                print(cell)',
    language: 'python'
  };
  assert.equal(readCode(nested.code, 'python').nested, true);
  assert.ok(questionsFor(nested, QUESTION).questions.some(q => q.kind === 'nested'));
});

test('empty or missing code does not throw; it asks what it can', () => {
  for (const code of ['', null, undefined, '   ']) {
    const out = questionsFor({ code, language: 'python' }, QUESTION);
    assert.ok(out.questions.length >= 1, 'there is always the walkthrough');
    assert.equal(out.questions[0].kind, 'walkthrough');
  }
});

test('a viva is short enough to get a whole class through', () => {
  assert.equal(questionsFor(SUBMISSION, QUESTION).questions.length, QUESTION_COUNT);
  assert.equal(questionsFor(SUBMISSION, QUESTION, { count: 3 }).questions.length, 3);
});

// ---------------------------------------------------------------------------
// Language
// ---------------------------------------------------------------------------

test('the viva is conducted in the student\'s own language', () => {
  for (const [code, shape] of Object.entries(LANGUAGES)) {
    const out = questionsFor(SUBMISSION, QUESTION, { language: code });
    assert.equal(out.language, code);
    assert.equal(out.speechLanguage, shape.speech);
    assert.equal(out.questions.length, QUESTION_COUNT, `${code} is missing questions`);
    for (const q of out.questions) {
      assert.ok(q.text.trim().length > 10, `${code}/${q.id} has no question text`);
    }
  }
});

test('Telugu and Hindi are really written in those languages, not English labelled as them', () => {
  assert.match(questionsFor(SUBMISSION, QUESTION, { language: 'te' }).questions[0].text, /[ఀ-౿]/);
  assert.match(questionsFor(SUBMISSION, QUESTION, { language: 'hi' }).questions[0].text, /[ऀ-ॿ]/);
});

test('a language we do not have is English, not an empty viva', () => {
  const out = questionsFor(SUBMISSION, QUESTION, { language: 'fr' });
  assert.equal(out.language, 'en');
  assert.ok(out.questions.every(q => q.text.length > 10));
});

test('the student\'s own names stay in their own form, whatever the language', () => {
  // Translating a variable name would make the question unanswerable.
  for (const language of ['te', 'hi']) {
    const out = questionsFor(SUBMISSION, QUESTION, { language });
    const nameQuestion = out.questions.find(q => q.kind === 'name');
    if (nameQuestion) assert.match(nameQuestion.text, new RegExp(nameQuestion.about));
  }
});

// ---------------------------------------------------------------------------
// Reading an answer
// ---------------------------------------------------------------------------

test('an answer is read as facts, never as a judgement of quality', () => {
  const code = readCode(PYTHON, 'python');
  const q = { id: 'name:vowel_set', kind: 'name', about: 'vowel_set' };

  const good = readAnswer(answer('vowel_set holds the five vowels so I can check each letter against it'), q, { code });
  assert.equal(good.mentionedSubject, true);
  assert.equal(good.answered, true);
  assert.ok(!('quality' in good) && !('score' in good), 'nothing here rates the answer');

  const empty = readAnswer(answer(''), q, { code });
  assert.equal(empty.answered, false);
  assert.equal(empty.words, 0);
});

test('being asked about a name and not saying it is noticed', () => {
  const code = readCode(PYTHON, 'python');
  const q = { id: 'name:vowel_set', kind: 'name', about: 'vowel_set' };
  const dodged = readAnswer(answer('it is a variable that stores some things for the program'), q, { code });
  assert.equal(dodged.mentionedSubject, false);
  assert.equal(dodged.answered, true, 'they did answer; they just did not answer that');
});

test('a question about nothing in particular does not pretend to check a subject', () => {
  const out = readAnswer(answer('it loops until the end of the word'), { id: 'loop', kind: 'loop', about: null }, { code: readCode(PYTHON) });
  assert.equal(out.mentionedSubject, null, 'null rather than false: there was nothing to mention');
  assert.equal(out.referencedOwnCode, false);
});

test('a very short answer is recorded as short, not as wrong', () => {
  const short = readAnswer(answer('a counter'), { id: 'x', about: null });
  assert.equal(short.veryShort, true);
  assert.equal(short.answered, false, 'two words is not an answer to a viva question');
});

test('a name with regex characters in it does not break reading the answer', () => {
  const q = { id: 'name:a.b', kind: 'name', about: 'a.b[0]' };
  assert.doesNotThrow(() => readAnswer(answer('a.b[0] is the first pair'), q, { code: { chosenNames: ['a.b[0]'] } }));
});

test('the signals say what they counted, so a lecturer can disagree with them', () => {
  const code = readCode(PYTHON, 'python');
  const { questions } = questionsFor(SUBMISSION, QUESTION);
  const out = summarise(questions.map(q =>
    readAnswer(answer('vowel_set and total are the two things I kept, and the loop runs over the word'), q, { code })));

  assert.ok(out.signals.length >= 2);
  for (const signal of out.signals) {
    assert.ok(signal.name && signal.value, 'a signal with no count is an opinion');
    assert.match(String(signal.value), /\d+ of \d+/);
  }
});

test('a one or two answer conversation concludes nothing, whatever those answers were', () => {
  // Written in fixed numbers on purpose. Deriving them from MIN_ANSWERED would make this
  // test agree with any value of it, including 1, and a viva that concludes something from
  // one answer is the thing this rule exists to prevent.
  const code = readCode(PYTHON, 'python');
  const q = { id: 'x', kind: 'edge', about: null };
  const good = () => readAnswer(answer('I check for an empty input first, then loop over the rest'), q, { code });

  assert.equal(summarise([good()]).outcome, OUTCOMES.NOT_ENOUGH, 'one answer');
  assert.equal(summarise([good(), good()]).outcome, OUTCOMES.NOT_ENOUGH, 'two answers');
  assert.notEqual(summarise([good(), good(), good()]).outcome, OUTCOMES.NOT_ENOUGH, 'three is the line');
  assert.equal(MIN_ANSWERED, 3, 'and the constant says so too');
});
