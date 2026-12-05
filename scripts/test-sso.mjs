// Tests for lib/sso.mjs: signing in with the college's own account.
//
// As with LTI, most of these are attacks. An SSO sign-in starts in a browser, so it starts
// wherever someone can put a link, and the two things that go wrong are a sign-in that comes
// back to a different browser than started it, and an identity from one college being
// accepted at another.
//
// Run: node --test scripts/test-sso.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateProvider, findProvider, providerForEmail, domainOf,
  beginSignIn, safeReturnTo, validateIdentity, roleForNewUser, auditLine,
  PROVIDER_KINDS, SIGN_IN_TTL_SECONDS, CLOCK_TOLERANCE_SECONDS
} from '../lib/sso.mjs';

const NOW = Date.parse('2026-12-02T09:00:00.000Z');
const SEC = Math.floor(NOW / 1000);

const GOOGLE = {
  id: 'sso-1',
  tenantId: 'ten-1',
  kind: 'google',
  clientId: 'campus-code.apps.googleusercontent.com',
  issuer: 'https://accounts.google.com',
  authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenEndpoint: 'https://oauth2.googleapis.com/token',
  jwksUri: 'https://www.googleapis.com/oauth2/v3/certs',
  redirectUri: 'https://code.vignan.ac.in/api/sso/callback',
  allowedDomains: ['vignan.ac.in'],
  staffAddresses: ['ravi.kumar@vignan.ac.in'],
  active: true
};

const KEYCLOAK = { ...GOOGLE, id: 'sso-2', tenantId: 'ten-2', kind: 'keycloak',
  issuer: 'https://id.apex.edu/realms/campus', allowedDomains: ['apex.edu'] };

const pendingFor = (over = {}) => ({
  state: 'state-1', nonce: 'nonce-1', verifier: 'v-1',
  tenantId: GOOGLE.tenantId, providerId: GOOGLE.id, returnTo: '/student/labs',
  startedAt: new Date(NOW - 1000).toISOString(),
  expiresAt: new Date(NOW + SIGN_IN_TTL_SECONDS * 1000).toISOString(),
  ...over
});

const claimsFor = (over = {}) => ({
  iss: GOOGLE.issuer,
  aud: GOOGLE.clientId,
  sub: 'google-114477',
  exp: SEC + 300,
  iat: SEC - 5,
  nonce: 'nonce-1',
  email: 'priya.patel@vignan.ac.in',
  email_verified: true,
  name: 'Priya Patel',
  hd: 'vignan.ac.in',
  ...over
});

const check = (over = {}, opts = {}) =>
  validateIdentity(claimsFor(over), { provider: GOOGLE, pending: pendingFor(), state: 'state-1', now: NOW, ...opts });

// ---------------------------------------------------------------------------

test('a genuine sign-in is accepted and says who it is', () => {
  const out = check();
  assert.equal(out.ok, true, out.error);
  assert.equal(out.identity.email, 'priya.patel@vignan.ac.in');
  assert.equal(out.identity.subject, 'google-114477');
  assert.equal(out.identity.tenantId, 'ten-1');
  assert.equal(out.identity.returnTo, '/student/labs');
});

// ---------------------------------------------------------------------------
// Which college this person belongs to
// ---------------------------------------------------------------------------

test('an account at another domain is refused, and told which one is expected', () => {
  // This is the whole multi-tenancy boundary. Without it, anyone with a Google account signs
  // into this university.
  const out = check({ email: 'someone@gmail.com', hd: undefined });
  assert.equal(out.ok, false);
  assert.equal(out.reason, 'wrong-domain');
  assert.match(out.error, /vignan\.ac\.in/);
});

test('a personal Google account with a college-looking address is refused', () => {
  // Anyone can verify any address they control with a personal Google account. hd is what
  // says the account is actually in the Workspace.
  assert.equal(check({ hd: undefined }).reason, 'no-hosted-domain');
  assert.equal(check({ hd: 'someone-elses-college.edu' }).reason, 'wrong-hosted-domain');
});

test('a provider with no hosted-domain claim relies on the email domain alone', () => {
  const out = validateIdentity(
    { ...claimsFor({ email: 'meera@apex.edu', hd: undefined }), iss: KEYCLOAK.issuer },
    { provider: KEYCLOAK, pending: pendingFor({ providerId: KEYCLOAK.id }), state: 'state-1', now: NOW });
  assert.equal(out.ok, true, out.error);
  assert.equal(out.identity.tenantId, 'ten-2');
});

test('an email the provider has not verified is refused', () => {
  const out = check({ email_verified: false });
  assert.equal(out.ok, false);
  assert.equal(out.reason, 'unverified-email');
  assert.match(out.error, /has not been verified/i);
});

test('a provider that shares no email at all is refused, and says what to do', () => {
  const out = check({ email: undefined });
  assert.equal(out.ok, false);
  assert.match(out.error, /did not share an email address/i);
});

// ---------------------------------------------------------------------------
// The sign-in came back to the browser that started it
// ---------------------------------------------------------------------------

test('a sign-in nobody started here is refused', () => {
  assert.equal(validateIdentity(claimsFor(), { provider: GOOGLE, pending: null, state: 'state-1', now: NOW }).reason, 'no-pending');
  assert.equal(check({}, { state: 'someone-elses-state' }).reason, 'bad-state');
  assert.equal(check({}, { state: undefined }).reason, 'bad-state');
});

test('a token whose nonce belongs to another sign-in is refused', () => {
  assert.equal(check({ nonce: 'nonce-from-elsewhere' }).reason, 'bad-nonce');
  assert.equal(check({ nonce: undefined }).reason, 'bad-nonce');
});

test('a sign-in left sitting too long is refused, with something to act on', () => {
  const stale = pendingFor({ expiresAt: new Date(NOW - 1).toISOString() });
  const out = validateIdentity(claimsFor(), { provider: GOOGLE, pending: stale, state: 'state-1', now: NOW });
  assert.equal(out.reason, 'expired-flow');
  assert.match(out.error, /please try again/i);
});

test('what the person is told is vaguer than what is logged', () => {
  // An exact reason tells whoever is probing which part to change next. The audit log gets
  // the detail; the screen gets "try again".
  for (const broken of [{ iss: 'https://evil.test' }, { aud: 'another-app' }, { sub: '' }]) {
    const out = check(broken);
    assert.equal(out.ok, false);
    assert.match(out.error, /could not complete that sign-in/i);
    assert.ok(out.reason && out.reason !== out.error, 'but the reason is precise, for the log');
  }
});

// ---------------------------------------------------------------------------
// Who signed it
// ---------------------------------------------------------------------------

test('a token from another provider, or for another app, is refused', () => {
  assert.equal(check({ iss: 'https://login.microsoftonline.com/x/v2.0' }).reason, 'bad-issuer');
  assert.equal(check({ aud: 'another-app' }).reason, 'bad-audience');
  assert.equal(check({ aud: [GOOGLE.clientId, 'another-app'] }).reason, 'bad-azp');
  assert.equal(check({ aud: [GOOGLE.clientId, 'another-app'], azp: GOOGLE.clientId }).ok, true);
});

test('expiry is enforced, with a small tolerance for clock drift', () => {
  assert.equal(check({ exp: SEC - 30 }).ok, true, 'just inside');
  assert.equal(check({ exp: SEC - CLOCK_TOLERANCE_SECONDS - 60 }).reason, 'token-expired');
  assert.equal(check({ exp: undefined }).reason, 'no-expiry');
  assert.equal(check({ iat: SEC + CLOCK_TOLERANCE_SECONDS + 600 }).reason, 'future-token');
});

// ---------------------------------------------------------------------------
// Where someone lands afterwards
// ---------------------------------------------------------------------------

test('a sign-in cannot be used to send someone off this site', () => {
  // A link an attacker controls starts the sign-in; without this, the person arrives at the
  // attacker's page with a fresh session.
  assert.equal(safeReturnTo('https://phishing.example.com'), '/');
  assert.equal(safeReturnTo('//phishing.example.com'), '/', 'protocol-relative is still absolute');
  assert.equal(safeReturnTo('/\\phishing.example.com'), '/', 'and some browsers read this as //');
  assert.equal(safeReturnTo('javascript:alert(1)'), '/');
  assert.equal(safeReturnTo('/student/labs?id=3'), '/student/labs?id=3', 'a real path survives');
  assert.equal(safeReturnTo(''), '/');
  assert.equal(safeReturnTo(undefined), '/');
  assert.equal(safeReturnTo('/ok\u0000/evil'), '/', 'a control character is not a path');
});

test('the return path is sanitised on the way in and again on the way out', () => {
  const started = beginSignIn(GOOGLE, { returnTo: 'https://evil.test/x', now: NOW });
  assert.equal(started.pending.returnTo, '/');

  const out = validateIdentity(claimsFor(),
    { provider: GOOGLE, pending: pendingFor({ returnTo: 'https://evil.test/x' }), state: 'state-1', now: NOW });
  assert.equal(out.identity.returnTo, '/', 'even if something wrote it straight into the store');
});

// ---------------------------------------------------------------------------
// Starting the sign-in
// ---------------------------------------------------------------------------

test('the sign-in URL asks for a code, with state, nonce and PKCE', () => {
  let n = 0;
  const out = beginSignIn(GOOGLE, {
    returnTo: '/student/labs', now: NOW,
    random: () => `r${++n}`,
    challengeFor: v => `challenge-of-${v}`
  });

  const url = new URL(out.redirectTo);
  assert.equal(url.searchParams.get('response_type'), 'code');
  assert.equal(url.searchParams.get('client_id'), GOOGLE.clientId);
  assert.equal(url.searchParams.get('redirect_uri'), GOOGLE.redirectUri);
  assert.match(url.searchParams.get('scope'), /openid/);
  assert.equal(url.searchParams.get('state'), 'r1');
  assert.equal(url.searchParams.get('nonce'), 'r2');
  assert.equal(url.searchParams.get('code_challenge_method'), 'S256');
  assert.ok(url.searchParams.get('code_challenge'));
  assert.equal(url.searchParams.get('hd'), 'vignan.ac.in', 'so Google shows only college accounts');
});

test('every sign-in gets its own state, nonce and verifier', () => {
  const a = beginSignIn(GOOGLE, { now: NOW });
  const b = beginSignIn(GOOGLE, { now: NOW });
  assert.notEqual(a.pending.state, b.pending.state);
  assert.notEqual(a.pending.nonce, b.pending.nonce);
  assert.notEqual(a.pending.verifier, b.pending.verifier);
  assert.notEqual(a.pending.state, a.pending.nonce);
  assert.notEqual(a.pending.state, a.pending.verifier);
});

test('a university with no provider, or one switched off, cannot start a sign-in', () => {
  assert.match(beginSignIn(null, { now: NOW }).error, /has not set up single sign-on/i);
  assert.match(beginSignIn({ ...GOOGLE, active: false }, { now: NOW }).error, /switched off/i);
});

// ---------------------------------------------------------------------------
// Setting it up
// ---------------------------------------------------------------------------

test('a provider with no domain list is refused, because that is the whole boundary', () => {
  const out = validateProvider({ ...GOOGLE, allowedDomains: [] });
  assert.equal(out.ok, false);
  assert.ok(out.problems.some(p => /anyone with an account at that provider/i.test(p)),
    'and the reason says what would actually happen');

  assert.equal(validateProvider({ ...GOOGLE, allowedDomains: ['not a domain'] }).ok, false);
  assert.equal(validateProvider({ ...GOOGLE, allowedDomains: undefined }).ok, false);
});

test('a half-filled provider names everything missing at once', () => {
  const out = validateProvider({ kind: 'google' });
  assert.equal(out.ok, false);
  assert.ok(out.problems.length >= 5);
  assert.ok(out.problems.some(p => /tenantId/.test(p)));
});

test('identity is not carried over http, except on a laptop', () => {
  assert.equal(validateProvider({ ...GOOGLE, jwksUri: 'http://accounts.google.com/certs' }).ok, false);
  assert.equal(validateProvider({ ...GOOGLE, redirectUri: 'http://localhost:3101/api/sso/callback' }).ok, true);
});

test('a complete provider passes, and every shipped kind is usable', () => {
  assert.deepEqual(validateProvider(GOOGLE), { ok: true, problems: [] });
  for (const [kind, shape] of Object.entries(PROVIDER_KINDS)) {
    assert.ok(shape.label, `${kind} has no label`);
    assert.ok(shape.scopes.includes('openid'), `${kind} does not ask for openid`);
    assert.equal(validateProvider({ ...GOOGLE, kind }).ok, true, `${kind} is not accepted`);
  }
  assert.equal(validateProvider({ ...GOOGLE, kind: 'facebook' }).ok, false);
});

// ---------------------------------------------------------------------------
// Finding the right provider
// ---------------------------------------------------------------------------

test('each university gets its own provider, and a switched-off one is none', () => {
  const all = [GOOGLE, KEYCLOAK];
  assert.equal(findProvider(all, 'ten-1').id, 'sso-1');
  assert.equal(findProvider(all, 'ten-2').id, 'sso-2');
  assert.equal(findProvider(all, 'ten-nope'), null);
  assert.equal(findProvider([{ ...GOOGLE, active: false }], 'ten-1'), null);
});

test('an address finds its own college, and an ambiguous one finds none', () => {
  const all = [GOOGLE, KEYCLOAK];
  assert.equal(providerForEmail(all, 'priya@vignan.ac.in').id, 'sso-1');
  assert.equal(providerForEmail(all, 'MEERA@APEX.EDU').id, 'sso-2');
  assert.equal(providerForEmail(all, 'someone@gmail.com'), null);
  assert.equal(providerForEmail(all, 'not an email'), null);

  // Two universities claiming one domain is a setup mistake. Guessing would put someone on
  // the wrong campus, so it resolves to nothing and a person has to fix the setup.
  const clash = [GOOGLE, { ...KEYCLOAK, allowedDomains: ['vignan.ac.in'] }];
  assert.equal(providerForEmail(clash, 'priya@vignan.ac.in'), null);
});

test('a domain is read from the last @, so a quoted local part cannot fake one', () => {
  assert.equal(domainOf('a@b@vignan.ac.in'), 'vignan.ac.in');
  assert.equal(domainOf('  Priya@Vignan.AC.in '), 'vignan.ac.in');
  assert.equal(domainOf('@vignan.ac.in'), null, 'an address with no local part is not an address');
  assert.equal(domainOf('no-at-sign'), null);
  assert.equal(domainOf(null), null);
});

// ---------------------------------------------------------------------------
// What a new account gets
// ---------------------------------------------------------------------------

test('everyone signing in for the first time is a student unless the college said otherwise', () => {
  assert.equal(roleForNewUser('new.student@vignan.ac.in', GOOGLE), 'STUDENT');
  assert.equal(roleForNewUser('ravi.kumar@vignan.ac.in', GOOGLE), 'FACULTY');
  assert.equal(roleForNewUser('RAVI.KUMAR@VIGNAN.AC.IN', GOOGLE), 'FACULTY', 'case is not a security boundary');
  assert.equal(roleForNewUser('x@staff.vignan.ac.in', { ...GOOGLE, staffDomains: ['staff.vignan.ac.in'] }), 'FACULTY');
});

test('no identity provider can make anyone a super admin', () => {
  // Role is a SmartCompile decision taken from a list a SmartCompile administrator wrote.
  // There is no claim that changes it.
  const provider = { ...GOOGLE, staffAddresses: ['boss@vignan.ac.in'] };
  assert.equal(roleForNewUser('boss@vignan.ac.in', provider), 'FACULTY');
  assert.notEqual(roleForNewUser('anyone@vignan.ac.in', provider), 'SUPER_ADMIN');
  assert.notEqual(roleForNewUser('boss@vignan.ac.in', provider), 'SUPER_ADMIN');
  assert.equal(roleForNewUser('', GOOGLE), 'STUDENT');
});

// ---------------------------------------------------------------------------
// What gets written down
// ---------------------------------------------------------------------------

test('the audit line identifies the account without printing the whole address', () => {
  const line = auditLine('ok', { email: 'priya.patel@vignan.ac.in', provider: GOOGLE });
  assert.match(line, /pr\*\*\*@vignan\.ac\.in/);
  assert.ok(!line.includes('priya.patel'), 'the local part is not written out in full');

  const refused = auditLine('refused', { email: 'x@gmail.com', provider: GOOGLE, reason: 'wrong-domain' });
  assert.match(refused, /refused \(wrong-domain\)/);
  assert.match(auditLine('refused', { provider: GOOGLE, reason: 'no-email' }), /unidentified account/);
});
