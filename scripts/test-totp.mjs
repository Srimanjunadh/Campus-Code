// Run: node --test scripts/test-totp.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  base32Encode, base32Decode, generateSecret, totpCode, verifyCode,
  otpauthUrl, generateRecoveryCodes, normaliseRecoveryCode, TOTP
} from '../lib/totp.mjs';

// RFC 6238 appendix B. The secret is the ASCII string "12345678901234567890"; the published
// codes are eight digits and this module produces six, so the expectation is the last six.
//
// These are the only assertions here that prove anything about correctness. Everything else
// in this file would pass just as happily against an implementation that was internally
// consistent and agreed with no authenticator app on earth -- which is precisely the failure
// this kind of code produces, because a byte-order or truncation mistake gives stable,
// plausible, wrong codes.
const RFC_SECRET = base32Encode(Buffer.from('12345678901234567890', 'ascii'));

const RFC_VECTORS = [
  [59, '94287082'],
  [1111111109, '07081804'],
  [1111111111, '14050471'],
  [1234567890, '89005924'],
  [2000000000, '69279037'],
  [20000000000, '65353130']
];

test('the published RFC 6238 vectors come out right', () => {
  for (const [seconds, eightDigits] of RFC_VECTORS) {
    assert.equal(totpCode(RFC_SECRET, { at: seconds * 1000 }), eightDigits.slice(-6),
      `T = ${seconds}`);
  }
});

test('the last vector is past 2^32 seconds, which a 32-bit shift would get wrong', () => {
  // 20000000000 seconds is counter 666666666, fine -- but the counter is written as two
  // 32-bit halves and getting the high half with `counter >>> 32` is a no-op in JavaScript.
  // This vector is in the RFC for a reason; it is the one that catches that.
  const counter = Math.floor(20000000000 / TOTP.STEP_SECONDS);
  assert.ok(counter < 2 ** 32, 'counter still fits in 32 bits');
  assert.equal(totpCode(RFC_SECRET, { at: 20000000000 * 1000 }), '353130');

  // And a counter that genuinely needs the high half.
  const far = 2 ** 33 * TOTP.STEP_SECONDS * 1000;
  assert.match(totpCode(RFC_SECRET, { at: far }), /^\d{6}$/);
});

test('base32 round-trips, including lengths that do not divide by five', () => {
  for (const text of ['', 'a', 'ab', 'abc', 'abcd', 'abcde', 'abcdef', '12345678901234567890']) {
    const bytes = Buffer.from(text, 'ascii');
    assert.deepEqual(base32Decode(base32Encode(bytes)), bytes, `"${text}"`);
  }
});

test('base32 matches the RFC 4648 examples', () => {
  // Checking the encoder against itself would not notice a wrong alphabet or wrong bit order.
  assert.equal(base32Encode(Buffer.from('f')), 'MY');
  assert.equal(base32Encode(Buffer.from('fo')), 'MZXQ');
  assert.equal(base32Encode(Buffer.from('foo')), 'MZXW6');
  assert.equal(base32Encode(Buffer.from('foob')), 'MZXW6YQ');
  assert.equal(base32Encode(Buffer.from('fooba')), 'MZXW6YTB');
  assert.equal(base32Encode(Buffer.from('foobar')), 'MZXW6YTBOI');
});

test('base32 refuses what is not base32', () => {
  // 0, 1 and 8 are absent from the alphabet on purpose, because they are the characters
  // people mistake for O, l and B when copying a secret by hand.
  assert.throws(() => base32Decode('ABC!'), /Not base32/);
  assert.throws(() => base32Decode('01810'), /Not base32/);
  // Padding and spaces are presentation, and apps show secrets in spaced groups.
  assert.deepEqual(base32Decode('MZXW6==='), base32Decode('MZXW6'));
  assert.deepEqual(base32Decode('MZXW 6YTB OI'), Buffer.from('foobar'));
  assert.deepEqual(base32Decode('mzxw6ytboi'), Buffer.from('foobar'));
});

test('a generated secret is the right length and usable', () => {
  const secret = generateSecret();
  assert.equal(base32Decode(secret).length, 20, 'twenty bytes, as RFC 4226 recommends');
  assert.match(totpCode(secret), /^\d{6}$/);
  assert.notEqual(generateSecret(), secret);
});

test('a code is right for its own moment and wrong half a minute later', () => {
  const secret = generateSecret();
  const now = 1_700_000_000_000;
  const code = totpCode(secret, { at: now });

  assert.equal(verifyCode(secret, code, { at: now, window: 0 }), true);
  assert.equal(verifyCode(secret, code, { at: now + 60_000, window: 0 }), false,
    'two steps later it is no longer the code');
});

test('one step either side is forgiven, and two is not', () => {
  const secret = generateSecret();
  const now = 1_700_000_000_000;
  const code = totpCode(secret, { at: now });

  assert.equal(verifyCode(secret, code, { at: now + 30_000 }), true, 'a phone 30s fast');
  assert.equal(verifyCode(secret, code, { at: now - 30_000 }), true, 'a phone 30s slow');
  assert.equal(verifyCode(secret, code, { at: now + 90_000 }), false, 'a phone 90s out');
});

test('another secret does not open this one', () => {
  const mine = generateSecret();
  const theirs = generateSecret();
  const now = 1_700_000_000_000;
  assert.equal(verifyCode(mine, totpCode(theirs, { at: now }), { at: now }), false);
});

test('a malformed code is refused rather than coerced', () => {
  const secret = generateSecret();
  for (const bad of ['', '    ', '12345', '1234567', 'abcdef', '12 34 5', null, undefined, {}, '000000.0']) {
    assert.equal(verifyCode(secret, bad), false, JSON.stringify(bad));
  }
  // Spaces inside a six-digit code are how authenticators display it, so they are stripped.
  const now = 1_700_000_000_000;
  const code = totpCode(secret, { at: now });
  assert.equal(verifyCode(secret, `${code.slice(0, 3)} ${code.slice(3)}`, { at: now }), true);
});

test('the enrolment URL is one an authenticator can read', () => {
  const secret = generateSecret();
  const url = otpauthUrl({ secret, account: 'anjali.singh@campus.edu' });

  assert.match(url, /^otpauth:\/\/totp\//);
  const parsed = new URL(url);
  assert.equal(parsed.searchParams.get('secret'), secret);
  assert.equal(parsed.searchParams.get('digits'), '6');
  assert.equal(parsed.searchParams.get('period'), '30');
  assert.equal(parsed.searchParams.get('algorithm'), 'SHA1');
  assert.equal(parsed.searchParams.get('issuer'), 'Campus Code');

  // The label carries the issuer and the account, both escaped. An account name with a
  // space or an @ in it must not break the URL.
  assert.ok(url.includes('Campus%20Code:anjali.singh%40campus.edu'), url);

  const spaced = otpauthUrl({ secret, account: 'Prof Anjali Singh', issuer: 'Apex Institute' });
  assert.doesNotThrow(() => new URL(spaced));
  assert.ok(spaced.includes('Apex%20Institute:Prof%20Anjali%20Singh'), spaced);
});

test('the enrolment URL refuses to be built without its parts', () => {
  assert.throws(() => otpauthUrl({ account: 'a@b.c' }), /needs a secret/);
  assert.throws(() => otpauthUrl({ secret: generateSecret() }), /needs an account/);
});

test('recovery codes are distinct, readable, and comparable', () => {
  const codes = generateRecoveryCodes(8);
  assert.equal(codes.length, 8);
  assert.equal(new Set(codes).size, 8, 'no duplicates');
  for (const code of codes) {
    assert.match(code, /^[A-Z2-7]{5}-[A-Z2-7]{5}$/, code);
  }
  assert.notDeepEqual(generateRecoveryCodes(8), codes);

  // How they are compared: the dash and the case are presentation. Somebody reading one off
  // paper into a phone will type it in whatever form they like.
  const [first] = codes;
  assert.equal(normaliseRecoveryCode(first), normaliseRecoveryCode(first.toLowerCase()));
  assert.equal(normaliseRecoveryCode(first), normaliseRecoveryCode(first.replace('-', '')));
  assert.equal(normaliseRecoveryCode(first), normaliseRecoveryCode(` ${first} `));
  assert.notEqual(normaliseRecoveryCode(codes[0]), normaliseRecoveryCode(codes[1]));
});

test('normalising does not make two different codes equal', () => {
  // Stripping characters to be forgiving can go too far: if it stripped digits, every code
  // would collapse towards the same string.
  const codes = generateRecoveryCodes(40).map(normaliseRecoveryCode);
  assert.equal(new Set(codes).size, 40);
  for (const code of codes) assert.equal(code.length, 10);
});
