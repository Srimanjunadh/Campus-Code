// Single sign-on — signing in with the college's own account.
//
// A student or a lecturer presses "Sign in with your college account" and never types a
// SmartCompile password, because there isn't one. The college's identity provider — Google
// Workspace, Microsoft Entra, a campus Keycloak — says who they are, and SmartCompile
// believes it only as far as the rules below allow.
//
// This is OpenID Connect, the same protocol underneath LTI, but the threat is different. An
// LTI launch comes from a platform an administrator registered; an SSO sign-in starts in a
// browser, which means it starts wherever an attacker can put a link. So two things matter
// more here than in LTI: the sign-in has to come back to the browser that started it, and
// the identity it carries has to belong to this university and no other.
//
// Everything here is pure: no network, no storage, no clock it does not take as an argument.
//
//   OpenID Connect Core 1.0 §3.1.3.7   (id_token validation)
//   RFC 7636                           (PKCE)
//   RFC 6749 §10.12                    (state, and why it is not optional)

export const PKCE_METHOD = 'S256';

// How long a sign-in may be in flight. Long enough for a password, a second factor and a
// moment of confusion; short enough that a link left in a chat window goes stale.
export const SIGN_IN_TTL_SECONDS = 900;

// Clock tolerance. Smaller than LTI's: an identity provider is a hosted service with a
// correct clock, not a server in a building somewhere.
export const CLOCK_TOLERANCE_SECONDS = 120;

// ---------------------------------------------------------------------------
// Providers
// ---------------------------------------------------------------------------

/**
 * The shapes of provider a college actually has. These are defaults an administrator fills
 * in, not a hard-coded list: anything OIDC works through the 'custom' shape.
 */
export const PROVIDER_KINDS = {
  google: {
    label: 'Google Workspace',
    discovery: 'https://accounts.google.com/.well-known/openid-configuration',
    scopes: ['openid', 'email', 'profile'],
    // Google's own claim for "this account belongs to this Workspace domain". Checking it
    // is the difference between "anyone with a Google account" and "this college".
    domainClaim: 'hd'
  },
  microsoft: {
    label: 'Microsoft Entra ID',
    discovery: 'https://login.microsoftonline.com/{tenant}/v2.0/.well-known/openid-configuration',
    scopes: ['openid', 'email', 'profile'],
    // Entra puts the directory id in tid; the email domain check does the rest.
    domainClaim: null
  },
  keycloak: {
    label: 'Keycloak',
    discovery: '{baseUrl}/realms/{realm}/.well-known/openid-configuration',
    scopes: ['openid', 'email', 'profile'],
    domainClaim: null
  },
  custom: {
    label: 'Any OpenID Connect provider',
    discovery: null,
    scopes: ['openid', 'email', 'profile'],
    domainClaim: null
  }
};

/**
 * Checks a provider before it is saved. A half-filled one fails later as a sign-in error
 * nobody can diagnose, usually at the worst possible moment.
 */
export function validateProvider(provider) {
  const problems = [];

  if (!provider?.tenantId) problems.push('A provider must belong to one university (tenantId).');
  if (!provider?.kind || !PROVIDER_KINDS[provider.kind]) {
    problems.push(`kind must be one of: ${Object.keys(PROVIDER_KINDS).join(', ')}.`);
  }
  if (!provider?.clientId) problems.push('Missing the client id from the identity provider.');
  if (!provider?.issuer) problems.push('Missing the provider\'s issuer URL.');
  if (!provider?.authorizationEndpoint) problems.push('Missing the provider\'s authorization endpoint.');
  if (!provider?.tokenEndpoint) problems.push('Missing the provider\'s token endpoint.');
  if (!provider?.jwksUri) problems.push('Missing where the provider publishes its keys.');
  if (!provider?.redirectUri) problems.push('Missing the sign-in URL on this SmartCompile.');

  for (const field of ['issuer', 'authorizationEndpoint', 'tokenEndpoint', 'jwksUri', 'redirectUri']) {
    const value = provider?.[field];
    if (!value) continue;
    let url;
    try { url = new URL(value); } catch { problems.push(`${field} is not a URL.`); continue; }
    const local = ['localhost', '127.0.0.1', '::1'].includes(url.hostname);
    if (url.protocol !== 'https:' && !local) problems.push(`${field} must be https.`);
  }

  // The domain list is what keeps one university's sign-in out of another's. Without it,
  // any account at the provider — a personal Gmail, a different college in the same Entra
  // directory — would sign into this university.
  const domains = provider?.allowedDomains;
  if (!Array.isArray(domains) || !domains.length) {
    problems.push('List at least one email domain that may sign in (allowedDomains), ' +
      'otherwise anyone with an account at that provider could sign in to this university.');
  } else {
    for (const d of domains) {
      if (typeof d !== 'string' || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(d.trim())) {
        problems.push(`"${d}" is not an email domain.`);
      }
    }
  }

  return { ok: problems.length === 0, problems };
}

/** The provider for one university, if it is set up and switched on. */
export function findProvider(providers, tenantId) {
  return (providers || []).find(p => p.tenantId === tenantId && p.active !== false) || null;
}

/** The provider a given email address would sign in through, across every university. */
export function providerForEmail(providers, email) {
  const domain = domainOf(email);
  if (!domain) return null;
  const matches = (providers || []).filter(p =>
    p.active !== false && (p.allowedDomains || []).some(d => d.toLowerCase() === domain));
  // Two universities claiming one domain is a setup mistake, and guessing which one a person
  // belongs to would put them in the wrong campus.
  return matches.length === 1 ? matches[0] : null;
}

export function domainOf(email) {
  const at = String(email || '').trim().toLowerCase().lastIndexOf('@');
  return at > 0 ? String(email).trim().toLowerCase().slice(at + 1) : null;
}

// ---------------------------------------------------------------------------
// Starting a sign-in
// ---------------------------------------------------------------------------

/**
 * Builds the URL that sends someone to their college's sign-in page.
 *
 * `returnTo` is where they come back to afterwards. It arrives from the browser, so it is
 * only ever kept when it is a path on this site — an absolute URL here is an open redirect
 * with a freshly signed-in session attached to it.
 */
export function beginSignIn(provider, { returnTo, now = Date.now(), random, challengeFor } = {}) {
  if (!provider) return { error: 'Your university has not set up single sign-on.' };
  if (provider.active === false) return { error: 'Single sign-on is switched off for your university.' };

  const bytes = random || (() => Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2));
  const state = bytes();
  const nonce = bytes();
  const verifier = bytes() + bytes();

  const pending = {
    state,
    nonce,
    verifier,
    tenantId: provider.tenantId,
    providerId: provider.id,
    returnTo: safeReturnTo(returnTo),
    startedAt: new Date(now).toISOString(),
    expiresAt: new Date(now + SIGN_IN_TTL_SECONDS * 1000).toISOString()
  };

  const url = new URL(provider.authorizationEndpoint);
  const params = {
    response_type: 'code',
    client_id: provider.clientId,
    redirect_uri: provider.redirectUri,
    scope: (provider.scopes || PROVIDER_KINDS[provider.kind]?.scopes || ['openid', 'email', 'profile']).join(' '),
    state,
    nonce
  };
  // PKCE. Not strictly required when there is a client secret, but it costs nothing and it
  // closes the case where an authorization code is intercepted before we exchange it.
  if (challengeFor) {
    params.code_challenge = challengeFor(verifier);
    params.code_challenge_method = PKCE_METHOD;
  }
  // Ask the provider to show only accounts from this college, where it can.
  const domains = provider.allowedDomains || [];
  if (provider.kind === 'google' && domains.length === 1) params.hd = domains[0];
  if (domains.length === 1) params.login_hint = params.login_hint || '';

  for (const [key, value] of Object.entries(params)) {
    if (value !== '' && value !== undefined && value !== null) url.searchParams.set(key, value);
  }

  return { redirectTo: url.href, pending };
}

/**
 * Where someone may be sent after signing in.
 *
 * Only a path on this site. Anything else — an absolute URL, a protocol-relative one, a
 * backslash that some browsers normalise into a slash — is dropped for the home page.
 */
export function safeReturnTo(value) {
  if (typeof value !== 'string' || !value) return '/';
  if (!value.startsWith('/')) return '/';
  if (value.startsWith('//') || value.startsWith('/\\')) return '/';   // protocol-relative
  if (/[\x00-\x1f]/.test(value)) return '/';
  return value;
}

// ---------------------------------------------------------------------------
// Finishing a sign-in
// ---------------------------------------------------------------------------

/**
 * Checks the identity that comes back.
 *
 * The signature is checked by the caller against the provider's published keys, because that
 * needs the network. Everything else is here.
 *
 * Returns { ok: true, identity } or { ok: false, error, reason }. `reason` is a short code
 * for the audit log; `error` is what the person is told, which is deliberately vaguer — an
 * exact reason tells whoever is probing what to change next.
 */
export function validateIdentity(claims, { provider, pending, state, now = Date.now() } = {}) {
  const fail = (reason, error) => ({ ok: false, reason, error });
  const seconds = Math.floor(now / 1000);
  const vague = 'SmartCompile could not complete that sign-in. Please try again.';

  if (!claims || typeof claims !== 'object') return fail('no-claims', vague);
  if (!provider) return fail('no-provider', 'Your university has not set up single sign-on.');
  if (!pending) return fail('no-pending', 'That sign-in did not start here, or it has already been used.');
  if (!state || pending.state !== state) return fail('bad-state', 'That sign-in did not start here, or it has already been used.');
  if (Date.parse(pending.expiresAt) <= now) return fail('expired-flow', 'That sign-in took too long. Please try again.');

  if (claims.iss !== provider.issuer) return fail('bad-issuer', vague);

  const audience = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!audience.includes(provider.clientId)) return fail('bad-audience', vague);
  if (audience.length > 1 && claims.azp !== provider.clientId) return fail('bad-azp', vague);

  if (!Number.isFinite(claims.exp)) return fail('no-expiry', vague);
  if (claims.exp + CLOCK_TOLERANCE_SECONDS < seconds) return fail('token-expired', 'That sign-in took too long. Please try again.');
  if (Number.isFinite(claims.iat) && claims.iat - CLOCK_TOLERANCE_SECONDS > seconds) return fail('future-token', vague);

  if (!claims.nonce || claims.nonce !== pending.nonce) return fail('bad-nonce', vague);

  if (typeof claims.sub !== 'string' || !claims.sub) return fail('no-subject', vague);

  // --- is this person at this college? -------------------------------------------------
  const email = typeof claims.email === 'string' ? claims.email.trim().toLowerCase() : null;
  if (!email) {
    return fail('no-email',
      'Your college\'s sign-in did not share an email address with SmartCompile, so it cannot tell which account is yours.');
  }

  // An unverified email at the provider is an email somebody typed, not one they proved.
  // Letting it through means anyone who can claim an address can become that person here.
  if (claims.email_verified === false) {
    return fail('unverified-email',
      'That email address has not been verified with your college\'s sign-in.');
  }

  const domain = domainOf(email);
  const allowed = (provider.allowedDomains || []).map(d => d.toLowerCase());
  if (!allowed.includes(domain)) {
    return fail('wrong-domain',
      `SmartCompile signs people in with a ${allowed.join(' or ')} address. ` +
      `That account is ${domain ? `at ${domain}` : 'at another domain'}.`);
  }

  // Google tells us which Workspace an account is in. When the provider is a Workspace, a
  // matching email domain is not enough on its own: a personal Gmail can have any address
  // the owner has verified.
  const domainClaim = PROVIDER_KINDS[provider.kind]?.domainClaim;
  if (domainClaim) {
    const hosted = claims[domainClaim];
    if (!hosted) return fail('no-hosted-domain', 'That looks like a personal account rather than a college one.');
    if (!allowed.includes(String(hosted).toLowerCase())) {
      return fail('wrong-hosted-domain', 'That account is not in your college\'s directory.');
    }
  }

  return {
    ok: true,
    identity: {
      providerId: provider.id,
      tenantId: provider.tenantId,
      issuer: claims.iss,
      subject: claims.sub,
      email,
      name: claims.name || [claims.given_name, claims.family_name].filter(Boolean).join(' ') || null,
      picture: typeof claims.picture === 'string' ? claims.picture : null,
      domain,
      returnTo: safeReturnTo(pending.returnTo)
    }
  };
}

// ---------------------------------------------------------------------------
// What a new account gets
// ---------------------------------------------------------------------------

/**
 * The role someone signing in for the first time gets.
 *
 * Everyone is a student unless their address is on the university's own staff list. There is
 * no claim an identity provider can send that makes someone faculty here: role is a Campus
 * Code decision, taken from a list a SmartCompile administrator wrote.
 *
 * A super admin is never created this way, by anything, ever.
 */
export function roleForNewUser(email, provider) {
  const address = String(email || '').trim().toLowerCase();
  const staff = (provider?.staffAddresses || []).map(a => String(a).trim().toLowerCase());
  if (staff.includes(address)) return 'FACULTY';

  // Some colleges put staff on a separate subdomain, which is a far better signal than a
  // list somebody has to maintain by hand.
  const staffDomains = (provider?.staffDomains || []).map(d => String(d).trim().toLowerCase());
  if (staffDomains.includes(domainOf(address))) return 'FACULTY';

  return 'STUDENT';
}

/** A short line for the audit log. Never the token, never the code, never the claims. */
export function auditLine(outcome, { email, provider, reason } = {}) {
  const who = email ? email.replace(/^(.{2}).*(@.*)$/, '$1***$2') : 'an unidentified account';
  const where = provider?.issuer || 'an unknown provider';
  return outcome === 'ok'
    ? `${who} signed in through ${where}.`
    : `A sign-in for ${who} through ${where} was refused (${reason}).`;
}
