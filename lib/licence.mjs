// Per-college licence keys.
//
// Each college runs SmartCompile on its own cloud. The licence key says which institution it
// is, how many students it has paid for, and until when. The key is signed with Ed25519 by
// the vendor's private key, which never leaves the vendor's PC; the app only holds the
// public key (lib/licence-public-key.mjs), so it can check a key but cannot make one.
// Keys are made with scripts/licence-tool.mjs.
//
// What the licence controls, on purpose, is only the door in: new student accounts. Nothing
// here signs anybody out, closes a lab or stops an exam that is running. A college whose
// licence has lapsed keeps working for its current students while it renews:
//
//   ACTIVE    more than 30 days left                       registrations open up to the cap
//   EXPIRING  30 days or fewer left                        same, with a warning to admins
//   GRACE     ended, but within 30 days of the end date    same, with a stronger warning
//   EXPIRED   more than 30 days past the end date          new registrations paused
//   MISSING / INVALID   no usable key installed            up to 50 students, to get started
//   UNENFORCED          this build has no public key       no licence checks (development)
import { createPublicKey, generateKeyPairSync, sign, verify, createHash } from 'node:crypto';

export const KEY_PREFIX = 'CCL1';
export const WARN_DAYS = 30;
export const GRACE_DAYS = 30;
export const UNLICENSED_STUDENT_ALLOWANCE = 50;
const DAY = 24 * 60 * 60 * 1000;

const b64u = buf => Buffer.from(buf).toString('base64url');
const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

/** Checks the fields a licence must carry. Returns a problem in words, or null. */
export function payloadProblem(p) {
  if (!p || typeof p !== 'object') return 'The licence has no details in it.';
  if (typeof p.institution !== 'string' || !p.institution.trim()) return 'The licence does not name an institution.';
  if (!Number.isInteger(p.studentCap) || p.studentCap < 1) return 'The licence student cap must be a whole number of at least 1.';
  if (!isDate(p.expiresAt)) return 'The licence end date must be a date like 2027-06-30.';
  if (p.issuedAt !== undefined && !isDate(p.issuedAt)) return 'The licence issue date must be a date like 2026-12-03.';
  return null;
}

/** Makes a key pair. The private key is for the vendor's PC only. */
export function newKeyPair() {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  return {
    publicKeyPem: publicKey.export({ type: 'spki', format: 'pem' }).toString(),
    privateKeyPem: privateKey.export({ type: 'pkcs8', format: 'pem' }).toString()
  };
}

/** Signs a licence. Used by scripts/licence-tool.mjs and the tests, never by the server. */
export function signLicence(payload, privateKeyPem) {
  const problem = payloadProblem(payload);
  if (problem) throw new Error(problem);
  const body = b64u(JSON.stringify({ v: 1, ...payload, institution: payload.institution.trim() }));
  const sig = sign(null, Buffer.from(`${KEY_PREFIX}.${body}`), privateKeyPem);
  return `${KEY_PREFIX}.${body}.${b64u(sig)}`;
}

/** Reads and verifies a key. Never throws. */
export function readLicence(key, publicKeyPem) {
  const bad = { ok: false, error: 'This is not a valid SmartCompile licence key. Please copy the whole key exactly as it was sent to you.' };
  if (!publicKeyPem) return { ok: false, error: 'This copy of SmartCompile has no licence public key built in.' };
  const text = String(key ?? '').replace(/\s+/g, '');
  const parts = text.split('.');
  if (parts.length !== 3 || parts[0] !== KEY_PREFIX) return bad;
  try {
    const okSig = verify(null, Buffer.from(`${parts[0]}.${parts[1]}`), createPublicKey(publicKeyPem), Buffer.from(parts[2], 'base64url'));
    if (!okSig) return bad;
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    const problem = payloadProblem(payload);
    if (problem) return { ok: false, error: problem };
    return { ok: true, key: text, licence: payload };
  } catch {
    return bad;
  }
}

/** The last moment the licence covers: the end of its end date in India (UTC+05:30). */
export function licenceEnd(expiresAt) {
  return Date.parse(`${expiresAt}T23:59:59.999+05:30`);
}

const fmt = ms => new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });

export function activeStudentCount(store) {
  return (store.users || []).filter(u => u.role === 'STUDENT' && u.active !== false).length;
}

/** Where the licence stands right now, for the admin screen and for the registration checks. */
export function licenceStatus(store, { publicKey, now = Date.now() } = {}) {
  const studentsUsed = activeStudentCount(store);
  if (!publicKey) {
    return { state: 'UNENFORCED', studentsUsed, studentCap: null, seatsLeft: null, canRegister: true,
      message: 'Licence checks are off in this build (no licence public key is set).' };
  }

  const stored = store.settings?.licence?.key;
  const read = stored ? readLicence(stored, publicKey) : null;
  if (!read?.ok) {
    const cap = UNLICENSED_STUDENT_ALLOWANCE;
    const seatsLeft = Math.max(0, cap - studentsUsed);
    return {
      state: stored ? 'INVALID' : 'MISSING', studentsUsed, studentCap: cap, seatsLeft, canRegister: seatsLeft > 0,
      message: stored
        ? `The installed licence key could not be verified (${read.error}) Up to ${cap} students can register until a valid key is entered.`
        : `No licence key has been entered yet. Up to ${cap} students can register until it is.`
    };
  }

  const l = read.licence;
  const end = licenceEnd(l.expiresAt);
  const graceEnd = end + GRACE_DAYS * DAY;
  const base = {
    institution: l.institution, licenceId: l.id ?? null, studentCap: l.studentCap, studentsUsed,
    issuedAt: l.issuedAt ?? null, expiresAt: l.expiresAt, graceEndsAt: new Date(graceEnd).toISOString(),
    fingerprint: createHash('sha256').update(read.key).digest('hex').slice(0, 12),
    installedAt: store.settings.licence.installedAt ?? null, installedBy: store.settings.licence.installedBy ?? null
  };

  let state, message;
  if (now <= end) {
    const daysLeft = Math.ceil((end - now) / DAY);
    base.daysLeft = daysLeft;
    state = daysLeft <= WARN_DAYS ? 'EXPIRING' : 'ACTIVE';
    message = state === 'EXPIRING'
      ? `The licence ends on ${fmt(end)} (${daysLeft} day${daysLeft === 1 ? '' : 's'} left). Please renew it to avoid any break in new registrations.`
      : `Licensed until ${fmt(end)}.`;
  } else if (now <= graceEnd) {
    state = 'GRACE';
    const graceLeft = Math.ceil((graceEnd - now) / DAY);
    base.graceDaysLeft = graceLeft;
    message = `The licence ended on ${fmt(end)}. Everything keeps working during a ${GRACE_DAYS}-day grace period, `
      + `which ends on ${fmt(graceEnd)} (${graceLeft} day${graceLeft === 1 ? '' : 's'} left). After that, new student registrations pause until it is renewed.`;
  } else {
    state = 'EXPIRED';
    message = `The licence ended on ${fmt(end)} and its grace period ended on ${fmt(graceEnd)}. `
      + 'New student registrations are paused until it is renewed. Students already registered can keep working, and no exam is stopped.';
  }

  const seatsLeft = state === 'EXPIRED' ? 0 : Math.max(0, l.studentCap - studentsUsed);
  if (state !== 'EXPIRED' && seatsLeft === 0) {
    message += ` All ${l.studentCap} student places are in use, so new registrations are paused until more places are added.`;
  }
  return { state, ...base, seatsLeft, canRegister: seatsLeft > 0, message };
}

/**
 * The friendly sentence shown when a new student cannot be added because of the licence, or
 * null when they can. `who` is 'student' for self sign-up and 'staff' for faculty and admins.
 */
export function licenceRefusal(status, who = 'staff') {
  if (status.canRegister) return null;
  const ask = who === 'student'
    ? 'Please let your department coordinator know so they can sort it out. Thank you for your patience!'
    : 'Please ask your SmartCompile platform administrator to renew or extend the licence.';
  if (status.state === 'EXPIRED') {
    return `New student registrations are paused for now because ${status.institution}'s SmartCompile licence needs renewing. `
      + `Students already registered are not affected. ${ask}`;
  }
  if (status.state === 'MISSING' || status.state === 'INVALID') {
    return `This SmartCompile installation has not been activated with a licence key yet, so it is limited to ${status.studentCap} students for now. ${ask}`;
  }
  return `All ${status.studentCap} student places on ${status.institution}'s SmartCompile licence are in use, so new registrations are paused for now. ${ask}`;
}

/** How many more students may be added under the licence, or null when nothing limits it. */
export function licenceSeatsLeft(status) {
  return status.state === 'UNENFORCED' ? null : status.seatsLeft;
}

/** The smaller of two seat limits, where null means no limit. */
export function fewerSeats(a, b) {
  if (a === null || a === undefined) return b ?? null;
  if (b === null || b === undefined) return a;
  return Math.min(a, b);
}

/**
 * Installs or replaces the licence key. Refuses a key that does not verify, or one already
 * past its grace period (it would change nothing). Returns { ok, licence } or { ok:false, error }.
 */
export function installLicence(store, key, { publicKey, now = Date.now(), by = null } = {}) {
  if (!publicKey) return { ok: false, error: 'This copy of SmartCompile has no licence public key built in, so keys cannot be checked.' };
  const read = readLicence(key, publicKey);
  if (!read.ok) return read;
  if (now > licenceEnd(read.licence.expiresAt) + GRACE_DAYS * DAY) {
    return { ok: false, error: `This key ended on ${fmt(licenceEnd(read.licence.expiresAt))}. Please ask for a renewed key.` };
  }
  store.settings = store.settings || {};
  store.settings.licence = { key: read.key, installedAt: new Date(now).toISOString(), installedBy: by };
  return { ok: true, licence: read.licence };
}
