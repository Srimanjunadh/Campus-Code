// Time-based one-time passwords, RFC 6238, with no dependency.
//
// This is the sort of code that is easy to write, looks right, and is wrong: a byte order
// mistake, an off-by-one in the counter, or a careless modulo produces codes that are stable
// and self-consistent and that no authenticator app will ever agree with. Testing it against
// codes this module itself generated proves only that it agrees with itself.
//
// So scripts/test-totp.mjs checks it against the published test vectors in RFC 6238 appendix
// B, which are the codes every correct implementation produces for a known secret at known
// times. That is the only check that means anything here.
//
// Deliberately not supported: SHA-256 and SHA-512 variants, and digit counts other than six.
// Every authenticator people actually have does SHA-1 and six digits, and an enrolment QR
// that quietly asks for something else is an account whose owner cannot sign in.

import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const STEP_SECONDS = 30;
const DIGITS = 6;

// RFC 4648 base32, which is what an authenticator's otpauth:// URL carries.
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function base32Encode(bytes) {
  let bits = 0, value = 0, out = '';
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += ALPHABET[(value << (5 - bits)) & 31];
  return out;
}

export function base32Decode(text) {
  const clean = String(text).toUpperCase().replace(/=+$/, '').replace(/\s+/g, '');
  let bits = 0, value = 0;
  const out = [];
  for (const char of clean) {
    const index = ALPHABET.indexOf(char);
    if (index === -1) throw new Error(`Not base32: ${char}`);
    value = (value << 5) | index;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

/** A new shared secret. Twenty bytes is what RFC 4226 recommends and what apps expect. */
export function generateSecret() {
  return base32Encode(randomBytes(20));
}

/**
 * The code for a secret at a moment.
 *
 * `at` is in milliseconds, like Date.now(), because every caller here has one of those and
 * converting in the caller is where an off-by-a-thousand gets in.
 */
export function totpCode(secret, { at = Date.now(), step = STEP_SECONDS } = {}) {
  const counter = Math.floor(at / 1000 / step);

  // Eight bytes, most significant first. JavaScript bit operators are 32-bit, so the high
  // half is written with division rather than a shift -- `counter >>> 32` is a no-op and a
  // counter above 2^32 would silently wrap, which happens in the year 6053 but also in any
  // test that passes a large `at`.
  const message = Buffer.alloc(8);
  message.writeUInt32BE(Math.floor(counter / 2 ** 32), 0);
  message.writeUInt32BE(counter % 2 ** 32, 4);

  const digest = createHmac('sha1', base32Decode(secret)).update(message).digest();

  // Dynamic truncation, RFC 4226 section 5.3. The top bit is masked off because the result
  // is read as a signed 31-bit number.
  const offset = digest[digest.length - 1] & 0x0f;
  const binary =
    ((digest[offset] & 0x7f) << 24) |
    (digest[offset + 1] << 16) |
    (digest[offset + 2] << 8) |
    digest[offset + 3];

  return String(binary % 10 ** DIGITS).padStart(DIGITS, '0');
}

/**
 * Whether a code is right for a secret, allowing for clocks that disagree.
 *
 * `window` is how many 30-second steps either side are accepted. One is the usual choice: it
 * forgives a phone up to 30 seconds out, and widening it lengthens the time a code someone
 * read over your shoulder stays usable.
 */
export function verifyCode(secret, code, { at = Date.now(), window = 1, step = STEP_SECONDS } = {}) {
  const given = String(code ?? '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(given)) return false;

  for (let drift = -window; drift <= window; drift++) {
    const expected = totpCode(secret, { at: at + drift * step * 1000, step });
    // Constant-time, so the comparison cannot be used to learn the code a digit at a time.
    // Both are six ASCII digits, so the lengths always match.
    if (timingSafeEqual(Buffer.from(expected), Buffer.from(given))) return true;
  }
  return false;
}

/** The otpauth:// URL an authenticator reads from the enrolment QR code. */
export function otpauthUrl({ secret, account, issuer = 'SmartCompile' }) {
  if (!secret) throw new Error('otpauthUrl needs a secret');
  if (!account) throw new Error('otpauthUrl needs an account name');

  // The label is "Issuer:account" and the issuer is repeated as a parameter. Both are
  // required: apps differ in which one they read, and one that reads neither shows the
  // person a row with no idea what it is for.
  const label = `${encodeURIComponent(issuer)}:${encodeURIComponent(account)}`;
  const params = new URLSearchParams({
    secret,
    issuer,
    algorithm: 'SHA1',
    digits: String(DIGITS),
    period: String(STEP_SECONDS)
  });
  return `otpauth://totp/${label}?${params}`;
}

/**
 * Codes for getting back in when the phone is gone.
 *
 * Without these, losing a phone means an administrator has to turn multi-factor off for that
 * account, and a support process that does that on request is a way around the whole thing.
 */
export function generateRecoveryCodes(count = 8) {
  return Array.from({ length: count }, () => {
    const raw = base32Encode(randomBytes(10)).slice(0, 10);
    return `${raw.slice(0, 5)}-${raw.slice(5)}`;
  });
}

/** How a recovery code is compared: case and dashes are presentation, not secret. */
export function normaliseRecoveryCode(code) {
  return String(code ?? '').toUpperCase().replace(/[^A-Z2-7]/g, '');
}

export const TOTP = Object.freeze({ STEP_SECONDS, DIGITS });
