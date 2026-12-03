// Unit tests for lib/similarity.mjs.
// Run: node --test scripts/test-similarity.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  stripNoise, tokenise, fingerprint, similarity, similarPairs, codeFacts, aiSignals
} from '../lib/similarity.mjs';

const ORIGINAL = `
def two_sum(nums, target):
    seen = {}
    for i, n in enumerate(nums):
        comp = target - n
        if comp in seen:
            return seen[comp], i
        seen[n] = i
    return None
`;

// The same program with every name changed, the comments added and the layout altered.
const RENAMED = `
# Finds a pair that adds to the target.
def find_pair(values, goal):
    # a map of what we have seen so far
    cache = {}

    for index, value in enumerate(values):
        needed = goal - value

        if needed in cache:
            return cache[needed], index

        cache[value] = index

    return None
`;

const DIFFERENT = `
def bubble_sort(items):
    for i in range(len(items)):
        for j in range(len(items) - i - 1):
            if items[j] > items[j + 1]:
                items[j], items[j + 1] = items[j + 1], items[j]
    return items
`;

test('comments and string contents are stripped before anything is compared', () => {
  const out = stripNoise('x = "hello world"  # add them up\ny = 1 /* note */ + 2');
  assert.equal(out.includes('hello world'), false);
  assert.equal(out.includes('add them up'), false);
  assert.equal(out.includes('note'), false);
  assert.ok(out.includes('+'));
});

test('a Python docstring is stripped, and a URL in a string survives tokenising', () => {
  assert.equal(stripNoise('def f():\n    """Explains f."""\n    return 1').includes('Explains'), false);
  assert.ok(tokenise('u = "https://x.test/a"').includes('"S"'));
});

test('every identifier becomes the same token, so renaming hides nothing', () => {
  assert.deepEqual(tokenise('total = count + 1'), ['N', '=', 'N', '+', '#']);
  assert.deepEqual(tokenise('t = c + 1'), tokenise('grand_total = item_count + 1'));
});

test('keywords are kept, because they are the shape of the program', () => {
  assert.deepEqual(tokenise('if x: return y'), ['if', 'N', ':', 'return', 'N']);
});

test('the same program with every name changed is still the same program', () => {
  const score = similarity(ORIGINAL, RENAMED);
  assert.ok(score >= 70, `renamed copy scored ${score}, which should be high`);
});

test('two different programs are not alike', () => {
  const score = similarity(ORIGINAL, DIFFERENT);
  assert.ok(score < 40, `different programs scored ${score}, which should be low`);
});

test('a program is identical to itself, and empty code is never alike', () => {
  assert.equal(similarity(ORIGINAL, ORIGINAL), 100);
  assert.equal(similarity('', ORIGINAL), 0);
  assert.equal(similarity('', ''), 0);
  assert.equal(similarity(null, undefined), 0);
});

test('a program shorter than one window still gets a fingerprint', () => {
  assert.ok(fingerprint('a = 1 + 2 * 3').size > 0);
  assert.equal(fingerprint('a').size, 0, 'a fragment too short to mean anything does not');
});

const sub = (id, userId, code, extra = {}) => ({
  id, userId, questionId: 'q-1', assessmentId: 'asm-1', sourceCode: code,
  studentName: `Student ${userId}`, rollNumber: `CS-${userId}`, language: 'Python',
  submittedAt: '2026-03-05T10:00:00Z', ...extra
});

test('pairs above the threshold are reported, most alike first, and each pair once', () => {
  const pairs = similarPairs([
    sub('s1', 'u1', ORIGINAL),
    sub('s2', 'u2', RENAMED),
    sub('s3', 'u3', DIFFERENT),
    sub('s4', 'u4', ORIGINAL)
  ], { threshold: 60 });

  assert.ok(pairs.length >= 2);
  assert.equal(pairs[0].similarityPct, 100, 'the identical pair comes first');
  assert.ok(pairs.every(p => p.left.userId !== p.right.userId));
  for (let i = 1; i < pairs.length; i++) {
    assert.ok(pairs[i - 1].similarityPct >= pairs[i].similarityPct, 'sorted most alike first');
  }
  const seen = new Set(pairs.map(p => [p.left.submissionId, p.right.submissionId].sort().join('|')));
  assert.equal(seen.size, pairs.length, 'no pair appears twice');
});

test('a student is never compared with their own other attempts', () => {
  const pairs = similarPairs([sub('s1', 'u1', ORIGINAL), sub('s2', 'u1', ORIGINAL)], { threshold: 50 });
  assert.deepEqual(pairs, []);
});

test('a pair carries who, what and when, so a marker can act on it', () => {
  const [pair] = similarPairs([sub('s1', 'u1', ORIGINAL), sub('s2', 'u2', ORIGINAL)], { threshold: 50 });
  assert.equal(pair.questionId, 'q-1');
  assert.equal(pair.left.rollNumber, 'CS-u1');
  assert.equal(pair.right.name, 'Student u2');
  assert.equal(pair.left.submittedAt, '2026-03-05T10:00:00Z');
});

test('submissions with no code are left out rather than matched to each other', () => {
  assert.deepEqual(similarPairs([sub('s1', 'u1', '   '), sub('s2', 'u2', '')], { threshold: 1 }), []);
});

test('the limit is honoured', () => {
  const many = Array.from({ length: 6 }, (_, i) => sub(`s${i}`, `u${i}`, ORIGINAL));
  assert.equal(similarPairs(many, { threshold: 50, limit: 3 }).length, 3);
});

test('code facts count what a reader would notice', () => {
  const facts = codeFacts(`
# Adds two numbers.
def add(a, b):
    """Returns the sum of a and b."""
    return a + b  # the sum
`);
  assert.equal(facts.functions, 1);
  assert.equal(facts.docstrings, 1);
  assert.ok(facts.commentRatio > 0.3);
  assert.ok(facts.shortNames >= 2, 'a and b are short names');
});

test('a student who writes plainly raises no signals', () => {
  const plain = `
n = int(input())
s = 0
for i in range(n):
    s += int(input())
print(s)
`;
  const { signals, signalCount } = aiSignals(plain);
  assert.equal(signalCount, 0, JSON.stringify(signals));
});

test('code that reads as though nobody wrote it raises signals, never a score', () => {
  const polished = `
def calculate_total_sum(input_numbers):
    """
    Calculate the sum of the given numbers.

    Time complexity: O(n), where n is the number of elements.
    """
    # Initialise the running total.
    running_total = 0
    # Iterate over each number in the collection.
    for current_number in input_numbers:
        # Add the current number to the running total.
        running_total += current_number
    # Return the final result.
    return running_total


def read_numbers_from_input():
    """Read the numbers from standard input and validate them."""
    try:
        # Read the count of numbers.
        number_count = int(input())
        # Collect the numbers.
        collected_numbers = []
        for _ in range(number_count):
            collected_numbers.append(int(input()))
        return collected_numbers
    except ValueError:
        # Handle invalid input gracefully.
        return []
`;
  const result = aiSignals(polished);
  assert.ok(result.signalCount >= 3, JSON.stringify(result.signals));
  assert.ok(result.signals.some(s => s.id === 'docstring-on-every-function'));
  assert.ok(result.signals.some(s => s.id === 'textbook-explanation'));
  assert.equal(result.score, undefined, 'there is deliberately no score');
  assert.equal(result.probability, undefined, 'and deliberately no probability');
  assert.match(result.disclaimer, /not evidence/);
  assert.match(result.disclaimer, /Nobody should be marked down on this alone/);
});

test('every signal states what a person could check for themselves', () => {
  for (const signal of aiSignals('def f():\n    """x"""\n    pass').signals) {
    assert.ok(signal.note.length > 20, `${signal.id} needs a readable note`);
    assert.equal(/\b(cheat|cheating|AI-generated|plagiarised|guilty)\b/i.test(signal.note), false,
      `${signal.id} must not accuse anyone`);
  }
});

test('copy detection compares each student\'s latest lab code on an experiment, once per pair', async () => {
  const { labSimilarity } = await import('../lib/similarity.mjs');
  const A = 'a = int(input())\nb = int(input())\nif a > b:\n    print(a)\nelse:\n    print(b)\n';
  const renamed = 'x = int(input())\ny = int(input())\nif x > y:\n    print(x)\nelse:\n    print(y)\n';
  const other = 'nums = list(map(int, input().split()))\ntotal = 0\nfor n in nums:\n    total += n * n\nprint(total)\n';
  const sub = (userId, sourceCode, t, extra = {}) => ({ id: `${userId}-${t}`, userId, experimentId: 'e1', stage: 'LAB', sourceCode, submittedAt: new Date(Date.UTC(2026, 11, 1, 10, t)).toISOString(), ...extra });
  const submissions = [
    sub('s1', other, 1), sub('s1', A, 2), // s1's latest is A
    sub('s2', renamed, 3), sub('s2', renamed, 4),
    sub('s3', other, 5),
    sub('s4', A, 6, { stage: 'INTERNAL' }), // exam work is not compared here
    sub('outsider', A, 7)
  ];
  const [e] = labSimilarity({ experiments: [{ id: 'e1', number: 1, title: 'Largest' }], students: ['s1', 's2', 's3', 's4'].map(id => ({ id })), submissions });
  assert.equal(e.compared, 3);
  assert.equal(e.pairs.length, 1, 'one pair, not one per run');
  assert.deepEqual([e.pairs[0].left.userId, e.pairs[0].right.userId].sort(), ['s1', 's2']);
  assert.ok(e.pairs[0].similarityPct >= 80);
  assert.ok(e.pairs[0].left.code && e.pairs[0].right.code, 'faculty can read both');
});
