// Temporary passwords for accounts an administrator creates.
//
// These used to be built from the account's own roll number and a small random number:
//
//   const rollSuffix = rollNumber.replace(/[^0-9]/g, '').slice(-4) || '2026';
//   const generatedPassword = `CC@${rollSuffix}#${Math.floor(100 + Math.random() * 900)}`;
//
// Every part of that except the last three digits was public. The prefix was fixed, and the
// four digits in the middle came from the roll number, which is the student's own sign-in
// identifier -- so anybody who knew who they were attacking knew all but 900 possibilities.
// Heads of department had the same shape with four digits and their department code:
// `HOD@CS#1234`, so 9000. Against the login rate limit of ten attempts per identifier per
// fifteen minutes, 900 guesses is about a day of patient work for a specific, named student,
// and the attacker knows when they have succeeded.
//
// `Math.random` made it worse but was not the main problem. It is a non-cryptographic
// generator seeded per process, so its output is predictable from other output; but a
// cryptographically perfect choice among 900 is still a choice among 900.
//
// So the shape is gone. A temporary password now carries no information about the account it
// belongs to, and comes from the system's cryptographic generator.

import { randomBytes } from 'node:crypto';

// No O/0, I/l/1, or similar pairs: these are printed, handed over and typed in by hand, and a
// password somebody cannot read is a password they will ask to have reset.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
const LENGTH = 12;

// 57 characters over 12 positions is about 70 bits, which no amount of guessing against a rate
// limit will reach.
export const ENTROPY_BITS = Math.round(LENGTH * Math.log2(ALPHABET.length));

/**
 * A temporary password that says nothing about its owner.
 *
 * Rejection sampling rather than a modulo: 256 does not divide by 57, so `byte % 57` would
 * make the first 28 letters of the alphabet likelier than the rest. The bias is small and
 * would never show up in testing, which is exactly why it is worth not having.
 */
export function temporaryPassword({ length = LENGTH, alphabet = ALPHABET } = {}) {
  const limit = Math.floor(256 / alphabet.length) * alphabet.length;
  let out = '';
  while (out.length < length) {
    for (const byte of randomBytes(length * 2)) {
      if (byte >= limit) continue;
      out += alphabet[byte % alphabet.length];
      if (out.length === length) break;
    }
  }
  return out;
}

/**
 * Whether a password carries part of the identifier it belongs to -- the defect above, stated
 * as a check so it cannot come back quietly. Any run of four or more digits from the
 * identifier appearing in the password counts.
 */
export function leaksIdentifier(password, identifier) {
  const digits = String(identifier || '').replace(/\D/g, '');
  if (digits.length < 4 || !password) return false;
  for (let i = 0; i + 4 <= digits.length; i++) {
    if (String(password).includes(digits.slice(i, i + 4))) return true;
  }
  return false;
}
