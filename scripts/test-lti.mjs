// Tests for lib/lti.mjs: whether a launch from a college's Moodle or Canvas is genuine.
//
// Nearly every test here is an attack rather than a feature. A launch that is accepted when
// it should not be does not look like a bug — it looks like a student signing in, as someone
// else, with someone else's marks. So each rule in the spec gets a test that breaks it.
//
// Run: node --test scripts/test-lti.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  beginLogin, validateLaunch, roleFromLti, isStaffLaunch, describeLaunch, isOurs,
  validateRegistration, findRegistration, toolConfiguration,
  CLAIMS, MESSAGE_TYPES, LTI_VERSION, CLOCK_TOLERANCE_SECONDS, LOGIN_TTL_SECONDS
} from '../lib/lti.mjs';

const NOW = Date.parse('2026-12-02T09:00:00.000Z');
const SEC = Math.floor(NOW / 1000);

const REG = {
  id: 'reg-1',
  tenantId: 'tenant-vignan',
  issuer: 'https://moodle.vignan.ac.in',
  clientId: 'campus-code-123',
  authorizationEndpoint: 'https://moodle.vignan.ac.in/mod/lti/auth.php',
  jwksUri: 'https://moodle.vignan.ac.in/mod/lti/certs.php',
  tokenEndpoint: 'https://moodle.vignan.ac.in/mod/lti/token.php',
  redirectUri: 'https://code.vignan.ac.in/api/lti/launch',
  toolBaseUrl: 'https://code.vignan.ac.in',
  deploymentIds: ['dep-1', 'dep-2']
};

const pendingFor = (over = {}) => ({
  state: 'state-abc', nonce: 'nonce-xyz',
  issuer: REG.issuer, clientId: REG.clientId, deploymentId: 'dep-1',
  targetLinkUri: 'https://code.vignan.ac.in/api/lti/launch',
  startedAt: new Date(NOW - 1000).toISOString(),
  expiresAt: new Date(NOW + LOGIN_TTL_SECONDS * 1000).toISOString(),
  ...over
});

const tokenFor = (over = {}) => ({
  iss: REG.issuer,
  aud: REG.clientId,
  sub: 'moodle-user-9981',
  exp: SEC + 300,
  iat: SEC - 5,
  nonce: 'nonce-xyz',
  name: 'Priya Patel',
  email: 'priya.patel@vignan.ac.in',
  [CLAIMS.version]: LTI_VERSION,
  [CLAIMS.messageType]: MESSAGE_TYPES.RESOURCE_LINK,
  [CLAIMS.deploymentId]: 'dep-1',
  [CLAIMS.targetLinkUri]: 'https://code.vignan.ac.in/api/lti/launch',
  [CLAIMS.resourceLink]: { id: 'link-55', title: 'Week 3 lab' },
  [CLAIMS.roles]: ['http://purl.imsglobal.org/vocab/lis/v2/membership#Learner'],
  [CLAIMS.context]: { id: 'ctx-cse-2a', label: 'CSE-2A', title: 'Data Structures' },
  ...over
});

const check = (over = {}, opts = {}) =>
  validateLaunch(tokenFor(over), { registration: REG, pending: pendingFor(), state: 'state-abc', now: NOW, ...opts });

// ---------------------------------------------------------------------------
// The happy path, so the attacks below mean something
// ---------------------------------------------------------------------------

test('a genuine launch is accepted, and says who the student is and where they are', () => {
  const out = check();
  assert.equal(out.ok, true, out.error);
  assert.equal(out.launch.platformUserId, 'moodle-user-9981');
  assert.equal(out.launch.email, 'priya.patel@vignan.ac.in');
  assert.equal(out.launch.role, 'STUDENT');
  assert.equal(out.launch.context.label, 'CSE-2A');
  assert.equal(out.launch.resourceLink.id, 'link-55');
});

// ---------------------------------------------------------------------------
// Who signed it
// ---------------------------------------------------------------------------

test('a token from another platform is refused, however well formed', () => {
  const out = check({ iss: 'https://moodle.someone-else.ac.in' });
  assert.equal(out.ok, false);
  assert.match(out.error, /different platform/i);
});

test('a token issued for another tool is refused', () => {
  assert.match(check({ aud: 'some-other-tool' }).error, /not issued for SmartCompile/i);
});

test('a token for several tools must name us, or it is refused', () => {
  // A platform that issues one token to several tools has to say which one is meant. Without
  // azp, a token meant for a different tool would be accepted here.
  assert.match(check({ aud: [REG.clientId, 'other-tool'] }).error, /several tools/i);
  assert.equal(check({ aud: [REG.clientId, 'other-tool'], azp: REG.clientId }).ok, true);
  assert.match(check({ aud: [REG.clientId, 'other'], azp: 'other' }).error, /several tools/i);
});

test('a token with no subject is refused rather than signing in nobody', () => {
  assert.match(check({ sub: undefined }).error, /who the user is/i);
  assert.match(check({ sub: '' }).error, /who the user is/i);
});

// ---------------------------------------------------------------------------
// Replay and interception
// ---------------------------------------------------------------------------

test('a launch nobody started here is refused', () => {
  assert.match(validateLaunch(tokenFor(), { registration: REG, pending: null, state: 'state-abc', now: NOW }).error,
    /did not start here/i);
});

test('a state we did not issue is refused: this is the login-CSRF check', () => {
  assert.match(check({}, { state: 'state-from-somewhere-else' }).error, /state we did not issue/i);
  assert.match(check({}, { state: undefined }).error, /state we did not issue/i);
});

test('a token whose nonce belongs to another launch is refused', () => {
  assert.match(check({ nonce: 'nonce-from-another-launch' }).error, /different launch/i);
  assert.match(check({ nonce: undefined }).error, /no nonce/i);
});

test('the same launch cannot be used twice', () => {
  assert.equal(check().ok, true);
  assert.match(check({}, { seenNonce: true }).error, /already been used/i);
});

test('a launch left sitting too long is refused, with something a student can act on', () => {
  const stale = pendingFor({ expiresAt: new Date(NOW - 1).toISOString() });
  const out = validateLaunch(tokenFor(), { registration: REG, pending: stale, state: 'state-abc', now: NOW });
  assert.equal(out.ok, false);
  assert.match(out.error, /click the activity again/i);
});

// ---------------------------------------------------------------------------
// Time
// ---------------------------------------------------------------------------

test('an expired token is refused, but a campus clock a few minutes out still works', () => {
  assert.equal(check({ exp: SEC - 60 }).ok, true, 'inside the tolerance, because college clocks drift');
  const out = check({ exp: SEC - CLOCK_TOLERANCE_SECONDS - 60 });
  assert.equal(out.ok, false);
  assert.match(out.error, /expired/i);
});

test('a token with no expiry is refused rather than treated as never expiring', () => {
  assert.match(check({ exp: undefined }).error, /when it expires/i);
  assert.match(check({ exp: 'soon' }).error, /when it expires/i);
});

test('a token dated well into the future is refused, and says why in plain words', () => {
  const out = check({ iat: SEC + CLOCK_TOLERANCE_SECONDS + 600 });
  assert.equal(out.ok, false);
  assert.match(out.error, /clock on the college server/i);

  const nbf = check({ nbf: SEC + CLOCK_TOLERANCE_SECONDS + 600 });
  assert.equal(nbf.ok, false);
  assert.match(nbf.error, /clock on the college server/i);
});

// ---------------------------------------------------------------------------
// It is an LTI launch at all
// ---------------------------------------------------------------------------

test('LTI 1.1, which is unsigned and long dead, is refused', () => {
  const out = check({ [CLAIMS.version]: '1.1.0' });
  assert.equal(out.ok, false);
  assert.match(out.error, /1\.3\.0/);
});

test('a message type we cannot handle is named rather than half-processed', () => {
  assert.match(check({ [CLAIMS.messageType]: 'LtiSubmissionReviewRequest' }).error, /cannot handle/i);
  assert.match(check({ [CLAIMS.messageType]: undefined }).error, /cannot handle/i);
  assert.equal(check({ [CLAIMS.messageType]: MESSAGE_TYPES.DEEP_LINKING,
                       [CLAIMS.resourceLink]: undefined }).ok, true,
    'deep linking has no resource link, and that is correct');
});

test('a resource link launch that does not say which activity is refused', () => {
  assert.match(check({ [CLAIMS.resourceLink]: undefined }).error, /which activity/i);
  assert.match(check({ [CLAIMS.resourceLink]: { title: 'no id' } }).error, /which activity/i);
});

test('a deployment this SmartCompile was not set up for is refused', () => {
  // Otherwise a second course on the same Moodle could put students in the wrong department.
  assert.match(check({ [CLAIMS.deploymentId]: 'dep-99' }).error, /has not been set up for/i);
  assert.match(check({ [CLAIMS.deploymentId]: undefined }).error, /which deployment/i);
  assert.equal(check({ [CLAIMS.deploymentId]: 'dep-2' }).ok, true);
});

test('a registration that lists no deployments accepts any, because that is a fresh install', () => {
  const open = { ...REG, deploymentIds: [] };
  const out = validateLaunch(tokenFor({ [CLAIMS.deploymentId]: 'brand-new' }),
    { registration: open, pending: pendingFor(), state: 'state-abc', now: NOW });
  assert.equal(out.ok, true, out.error);
});

// ---------------------------------------------------------------------------
// Where it lands
// ---------------------------------------------------------------------------

test('a launch cannot be used to send a student off this site', () => {
  // target_link_uri comes from the platform, so a tampered one is an open redirect with a
  // signed-in session attached.
  const out = check({ [CLAIMS.targetLinkUri]: 'https://phishing.example.com/collect' });
  assert.equal(out.ok, false);
  assert.match(out.error, /outside SmartCompile/i);
});

test('a lookalike host is not us, however it is spelled', () => {
  assert.equal(isOurs('https://code.vignan.ac.in/anything', REG), true);
  assert.equal(isOurs('https://code.vignan.ac.in.evil.test/x', REG), false);
  assert.equal(isOurs('https://code.vignan.ac.in:8443/x', REG), false, 'a different port is a different origin');
  assert.equal(isOurs('http://code.vignan.ac.in/x', REG), false, 'and so is http');
  assert.equal(isOurs('not a url', REG), false);
  assert.equal(isOurs('https://code.vignan.ac.in/x', { toolBaseUrl: 'nonsense' }), false);
});

// ---------------------------------------------------------------------------
// Roles
// ---------------------------------------------------------------------------

test('roles map to what the person may actually do here', () => {
  const r = name => [`http://purl.imsglobal.org/vocab/lis/v2/${name}`];
  assert.equal(roleFromLti(r('membership#Learner')), 'STUDENT');
  assert.equal(roleFromLti(r('membership#Instructor')), 'FACULTY');
  assert.equal(roleFromLti(r('membership#TeachingAssistant')), 'FACULTY');
  assert.equal(roleFromLti(r('membership#Administrator')), 'HOD');
  assert.equal(roleFromLti(r('institution/person#Faculty')), 'FACULTY');
});

test('when several roles arrive, the most privileged one present wins', () => {
  const roles = [
    'http://purl.imsglobal.org/vocab/lis/v2/membership#Learner',
    'http://purl.imsglobal.org/vocab/lis/v2/membership#Instructor'
  ];
  assert.equal(roleFromLti(roles), 'FACULTY');
  assert.equal(isStaffLaunch(roles), true);
});

test('an unknown or missing role is a student, never more', () => {
  assert.equal(roleFromLti(['http://example.com/vocab/SomeNewRole']), 'STUDENT');
  assert.equal(roleFromLti([]), 'STUDENT');
  assert.equal(roleFromLti(undefined), 'STUDENT');
  assert.equal(roleFromLti('Instructor'), 'STUDENT', 'a string is not a list of role URIs');
  assert.equal(roleFromLti([null, 42, {}]), 'STUDENT');
});

test('no launch can ever make someone a super admin', () => {
  // A super admin can create and delete whole universities. Nothing arriving from someone
  // else's server gets to hand that out, whatever it calls itself.
  const everything = [
    'http://purl.imsglobal.org/vocab/lis/v2/system/person#SysAdmin',
    'http://purl.imsglobal.org/vocab/lis/v2/institution/person#Administrator',
    'SUPER_ADMIN',
    'http://purl.imsglobal.org/vocab/lis/v2/system/person#Administrator'
  ];
  assert.notEqual(roleFromLti(everything), 'SUPER_ADMIN');
  assert.equal(check({ [CLAIMS.roles]: everything }).launch.role, 'HOD', 'the most a launch can be');
});

// ---------------------------------------------------------------------------
// What the launch tells us
// ---------------------------------------------------------------------------

test('a platform that sends no email says so, rather than the app inventing one', () => {
  // Canvas often sends neither. Quietly creating an account from a name would create a second
  // account for a student who already has one.
  const out = check({ email: undefined, name: undefined, given_name: undefined, family_name: undefined });
  assert.equal(out.ok, true);
  assert.equal(out.launch.email, null);
  assert.equal(out.launch.name, null);
  assert.deepEqual(out.launch.missing, ['email', 'name']);
  assert.equal(out.launch.platformUserId, 'moodle-user-9981', 'but it is still identifiable');
});

test('a name is assembled from its parts when the platform sends them separately', () => {
  const out = check({ name: undefined, given_name: 'Priya', family_name: 'Patel' });
  assert.equal(out.launch.name, 'Priya Patel');
  assert.deepEqual(out.launch.missing, []);
});

test('an email is normalised, because platforms are inconsistent about case', () => {
  assert.equal(check({ email: '  Priya.Patel@Vignan.AC.in ' }).launch.email, 'priya.patel@vignan.ac.in');
});

test('grade passback is reported as what it is, including whether it is actually allowed', () => {
  const withAgs = check({
    [CLAIMS.ags]: {
      lineitem: 'https://moodle.vignan.ac.in/mod/lti/services.php/2/lineitems/7/lineitem',
      scope: ['https://purl.imsglobal.org/spec/lti-ags/scope/score']
    }
  });
  assert.equal(withAgs.launch.grades.canSendScores, true);

  // A platform that offers the endpoint but not the scope cannot be sent scores, and saying
  // otherwise would mean marks silently going nowhere.
  const readOnly = check({
    [CLAIMS.ags]: { lineitem: 'https://x/lineitem', scope: ['https://purl.imsglobal.org/spec/lti-ags/scope/result.readonly'] }
  });
  assert.equal(readOnly.launch.grades.canSendScores, false);
  assert.equal(check().launch.grades, null, 'and a platform that offers nothing is null, not a half-filled object');
});

test('custom parameters are passed through, but only as an object', () => {
  assert.deepEqual(check({ [CLAIMS.custom]: { section: '2A' } }).launch.custom, { section: '2A' });
  assert.deepEqual(check({ [CLAIMS.custom]: 'section=2A' }).launch.custom, {}, 'a string is not parameters');
});

// ---------------------------------------------------------------------------
// Starting the login
// ---------------------------------------------------------------------------

test('a login redirects to the platform with a state and a nonce we will recognise', () => {
  let n = 0;
  const out = beginLogin(
    { iss: REG.issuer, login_hint: 'user-9981', lti_message_hint: 'hint', target_link_uri: REG.redirectUri },
    REG, { now: NOW, random: () => `r${++n}` });

  const url = new URL(out.redirectTo);
  assert.equal(url.origin + url.pathname, REG.authorizationEndpoint);
  assert.equal(url.searchParams.get('response_type'), 'id_token');
  assert.equal(url.searchParams.get('response_mode'), 'form_post');
  assert.equal(url.searchParams.get('scope'), 'openid');
  assert.equal(url.searchParams.get('prompt'), 'none');
  assert.equal(url.searchParams.get('client_id'), REG.clientId);
  assert.equal(url.searchParams.get('redirect_uri'), REG.redirectUri);
  assert.equal(url.searchParams.get('login_hint'), 'user-9981');
  assert.equal(url.searchParams.get('state'), 'r1');
  assert.equal(url.searchParams.get('nonce'), 'r2');
  assert.notEqual(out.pending.state, out.pending.nonce, 'two different values, doing two different jobs');
});

test('every login gets its own state and nonce', () => {
  const a = beginLogin({ iss: REG.issuer }, REG, { now: NOW });
  const b = beginLogin({ iss: REG.issuer }, REG, { now: NOW });
  assert.notEqual(a.pending.state, b.pending.state);
  assert.notEqual(a.pending.nonce, b.pending.nonce);
});

test('a login from an unregistered or mismatched platform never starts', () => {
  assert.match(beginLogin({}, REG, { now: NOW }).error, /which platform/i);
  assert.match(beginLogin({ iss: REG.issuer }, null, { now: NOW }).error, /not registered/i);
  assert.match(beginLogin({ iss: 'https://elsewhere.test' }, REG, { now: NOW }).error, /different platform/i);
  assert.match(beginLogin({ iss: REG.issuer, client_id: 'wrong' }, REG, { now: NOW }).error, /client id/i);
});

// ---------------------------------------------------------------------------
// Setting it up
// ---------------------------------------------------------------------------

test('a half-filled registration is refused, with every missing piece named at once', () => {
  const out = validateRegistration({ issuer: REG.issuer });
  assert.equal(out.ok, false);
  assert.ok(out.problems.length >= 4, 'all of them, so an admin fixes it in one go');
  assert.ok(out.problems.some(p => /client id/i.test(p)));
  assert.ok(out.problems.some(p => /tenantId/i.test(p)));
});

test('identity tokens are not carried over http, except on a laptop', () => {
  const insecure = validateRegistration({ ...REG, jwksUri: 'http://moodle.vignan.ac.in/certs.php' });
  assert.equal(insecure.ok, false);
  assert.ok(insecure.problems.some(p => /must be https/i.test(p)));

  const local = validateRegistration({ ...REG, redirectUri: 'http://localhost:3101/api/lti/launch' });
  assert.equal(local.ok, true, 'because that is how anyone develops against it');
});

test('a complete registration passes', () => {
  assert.deepEqual(validateRegistration(REG), { ok: true, problems: [] });
});

test('two installs on one platform are told apart by client id, never guessed between', () => {
  const second = { ...REG, id: 'reg-2', clientId: 'campus-code-456' };
  const both = [REG, second];
  assert.equal(findRegistration(both, REG.issuer, 'campus-code-456').id, 'reg-2');
  assert.equal(findRegistration(both, REG.issuer), null, 'ambiguous is nothing, not a coin toss');
  assert.equal(findRegistration([REG], REG.issuer).id, 'reg-1');
  assert.equal(findRegistration(both, 'https://elsewhere.test', 'x'), null);
});

test('a registration that has been turned off stops working', () => {
  assert.equal(findRegistration([{ ...REG, active: false }], REG.issuer), null);
});

test('what an admin has to paste into their VLE is published in one piece', () => {
  const config = toolConfiguration('https://code.vignan.ac.in/');
  assert.equal(config.oidc_initiation_url, 'https://code.vignan.ac.in/api/lti/login');
  assert.equal(config.target_link_uri, 'https://code.vignan.ac.in/api/lti/launch');
  assert.equal(config.public_jwk_url, 'https://code.vignan.ac.in/api/lti/jwks');
  assert.ok(config.scopes.includes('https://purl.imsglobal.org/spec/lti-ags/scope/score'),
    'so marks can go back to the gradebook');
});

// ---------------------------------------------------------------------------
// Rubbish in
// ---------------------------------------------------------------------------

test('nothing at all is refused rather than throwing', () => {
  assert.match(validateLaunch(null, { registration: REG, pending: pendingFor(), state: 'state-abc' }).error, /no token/i);
  assert.match(validateLaunch('a string', { registration: REG, pending: pendingFor(), state: 'state-abc' }).error, /no token/i);
  assert.match(validateLaunch(tokenFor(), { registration: null }).error, /not registered/i);
});
