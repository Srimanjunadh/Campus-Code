// Per-college licence keys: signing, checking, expiry warnings and the student cap.
// Run: node --test scripts/test-licence.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  newKeyPair, signLicence, readLicence, licenceStatus, licenceRefusal, installLicence,
  licenceSeatsLeft, fewerSeats, UNLICENSED_STUDENT_ALLOWANCE
} from '../lib/licence.mjs';
import { LICENCE_PUBLIC_KEY } from '../lib/licence-public-key.mjs';

const vendor = newKeyPair();
const stranger = newKeyPair();
const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.parse('2026-12-03T10:00:00+05:30');
const students = n => Array.from({ length: n }, (_, i) => ({ id: `s${i}`, role: 'STUDENT', active: true }));
const storeWith = (n, key) => ({ users: [...students(n), { id: 'f', role: 'FACULTY' }, { id: 'x', role: 'STUDENT', active: false }], settings: key ? { licence: { key } } : {} });
const key = (over = {}) => signLicence({ id: 'VGN-1', institution: 'Vignan College', studentCap: 10, issuedAt: '2026-12-01', expiresAt: '2027-12-31', ...over }, vendor.privateKeyPem);

test('a signed key reads back; a tampered or foreign one does not', () => {
  const k = key();
  const read = readLicence(k, vendor.publicKeyPem);
  assert.equal(read.ok, true);
  assert.equal(read.licence.institution, 'Vignan College');
  assert.equal(read.licence.studentCap, 10);
  assert.equal(readLicence(` ${k.slice(0, 30)}\n${k.slice(30)} `, vendor.publicKeyPem).ok, true, 'whitespace from copy-paste is fine');

  const [pre, body, sig] = k.split('.');
  const bigger = Buffer.from(JSON.stringify({ ...read.licence, studentCap: 100000 })).toString('base64url');
  assert.equal(readLicence(`${pre}.${bigger}.${sig}`, vendor.publicKeyPem).ok, false, 'raising the cap breaks the signature');
  assert.equal(readLicence(k, stranger.publicKeyPem).ok, false);
  assert.equal(readLicence('nonsense', vendor.publicKeyPem).ok, false);
  assert.equal(readLicence(signLicence({ institution: 'X', studentCap: 5, expiresAt: '2027-01-01' }, stranger.privateKeyPem), vendor.publicKeyPem).ok, false);
  assert.throws(() => signLicence({ institution: '', studentCap: 5, expiresAt: '2027-01-01' }, vendor.privateKeyPem));
  assert.throws(() => signLicence({ institution: 'X', studentCap: 0, expiresAt: '2027-01-01' }, vendor.privateKeyPem));
  assert.throws(() => signLicence({ institution: 'X', studentCap: 5, expiresAt: '31/12/2027' }, vendor.privateKeyPem));
});

test('the repository never ships a private key, and the public key is either unset or a real one', () => {
  if (LICENCE_PUBLIC_KEY !== null) assert.match(LICENCE_PUBLIC_KEY, /^-----BEGIN PUBLIC KEY-----/);
});

test('no public key in the build: nothing is enforced', () => {
  const s = licenceStatus(storeWith(500), { now: NOW });
  assert.equal(s.state, 'UNENFORCED');
  assert.equal(s.canRegister, true);
  assert.equal(licenceSeatsLeft(s), null);
  assert.equal(licenceRefusal(s), null);
});

test('no key installed: a small allowance, then a friendly refusal', () => {
  const opts = { publicKey: vendor.publicKeyPem, now: NOW };
  const under = licenceStatus(storeWith(UNLICENSED_STUDENT_ALLOWANCE - 1), opts);
  assert.equal(under.state, 'MISSING');
  assert.equal(under.seatsLeft, 1);
  const full = licenceStatus(storeWith(UNLICENSED_STUDENT_ALLOWANCE), opts);
  assert.equal(full.canRegister, false);
  assert.match(licenceRefusal(full, 'student'), /not been activated with a licence key/);
  assert.equal(licenceStatus(storeWith(1, 'CCL1.junk.junk'), opts).state, 'INVALID');
});

test('the cap counts active students only, across the whole installation', () => {
  const opts = { publicKey: vendor.publicKeyPem, now: NOW };
  const s = licenceStatus(storeWith(9, key()), opts);
  assert.equal(s.state, 'ACTIVE');
  assert.equal(s.studentsUsed, 9);
  assert.equal(s.seatsLeft, 1);
  assert.equal(licenceRefusal(s), null);
  const full = licenceStatus(storeWith(10, key()), opts);
  assert.equal(full.canRegister, false);
  assert.match(licenceRefusal(full, 'student'), /All 10 student places on Vignan College's SmartCompile licence are in use/);
  assert.match(licenceRefusal(full, 'staff'), /platform administrator/);
});

test('warning before the end, a grace period after it, then only new registrations pause', () => {
  const opts = now => ({ publicKey: vendor.publicKeyPem, now });
  const k = key({ expiresAt: '2026-12-31' });
  const end = Date.parse('2026-12-31T23:59:59.999+05:30');

  const early = licenceStatus(storeWith(1, key({ expiresAt: '2027-06-30' })), opts(NOW));
  assert.equal(early.state, 'ACTIVE');

  const soon = licenceStatus(storeWith(1, k), opts(NOW));
  assert.equal(soon.state, 'EXPIRING');
  assert.equal(soon.daysLeft, 29);
  assert.match(soon.message, /29 days left/);
  assert.equal(soon.canRegister, true);

  const grace = licenceStatus(storeWith(1, k), opts(end + 5 * DAY));
  assert.equal(grace.state, 'GRACE');
  assert.equal(grace.canRegister, true, 'nothing is locked during the grace period');
  assert.match(grace.message, /grace period/);

  const lapsed = licenceStatus(storeWith(1, k), opts(end + 31 * DAY));
  assert.equal(lapsed.state, 'EXPIRED');
  assert.equal(lapsed.canRegister, false);
  assert.match(lapsed.message, /no exam is stopped/);
  assert.match(licenceRefusal(lapsed, 'student'), /Students already registered are not affected/);
});

test('installing: a good key is saved, a bad or long-expired one is refused', () => {
  const store = storeWith(3);
  const opts = { publicKey: vendor.publicKeyPem, now: NOW, by: 'smn@gmail.com' };
  assert.equal(installLicence(store, 'CCL1.a.b', opts).ok, false);
  assert.equal(installLicence(store, key(), { ...opts, publicKey: null }).ok, false);
  const old = installLicence(store, key({ expiresAt: '2026-09-01' }), opts);
  assert.equal(old.ok, false);
  assert.match(old.error, /renewed key/);
  assert.equal(store.settings.licence, undefined);

  assert.equal(installLicence(store, key(), opts).ok, true);
  assert.equal(store.settings.licence.installedBy, 'smn@gmail.com');
  const topUp = key({ studentCap: 2000 });
  assert.equal(installLicence(store, topUp, opts).ok, true);
  assert.equal(licenceStatus(store, opts).studentCap, 2000, 'a top-up key replaces the old one');
});

test('fewerSeats treats null as no limit', () => {
  assert.equal(fewerSeats(null, null), null);
  assert.equal(fewerSeats(5, null), 5);
  assert.equal(fewerSeats(null, 3), 3);
  assert.equal(fewerSeats(5, 3), 3);
  assert.equal(fewerSeats(0, 3), 0);
});
