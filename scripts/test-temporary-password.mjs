// Temporary passwords must say nothing about the account they belong to.
//
// The defect these cover: `CC@${last4OfRollNumber}#${3 digits}`, where the roll number is the
// student's own sign-in identifier. All but 900 possibilities were public.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { temporaryPassword, leaksIdentifier, ENTROPY_BITS } from '../lib/temporary-password.mjs';

test('a password is the length asked for', () => {
  assert.equal(temporaryPassword().length, 12);
  assert.equal(temporaryPassword({ length: 20 }).length, 20);
});

test('only characters from the alphabet appear', () => {
  for (let i = 0; i < 200; i++) {
    assert.match(temporaryPassword(), /^[A-HJ-NP-Za-km-z2-9]{12}$/);
  }
});

test('the ambiguous characters are left out, because these are typed in by hand', () => {
  const sample = Array.from({ length: 400 }, () => temporaryPassword()).join('');
  for (const ch of ['0', 'O', '1', 'l', 'I']) {
    assert.ok(!sample.includes(ch), `${ch} should not appear in a password somebody has to read`);
  }
});

test('two passwords are not the same', () => {
  const seen = new Set();
  for (let i = 0; i < 500; i++) seen.add(temporaryPassword());
  assert.equal(seen.size, 500);
});

test('there is enough entropy that guessing is not a strategy', () => {
  assert.ok(ENTROPY_BITS >= 64, `only ${ENTROPY_BITS} bits`);
});

test('no character is systematically likelier than another', () => {
  // Written to catch `byte % 57` without the rejection step. 256 is 4 x 57 + 28, so a plain
  // modulo gives the first 28 characters five chances out of 256 and the other 29 only four.
  //
  // The first version of this test compared each character's own count against the expected
  // 1,000 with a 25% tolerance. That looked thorough and caught nothing: the bias moves a
  // single character's count to about 1,111, which is 11% out and sailed through. A mutation
  // run removing the rejection step survived it.
  //
  // Comparing the two groups as a whole is both tighter and steadier, because the sum over 28
  // characters has far less relative noise than any one of them. Unbiased, the first 28 take
  // 28/57 = 49.1% of the draws; with a plain modulo they take 140/256 = 54.7%. Over 57,000
  // draws that gap is around 26 standard deviations, so a tolerance of one percentage point
  // separates them without ever flaking.
  const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const counts = new Map();
  const draws = 57000;
  const sample = Array.from({ length: draws / 12 }, () => temporaryPassword()).join('');
  for (const ch of sample) counts.set(ch, (counts.get(ch) || 0) + 1);
  assert.equal(counts.size, 57, 'every character should turn up at least once');

  const favouredByAModulo = ALPHABET.slice(0, 256 % ALPHABET.length);
  let inFavoured = 0;
  for (const ch of favouredByAModulo) inFavoured += counts.get(ch) || 0;
  const share = inFavoured / sample.length;
  const fair = favouredByAModulo.length / ALPHABET.length;
  assert.ok(
    Math.abs(share - fair) < 0.01,
    `the ${favouredByAModulo.length} characters a modulo would favour took ` +
    `${(share * 100).toFixed(2)}% of the draws; a fair generator gives ${(fair * 100).toFixed(2)}%`
  );

  // And no single character is wildly out either, which a coarser fault would show up as.
  const expected = draws / ALPHABET.length;
  for (const [ch, n] of counts) {
    assert.ok(Math.abs(n - expected) < expected * 0.2, `${ch} appeared ${n} times, expected about ${expected}`);
  }
});

// --- the defect, as a check -------------------------------------------------------------

test('the old shape is recognised as leaking the identifier', () => {
  assert.equal(leaksIdentifier('CC@2026#473', 'CS2026-002'), true);
  assert.equal(leaksIdentifier('HOD@CS#1234', 'EMP-1234'), true);
});

test('a generated password never carries digits from the roll number it belongs to', () => {
  const rolls = ['CS2026-002', 'CS2026-118', 'EEE2024-0451', '2026', '9999'];
  for (const roll of rolls) {
    for (let i = 0; i < 300; i++) {
      const pw = temporaryPassword();
      assert.equal(leaksIdentifier(pw, roll), false, `${pw} leaks part of ${roll}`);
    }
  }
});

test('an identifier with fewer than four digits cannot be leaked', () => {
  assert.equal(leaksIdentifier('abc123', 'X12'), false);
  assert.equal(leaksIdentifier('abc123', ''), false);
  assert.equal(leaksIdentifier('abc123', null), false);
});

test('a leak is found anywhere in the identifier, not only at the end', () => {
  // The old code took the last four digits, so a check that only looked there would pass a
  // password built from the first four instead.
  assert.equal(leaksIdentifier('pw1234xx', 'CS12345678'), true);
  assert.equal(leaksIdentifier('pw5678xx', 'CS12345678'), true);
  assert.equal(leaksIdentifier('pw3456xx', 'CS12345678'), true);
});

test('a missing password is not a leak', () => {
  assert.equal(leaksIdentifier(null, 'CS2026-002'), false);
  assert.equal(leaksIdentifier('', 'CS2026-002'), false);
});
