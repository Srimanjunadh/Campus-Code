// The platform governance screen, made to govern something.
//
// A platform administrator has a Settings screen with eleven controls on it, including three
// under the heading "Security & Authentication Rules": a session timeout, a failed-login
// lockout threshold, and a complex-password requirement. The screen reads them, writes them
// back, and says "Platform governance settings updated and saved."
//
// Nothing read them. `dbStore.settings` was written by one route and read by one route, and no
// other line in the system touched it. An administrator who set "lock out after 3 failed
// logins" and ticked "require complex passwords" had changed nothing at all, and had been
// told the opposite. The passing score, the assessment duration, the attempt limit and the
// code execution timeout were the same -- each had a literal somewhere else that was the real
// answer.
//
// A security control that only appears to work is worse than an absent one, because somebody
// relies on it. This module is the single place a setting is read from, so that wiring a
// control up is one line at the point of use rather than a hunt through 179 routes.
//
// Two rules here, and they pull in opposite directions on purpose:
//
//   Reading never fails. A missing or malformed stored value falls back to the default, so a
//   corrupt settings document cannot lock everybody out or make every password invalid.
//
//   Writing is strict. settingsProblem() refuses a value out of range rather than storing it,
//   because a value that is quietly replaced on read is the same lie in a different place:
//   the screen would show 0 and the system would use 60.

/** The value used when nothing valid is stored. Each is the behaviour the code had before. */
export const DEFAULTS = Object.freeze({
  // 7 days was the hardcoded token lifetime. It stays the default so no existing install is
  // signed out by this change; an administrator who wants an hour can now actually have one.
  sessionTimeoutMinutes: 7 * 24 * 60,
  maxFailedLogins: 10,
  requireComplexPassword: false,
  passingScorePct: 50,
  defaultAssessmentDurationMin: 90,
  maxAttemptsAllowed: 2,
  codeExecutionTimeoutSec: 8,

  // How long the records that are kept for accountability rather than for teaching are
  // held. Two years of audit trail covers a dispute raised about the previous academic
  // year, which is the case these records exist for. The entry ceiling is a safety limit,
  // not a policy: see lib/retention.mjs for why both are needed.
  auditLogDays: 730,
  auditLogMaxEntries: 20000,
  notificationDays: 180
});

/** What each number is allowed to be. A control outside its range is refused on write. */
export const RANGES = Object.freeze({
  sessionTimeoutMinutes: [5, 7 * 24 * 60],
  maxFailedLogins: [1, 100],
  passingScorePct: [1, 100],
  defaultAssessmentDurationMin: [1, 24 * 60],
  maxAttemptsAllowed: [1, 20],
  codeExecutionTimeoutSec: [1, 60],
  // A month is the floor for the audit trail: shorter than that and an incident noticed at
  // the end of term has nothing behind it. Ten years is the ceiling, which is longer than
  // any retention schedule we have been shown.
  auditLogDays: [30, 3650],
  auditLogMaxEntries: [1000, 500000],
  notificationDays: [7, 1095]
});

const SECTION = Object.freeze({
  sessionTimeoutMinutes: 'security',
  maxFailedLogins: 'security',
  requireComplexPassword: 'security',
  passingScorePct: 'academicDefaults',
  defaultAssessmentDurationMin: 'academicDefaults',
  maxAttemptsAllowed: 'academicDefaults',
  codeExecutionTimeoutSec: 'academicDefaults',
  auditLogDays: 'dataRetention',
  auditLogMaxEntries: 'dataRetention',
  notificationDays: 'dataRetention'
});

function storedValue(store, key) {
  const section = store?.settings?.[SECTION[key]];
  return section && typeof section === 'object' ? section[key] : undefined;
}

/**
 * One setting, as a value the caller can use without checking it.
 *
 * A stored value outside its range is the default, not the nearest bound: a 0 clamped to 1
 * would mean "lock out after one failed login", which nobody asked for.
 */
export function setting(store, key) {
  if (!(key in DEFAULTS)) throw new Error(`Unknown platform setting: ${key}`);
  const raw = storedValue(store, key);

  if (key === 'requireComplexPassword') {
    return typeof raw === 'boolean' ? raw : DEFAULTS[key];
  }

  const n = Number(raw);
  if (!Number.isFinite(n) || !Number.isInteger(n)) return DEFAULTS[key];
  const [min, max] = RANGES[key];
  return n >= min && n <= max ? n : DEFAULTS[key];
}

/** Every setting at once, for the places that want several. */
export function platformSettings(store) {
  return Object.fromEntries(Object.keys(DEFAULTS).map(k => [k, setting(store, k)]));
}

/**
 * Why a settings patch cannot be stored, or null if it can.
 *
 * Only the keys this module knows about are checked; the rest of the settings document
 * (branding, the platform's name, role permissions) is not this module's business.
 */
export function settingsProblem(patch = {}) {
  for (const [section, values] of Object.entries(patch)) {
    if (!values || typeof values !== 'object') continue;
    for (const [key, value] of Object.entries(values)) {
      if (SECTION[key] !== section) continue;

      if (key === 'requireComplexPassword') {
        if (typeof value !== 'boolean') return `${key} must be true or false.`;
        continue;
      }

      const n = Number(value);
      const [min, max] = RANGES[key];
      if (!Number.isFinite(n) || !Number.isInteger(n)) {
        return `${key} must be a whole number.`;
      }
      if (n < min || n > max) {
        return `${key} must be between ${min} and ${max}.`;
      }
    }
  }
  return null;
}

/** Token lifetime in the form jose wants, from the configured session length. */
export function sessionLifetime(store) {
  return `${setting(store, 'sessionTimeoutMinutes')}m`;
}

/** The pass mark in force, for the grading helpers that already take one as an option. */
export function effectivePassMark(store) {
  return setting(store, 'passingScorePct');
}

const COMPLEX_RULES = [
  [/.{8,}/, 'at least 8 characters'],
  [/[a-z]/, 'a lower-case letter'],
  [/[A-Z]/, 'a capital letter'],
  [/[0-9]/, 'a number'],
  [/[^A-Za-z0-9]/, 'a symbol']
];

/**
 * Why a password is not acceptable, or null if it is.
 *
 * Eight characters is the floor whatever the setting says -- that was already the rule in the
 * change-password route and this must not weaken it. The complexity requirement adds to it.
 */
export function passwordProblem(password, store) {
  const pw = String(password ?? '');
  if (pw.length < 8) return 'Password must be at least 8 characters long.';
  if (!setting(store, 'requireComplexPassword')) return null;

  const missing = COMPLEX_RULES.filter(([re]) => !re.test(pw)).map(([, what]) => what);
  if (!missing.length) return null;
  return `Password must contain ${missing.join(', ')}.`;
}
