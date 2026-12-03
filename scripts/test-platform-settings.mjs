// Run: node --test scripts/test-platform-settings.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULTS, RANGES, setting, platformSettings, settingsProblem,
  sessionLifetime, effectivePassMark, passwordProblem
} from '../lib/platform-settings.mjs';

const store = (settings) => ({ settings });

test('a configured value is the one that is used', () => {
  assert.equal(setting(store({ security: { sessionTimeoutMinutes: 45 } }), 'sessionTimeoutMinutes'), 45);
  assert.equal(setting(store({ security: { maxFailedLogins: 3 } }), 'maxFailedLogins'), 3);
  assert.equal(setting(store({ academicDefaults: { passingScorePct: 40 } }), 'passingScorePct'), 40);
  assert.equal(setting(store({ academicDefaults: { codeExecutionTimeoutSec: 20 } }), 'codeExecutionTimeoutSec'), 20);
});

test('a setting nothing has configured is the default', () => {
  for (const [key, value] of Object.entries(DEFAULTS)) {
    assert.equal(setting({}, key), value, `${key} with no store`);
    assert.equal(setting(store({}), key), value, `${key} with an empty settings document`);
    assert.equal(setting(store({ security: {}, academicDefaults: {} }), key), value, `${key} with empty sections`);
  }
});

test('reading a corrupt settings document cannot lock anybody out', () => {
  // The reason reading is forgiving. A settings document that has been hand-edited, half
  // migrated, or restored from an older shape must not make every session expire instantly
  // or every password invalid.
  for (const bad of [0, -5, 'soon', null, NaN, Infinity, 1.5, {}, [], true]) {
    assert.equal(setting(store({ security: { sessionTimeoutMinutes: bad } }), 'sessionTimeoutMinutes'),
      DEFAULTS.sessionTimeoutMinutes, `sessionTimeoutMinutes = ${JSON.stringify(bad)}`);
  }
  assert.equal(setting(store({ security: null }), 'maxFailedLogins'), DEFAULTS.maxFailedLogins);
  assert.equal(setting(store({ security: 'nonsense' }), 'maxFailedLogins'), DEFAULTS.maxFailedLogins);
});

test('an out-of-range value becomes the default, not the nearest bound', () => {
  // A 0 clamped up to 1 would mean "lock the account after one failed sign-in", which is not
  // what a 0 in the document means and not what anybody asked for.
  assert.equal(setting(store({ security: { maxFailedLogins: 0 } }), 'maxFailedLogins'),
    DEFAULTS.maxFailedLogins);
  assert.equal(setting(store({ security: { maxFailedLogins: 1 } }), 'maxFailedLogins'), 1);
  assert.equal(setting(store({ academicDefaults: { passingScorePct: 101 } }), 'passingScorePct'),
    DEFAULTS.passingScorePct);
  assert.equal(setting(store({ academicDefaults: { passingScorePct: 100 } }), 'passingScorePct'), 100);
});

test('the boolean is a boolean', () => {
  assert.equal(setting(store({ security: { requireComplexPassword: true } }), 'requireComplexPassword'), true);
  assert.equal(setting(store({ security: { requireComplexPassword: false } }), 'requireComplexPassword'), false);
  // 'false' and 0 are not answers to a yes-or-no question, and guessing which way they lean
  // is how a security control ends up off when somebody believes it is on.
  for (const bad of ['true', 'false', 1, 0, null, 'yes']) {
    assert.equal(setting(store({ security: { requireComplexPassword: bad } }), 'requireComplexPassword'),
      DEFAULTS.requireComplexPassword, `requireComplexPassword = ${JSON.stringify(bad)}`);
  }
});

test('an unknown setting is a mistake, not a default', () => {
  assert.throws(() => setting({}, 'enforceMfaSuperAdmin'), /Unknown platform setting/);
  assert.throws(() => setting({}, 'sessionTimeout'), /Unknown platform setting/);
});

test('writing is strict where reading is forgiving', () => {
  assert.equal(settingsProblem({ security: { sessionTimeoutMinutes: 45 } }), null);
  assert.equal(settingsProblem({ academicDefaults: { passingScorePct: 40 } }), null);
  assert.equal(settingsProblem({}), null);
  assert.equal(settingsProblem({ branding: { primaryColor: '#000000' } }), null,
    'the rest of the settings document is not this module to judge');

  assert.match(settingsProblem({ security: { sessionTimeoutMinutes: 0 } }), /between 5 and 10080/);
  assert.match(settingsProblem({ security: { sessionTimeoutMinutes: 'soon' } }), /whole number/);
  assert.match(settingsProblem({ security: { maxFailedLogins: -1 } }), /between 1 and 100/);
  assert.match(settingsProblem({ security: { requireComplexPassword: 'yes' } }), /true or false/);
  assert.match(settingsProblem({ academicDefaults: { passingScorePct: 120 } }), /between 1 and 100/);
  assert.match(settingsProblem({ academicDefaults: { maxAttemptsAllowed: 2.5 } }), /whole number/);
  assert.match(settingsProblem({ academicDefaults: { codeExecutionTimeoutSec: 600 } }), /between 1 and 60/);
});

test('a key placed under the wrong heading is not validated as if it were right', () => {
  // The write route applies each section separately, so a security key sent under
  // academicDefaults would not land where it is read from. Checking it here would report a
  // problem with a value that is going to be ignored anyway.
  assert.equal(settingsProblem({ academicDefaults: { maxFailedLogins: 0 } }), null);
});

test('the session lifetime is in the form the token signer wants', () => {
  assert.equal(sessionLifetime(store({ security: { sessionTimeoutMinutes: 60 } })), '60m');
  assert.equal(sessionLifetime({}), `${DEFAULTS.sessionTimeoutMinutes}m`);
});

test('the pass mark in force is the configured one', () => {
  assert.equal(effectivePassMark(store({ academicDefaults: { passingScorePct: 40 } })), 40);
  assert.equal(effectivePassMark({}), 50);
});

test('eight characters is the floor whatever the complexity setting says', () => {
  // The change-password route already refused anything shorter. Turning the complexity
  // requirement off must not turn that into a weaker rule than it was.
  const off = store({ security: { requireComplexPassword: false } });
  assert.match(passwordProblem('short', off), /at least 8 characters/);
  assert.match(passwordProblem('', off), /at least 8 characters/);
  assert.equal(passwordProblem('plainbutlongenough', off), null);
});

test('the complexity requirement says what is missing', () => {
  const on = store({ security: { requireComplexPassword: true } });
  assert.equal(passwordProblem('Str0ng&Password', on), null);

  assert.match(passwordProblem('alllowercase1!', on), /a capital letter/);
  assert.match(passwordProblem('ALLUPPERCASE1!', on), /a lower-case letter/);
  assert.match(passwordProblem('NoDigitsHere!', on), /a number/);
  assert.match(passwordProblem('NoSymbols1234', on), /a symbol/);

  // Everything missing at once reads as one sentence rather than five refusals in a row.
  const problem = passwordProblem('aaaaaaaa', on);
  for (const what of ['a capital letter', 'a number', 'a symbol']) {
    assert.ok(problem.includes(what), `"${problem}" mentions ${what}`);
  }
});

test('every range is sane, so a default can never be refused on write', () => {
  // If a default sat outside its own range, the system would be unable to store the value it
  // is already using.
  for (const [key, value] of Object.entries(DEFAULTS)) {
    if (typeof value === 'boolean') continue;
    const [min, max] = RANGES[key];
    assert.ok(min <= value && value <= max, `${key} default ${value} is outside ${min}..${max}`);
    assert.ok(min >= 1, `${key} allows a meaningless lower bound of ${min}`);
  }
});
