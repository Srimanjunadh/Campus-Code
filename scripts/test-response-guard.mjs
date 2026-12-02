// Tests for lib/response-guard.mjs -- the check every JSON response passes through.
// Run: node --test scripts/test-response-guard.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scrubSecrets, processSecrets, REDACTED } from '../lib/response-guard.mjs';

// A fixed set, so these tests do not depend on what is in the environment when they run.
const SECRETS = ['postgresql://u:supersecretpw@db.example:5432/app', 'gsk_live_abcdefghijklmnop'];
const scrub = (v, opts) => scrubSecrets(v, { secrets: SECRETS, ...opts });

test('1 - the leak that started this: a stored record spread into a response', () => {
  // What GET /api/integrations/config did. The mask was there; so was the key beside it.
  const { value, found } = scrub({
    groq: { provider: 'Groq', apiKey: 'gsk_live_abcdefghijklmnop', apiKeyMasked: 'gsk_••••mnop' }
  });
  assert.deepEqual(found, ['groq.apiKey']);
  assert.ok(!('apiKey' in value.groq), 'the field is dropped, not blanked');
  assert.equal(value.groq.apiKeyMasked, 'gsk_••••mnop', 'the mask is left alone');
  assert.equal(value.groq.provider, 'Groq');
});

test('2 - a password hash carried along by a user record', () => {
  const { value, found } = scrub({ user: { email: 'a@b.c', passwordHash: '$2b$10$abcdefghijkl' } });
  assert.deepEqual(found, ['user.passwordHash']);
  assert.ok(!('passwordHash' in value.user));
  assert.equal(value.user.email, 'a@b.c');
});

test('3 - separators and case do not hide a field', () => {
  for (const key of ['apiKey', 'api_key', 'API-KEY', 'ApiKey', 'password_hash', 'PASSWORD']) {
    const { found } = scrub({ [key]: 'a-real-value-here' });
    assert.deepEqual(found, [key], `${key} is recognised`);
  }
});

test('4 - a renamed field is still caught, by its value', () => {
  // The case a name list cannot see: someone calls it `connection` or `cfg` or `b64`.
  const { value, found } = scrub({ db: { connection: 'postgresql://u:supersecretpw@db.example:5432/app' } });
  assert.deepEqual(found, ['db.connection']);
  assert.equal(value.db.connection, REDACTED);
});

test('5 - a secret embedded in a longer string is caught', () => {
  const { value, found } = scrub({ note: 'connecting to gsk_live_abcdefghijklmnop now' });
  assert.deepEqual(found, ['note']);
  assert.equal(value.note, REDACTED);
});

test('6 - any credentialed URL is caught, not only the ones we know', () => {
  // A connection string for some other service, which processSecrets has never heard of.
  const { value, found } = scrub({ smtp: 'smtps://postmaster:hunter2pw@mail.example.com:465' });
  assert.deepEqual(found, ['smtp']);
  assert.equal(value.smtp, REDACTED);
});

test('7 - a URL with no credentials in it is left alone', () => {
  const url = 'https://api.example.com/v1/items?page=2';
  const { value, found } = scrub({ url });
  assert.deepEqual(found, []);
  assert.equal(value.url, url, 'most URLs are not secrets and must survive');
});

test('8 - a session token is not a secret to the person it was minted for', () => {
  // The sign-in route's whole job is to return one. If this ever starts failing, sign-in is
  // broken for every client.
  const { value, found } = scrub({ token: 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.sig', user: { email: 'a@b.c' } });
  assert.deepEqual(found, []);
  assert.ok(value.token.startsWith('eyJ'));
});

test('9 - an empty password field is not reported', () => {
  // Reporting a null password would mean a CRITICAL audit entry for an ordinary response,
  // which is how people learn to ignore an alarm.
  for (const empty of [null, undefined, '']) {
    const { value, found } = scrub({ user: { email: 'a@b.c', password: empty } });
    assert.deepEqual(found, [], `${JSON.stringify(empty)} is not a leak`);
    assert.ok(!('password' in value.user), 'but it is still not served');
  }
});

test('10 - an allow is an exact path, and does not spread to a similar one', () => {
  const payload = {
    credentials: { password: 'Tm9wZTEyMzQ1' },
    student: { password: 'should-not-survive' }
  };
  const { value, found } = scrub(payload, { allow: ['credentials.password'] });
  assert.equal(value.credentials.password, 'Tm9wZTEyMzQ1', 'the one-time credential is returned');
  assert.deepEqual(found, ['student.password'], 'the record alongside it is not');
  assert.ok(!('password' in value.student));
});

test('11 - secrets are found inside arrays, at any depth', () => {
  const { value, found } = scrub({
    rows: [{ ok: 1 }, { nested: { deeper: [{ passwordHash: '$2b$10$x' }] } }]
  });
  assert.deepEqual(found, ['rows.1.nested.deeper.0.passwordHash']);
  assert.equal(value.rows[0].ok, 1);
  assert.ok(!('passwordHash' in value.rows[1].nested.deeper[0]));
});

test('12 - a short secret in the environment is ignored', () => {
  // A twelve-character floor. Searching every response for a six-character string would
  // redact ordinary data wherever those six characters happened to appear.
  assert.deepEqual(processSecrets({ GROQ_API_KEY: 'abc' }), []);
  assert.deepEqual(processSecrets({ GROQ_API_KEY: 'abcdefghijklmnop' }), ['abcdefghijklmnop']);
});

test('13 - a connection string also yields its password on its own', () => {
  // Because a URL is often taken apart and only partly put back together.
  const got = processSecrets({ DATABASE_URL: 'postgresql://u:a-long-enough-pw@h:5432/d' });
  assert.ok(got.includes('postgresql://u:a-long-enough-pw@h:5432/d'), 'the whole string');
  assert.ok(got.includes('a-long-enough-pw'), 'and the password by itself');
});

test('14 - a percent-encoded password is matched as the server would use it', () => {
  const got = processSecrets({ DATABASE_URL: 'postgresql://u:p%40ssword%2Dlong@h:5432/d' });
  assert.ok(got.includes('p@ssword-long'), 'decoded, since that is the value pg reports');
});

test('15 - a clean response passes through unchanged', () => {
  const payload = { ok: true, count: 3, items: ['a', 'b'], nested: { n: null } };
  const { value, found } = scrub(payload);
  assert.deepEqual(found, []);
  assert.deepEqual(value, payload);
});

test('16 - a cycle does not hang the walk', () => {
  // JSON.stringify will refuse this anyway, but it must refuse it rather than us spinning.
  const a = { name: 'a' };
  a.self = a;
  const { found } = scrub({ a });
  assert.deepEqual(found, []);
});
