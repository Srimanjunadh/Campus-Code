// bcrypt checks on worker threads give the same answers as bcrypt itself.
// Run: node --test scripts/test-password-check.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { checkPassword } from '../lib/password-check.mjs';

test('right password, wrong password, bad hash, no hash', async () => {
  const hash = bcrypt.hashSync('Correct horse 9', 4);
  assert.equal(await checkPassword('Correct horse 9', hash), true);
  assert.equal(await checkPassword('correct horse 9', hash), false);
  assert.equal(await checkPassword('x', 'not-a-bcrypt-hash'), false);
  assert.equal(await checkPassword('x', null), false);
});

test('many checks at once all come back right', async () => {
  const hash = bcrypt.hashSync('pw-1', 4);
  const answers = await Promise.all(Array.from({ length: 40 }, (_, i) => checkPassword(i % 2 ? 'pw-1' : 'nope', hash)));
  assert.deepEqual(answers, Array.from({ length: 40 }, (_, i) => i % 2 === 1));
});
