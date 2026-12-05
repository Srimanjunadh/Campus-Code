// LTI 1.3 — letting a college's own Moodle or Canvas launch SmartCompile.
//
// A student clicks an activity in the college VLE and lands in SmartCompile already signed
// in, as themselves, in the right course. The VLE is the "platform"; SmartCompile is the
// "tool". The whole handshake is OpenID Connect with a pile of extra claims, and almost
// everything that can go wrong with it is a security problem rather than a bug, so the rules
// live here, on their own, where they can be tested without a server.
//
// What this file is responsible for:
//   * deciding whether a launch is genuine, and saying precisely why not when it is not
//   * working out who the person is and what they may do here
//   * never inventing a permission the platform did not grant
//
// What it is deliberately NOT responsible for: fetching keys, signing, storing anything, or
// deciding what a role means in the rest of the app. Those belong to the caller, because a
// pure file can be trusted by reading it.
//
// The parts of the spec that matter here:
//   IMS Security Framework 1.0 §5.1.3  (id_token validation)
//   LTI 1.3 Core §4                    (required claims)
//   LTI 1.3 Core §5.3                  (roles)

export const LTI_VERSION = '1.3.0';
export const MESSAGE_TYPES = {
  RESOURCE_LINK: 'LtiResourceLinkRequest',
  DEEP_LINKING: 'LtiDeepLinkingRequest'
};

const CLAIM = 'https://purl.imsglobal.org/spec/lti/claim/';
export const CLAIMS = {
  messageType: CLAIM + 'message_type',
  version: CLAIM + 'version',
  deploymentId: CLAIM + 'deployment_id',
  targetLinkUri: CLAIM + 'target_link_uri',
  resourceLink: CLAIM + 'resource_link',
  roles: CLAIM + 'roles',
  context: CLAIM + 'context',
  custom: CLAIM + 'custom',
  lis: CLAIM + 'lis',
  ags: 'https://purl.imsglobal.org/spec/lti-ags/claim/endpoint',
  nrps: 'https://purl.imsglobal.org/spec/lti-nrps/claim/namesroleservice'
};

// How long a launch may be in flight. The spec suggests the id_token is short-lived; this is
// the window for clock skew between the college's server and ours, which in practice is the
// thing that breaks launches on a campus where nobody runs NTP.
export const CLOCK_TOLERANCE_SECONDS = 300;

// How long a login we started stays valid. A student who clicks the activity and then goes
// to lunch should get a fresh launch rather than a confusing error.
export const LOGIN_TTL_SECONDS = 600;

// ---------------------------------------------------------------------------
// Roles
// ---------------------------------------------------------------------------

// LTI roles are URIs, and a platform may send several. We take the most privileged one that
// is actually present, and anything unrecognised is a student: a launch must never be able
// to talk its way into more than the platform granted.
const ROLE_RANK = [
  // [the part of the role URI we match, what it means here]
  ['membership#Administrator', 'HOD'],
  ['institution/person#Administrator', 'HOD'],
  ['membership#Instructor', 'FACULTY'],
  ['institution/person#Instructor', 'FACULTY'],
  ['institution/person#Faculty', 'FACULTY'],
  ['institution/person#Staff', 'FACULTY'],
  ['membership#ContentDeveloper', 'FACULTY'],
  ['membership#TeachingAssistant', 'FACULTY'],
  ['membership#Mentor', 'FACULTY'],
  ['membership#Learner', 'STUDENT'],
  ['institution/person#Student', 'STUDENT'],
  ['institution/person#Learner', 'STUDENT']
];

/**
 * The app role a launch grants.
 *
 * SUPER_ADMIN is not reachable this way, and never will be: it can create and delete whole
 * universities, and no claim arriving from someone else's server should be able to hand that
 * out. A launch is at most an HOD.
 */
export function roleFromLti(roles) {
  const list = Array.isArray(roles) ? roles.filter(r => typeof r === 'string') : [];
  for (const [needle, mapped] of ROLE_RANK) {
    if (list.some(role => role.includes(needle))) return mapped;
  }
  return 'STUDENT';
}

/** True when the launch is from someone who may see other people's work in this context. */
export function isStaffLaunch(roles) {
  return ['FACULTY', 'HOD'].includes(roleFromLti(roles));
}

// ---------------------------------------------------------------------------
// Starting a login
// ---------------------------------------------------------------------------

/**
 * The platform's first request: "a user wants to launch you". We answer by sending them back
 * to their own authorization endpoint with a state and a nonce we will recognise later.
 *
 * `state` ties the browser that started this to the browser that finishes it; `nonce` ties
 * the id_token to this one launch so a captured token cannot be replayed.
 */
export function beginLogin(params, registration, { now = Date.now(), random } = {}) {
  const issuer = params?.iss;
  if (!issuer) return { error: 'The launch did not say which platform it came from.' };
  if (!registration) return { error: 'This platform is not registered with SmartCompile.' };
  if (registration.issuer !== issuer) {
    return { error: 'The launch came from a different platform than the one registered.' };
  }
  if (params.client_id && params.client_id !== registration.clientId) {
    return { error: 'The launch used a client id SmartCompile does not recognise.' };
  }

  const bytes = random || (() => Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2));
  const state = bytes();
  const nonce = bytes();

  // target_link_uri is where the platform wants the user to end up. It is attacker-influenced,
  // so it is kept and compared later rather than trusted now.
  const pending = {
    state,
    nonce,
    issuer,
    clientId: registration.clientId,
    deploymentId: params.lti_deployment_id || null,
    targetLinkUri: params.target_link_uri || registration.defaultTargetLinkUri || null,
    startedAt: new Date(now).toISOString(),
    expiresAt: new Date(now + LOGIN_TTL_SECONDS * 1000).toISOString()
  };

  const url = new URL(registration.authorizationEndpoint);
  for (const [key, value] of Object.entries({
    scope: 'openid',
    response_type: 'id_token',
    response_mode: 'form_post',
    prompt: 'none',
    client_id: registration.clientId,
    redirect_uri: registration.redirectUri,
    login_hint: params.login_hint || '',
    lti_message_hint: params.lti_message_hint || '',
    state,
    nonce
  })) {
    if (value) url.searchParams.set(key, value);
  }

  return { redirectTo: url.href, pending };
}

// ---------------------------------------------------------------------------
// Finishing a login
// ---------------------------------------------------------------------------

/**
 * Checks everything about a launch that is not the signature.
 *
 * The signature is checked by the caller, against the platform's published keys, because
 * that needs the network. Everything else is here, and the order matters: the cheap structural
 * checks first, so a malformed token never reaches the parts that do work.
 *
 * `payload` is the already-verified-for-signature id_token body.
 *
 * Returns { ok: true, launch } or { ok: false, error } — never a half-valid launch.
 */
export function validateLaunch(payload, { registration, pending, state, now = Date.now(), seenNonce } = {}) {
  const fail = error => ({ ok: false, error });
  const seconds = Math.floor(now / 1000);

  if (!payload || typeof payload !== 'object') return fail('The launch carried no token.');
  if (!registration) return fail('This platform is not registered with SmartCompile.');

  // --- the launch is the one we started -------------------------------------------------
  if (!pending) return fail('This launch did not start here, or it has already been used.');
  if (!state || pending.state !== state) return fail('The launch came back with a state we did not issue.');
  if (Date.parse(pending.expiresAt) <= now) return fail('The launch took too long. Please click the activity again.');

  // --- who signed it, and for whom ------------------------------------------------------
  if (payload.iss !== registration.issuer) return fail('The token was issued by a different platform.');

  const audience = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!audience.includes(registration.clientId)) return fail('The token was not issued for SmartCompile.');
  // When a token is for several audiences the spec requires azp to name the one in use.
  if (audience.length > 1 && payload.azp !== registration.clientId) {
    return fail('The token is for several tools and does not name SmartCompile as the one in use.');
  }

  if (typeof payload.sub !== 'string' || !payload.sub) return fail('The token does not say who the user is.');

  // --- when ----------------------------------------------------------------------------
  if (!Number.isFinite(payload.exp)) return fail('The token does not say when it expires.');
  if (payload.exp + CLOCK_TOLERANCE_SECONDS < seconds) return fail('The launch has expired. Please click the activity again.');
  if (Number.isFinite(payload.iat) && payload.iat - CLOCK_TOLERANCE_SECONDS > seconds) {
    return fail('The token is dated in the future. The clock on the college server may be wrong.');
  }
  if (Number.isFinite(payload.nbf) && payload.nbf - CLOCK_TOLERANCE_SECONDS > seconds) {
    return fail('The token is not valid yet. The clock on the college server may be wrong.');
  }

  // --- replay ---------------------------------------------------------------------------
  if (!payload.nonce) return fail('The token carries no nonce.');
  if (payload.nonce !== pending.nonce) return fail('The token belongs to a different launch.');
  if (seenNonce) return fail('This launch has already been used.');

  // --- it is actually an LTI launch ------------------------------------------------------
  if (payload[CLAIMS.version] !== LTI_VERSION) {
    return fail(`SmartCompile supports LTI ${LTI_VERSION}. The platform sent ${payload[CLAIMS.version] || 'nothing'}.`);
  }
  const messageType = payload[CLAIMS.messageType];
  if (!Object.values(MESSAGE_TYPES).includes(messageType)) {
    return fail(`SmartCompile cannot handle a ${messageType || 'missing'} message.`);
  }

  // --- this particular install ------------------------------------------------------------
  // One registration can cover several deployments (a Moodle with several courses). An
  // unknown deployment is not a launch we can place, and guessing would put a student in
  // someone else's department.
  const deploymentId = payload[CLAIMS.deploymentId];
  if (!deploymentId) return fail('The token does not say which deployment it is from.');
  const deployments = registration.deploymentIds || [];
  if (deployments.length && !deployments.includes(deploymentId)) {
    return fail('This launch is from a deployment SmartCompile has not been set up for.');
  }

  if (messageType === MESSAGE_TYPES.RESOURCE_LINK) {
    const link = payload[CLAIMS.resourceLink];
    if (!link || !link.id) return fail('The launch does not say which activity it is for.');
  }

  // --- where it wants to land --------------------------------------------------------------
  // target_link_uri decides which screen opens. It arrives from the platform, so it is only
  // ever accepted when it is one of ours.
  const target = payload[CLAIMS.targetLinkUri] || pending.targetLinkUri;
  if (target && !isOurs(target, registration)) {
    return fail('The launch asked to open somewhere outside SmartCompile.');
  }

  return { ok: true, launch: describeLaunch(payload, { registration, target }) };
}

/** Is this URL one of ours? Compared by origin, never by prefix, so a lookalike host fails. */
export function isOurs(url, registration) {
  let candidate, base;
  try { candidate = new URL(url); } catch { return false; }
  try { base = new URL(registration.toolBaseUrl); } catch { return false; }
  return candidate.origin === base.origin;
}

// ---------------------------------------------------------------------------
// What the launch says
// ---------------------------------------------------------------------------

/**
 * Pulls out the parts the app cares about, with everything optional treated as optional.
 *
 * Platforms differ wildly in what they send. Moodle sends an email unless the admin turned it
 * off; Canvas often sends none. So this never fails for a missing name or email — it reports
 * what is missing and lets the caller decide, which for SmartCompile means matching on the
 * platform's own user id rather than guessing from a name.
 */
export function describeLaunch(payload, { registration, target } = {}) {
  const roles = payload[CLAIMS.roles] || [];
  const context = payload[CLAIMS.context] || {};
  const link = payload[CLAIMS.resourceLink] || {};
  const ags = payload[CLAIMS.ags] || null;

  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : null;
  const name = payload.name || [payload.given_name, payload.family_name].filter(Boolean).join(' ') || null;

  return {
    messageType: payload[CLAIMS.messageType],
    // The only identifier that is guaranteed, stable and the platform's own.
    platformUserId: payload.sub,
    issuer: payload.iss,
    clientId: registration?.clientId ?? null,
    deploymentId: payload[CLAIMS.deploymentId],

    email,
    name,
    picture: typeof payload.picture === 'string' ? payload.picture : null,
    // Said plainly, because a launch with neither needs a person to link the account by hand
    // rather than the app quietly creating a second one.
    missing: [!email && 'email', !name && 'name'].filter(Boolean),

    role: roleFromLti(roles),
    ltiRoles: Array.isArray(roles) ? roles : [],

    context: {
      id: context.id || null,
      label: context.label || null,
      title: context.title || null
    },
    resourceLink: {
      id: link.id || null,
      title: link.title || null,
      description: link.description || null
    },
    custom: payload[CLAIMS.custom] && typeof payload[CLAIMS.custom] === 'object' ? payload[CLAIMS.custom] : {},

    // Grade passback, when the platform offers it. Reported as what it is: an endpoint and
    // the scopes it granted, so the caller can see whether scores may actually be sent.
    grades: ags && ags.lineitem ? {
      lineItem: ags.lineitem,
      lineItems: ags.lineitems || null,
      canSendScores: (ags.scope || []).includes('https://purl.imsglobal.org/spec/lti-ags/scope/score')
    } : null,

    targetLinkUri: target || null
  };
}

// ---------------------------------------------------------------------------
// Registrations
// ---------------------------------------------------------------------------

/**
 * Checks a platform registration before it is saved, because a half-filled one fails later
 * as a launch error that nobody can diagnose.
 */
export function validateRegistration(reg) {
  const problems = [];
  const required = {
    issuer: 'the platform\'s issuer URL',
    clientId: 'the client id the platform gave us',
    authorizationEndpoint: 'the platform\'s authorization endpoint',
    jwksUri: 'where the platform publishes its keys',
    redirectUri: 'the launch URL on this SmartCompile',
    toolBaseUrl: 'this SmartCompile\'s own address'
  };
  for (const [field, what] of Object.entries(required)) {
    if (!reg?.[field]) problems.push(`Missing ${what} (${field}).`);
  }

  for (const field of ['authorizationEndpoint', 'jwksUri', 'redirectUri', 'toolBaseUrl', 'tokenEndpoint']) {
    const value = reg?.[field];
    if (!value) continue;
    let url;
    try { url = new URL(value); } catch { problems.push(`${field} is not a URL.`); continue; }
    // http is fine on a laptop and nowhere else: these URLs carry identity tokens.
    const local = ['localhost', '127.0.0.1', '::1'].includes(url.hostname);
    if (url.protocol !== 'https:' && !local) problems.push(`${field} must be https.`);
  }

  if (reg?.issuer && !/^https?:\/\//.test(reg.issuer)) problems.push('issuer must be a URL.');
  if (reg?.deploymentIds && !Array.isArray(reg.deploymentIds)) problems.push('deploymentIds must be a list.');
  if (!reg?.tenantId) problems.push('A registration must belong to one university (tenantId).');

  return { ok: problems.length === 0, problems };
}

/** The registration for an issuer, optionally narrowed by client id. */
export function findRegistration(registrations, issuer, clientId) {
  const forIssuer = (registrations || []).filter(r => r.issuer === issuer && r.active !== false);
  if (!forIssuer.length) return null;
  if (clientId) return forIssuer.find(r => r.clientId === clientId) || null;
  // Several registrations for one issuer only happens when a college runs two installs, and
  // then the client id is what tells them apart: picking one at random would sign the student
  // into the wrong one.
  return forIssuer.length === 1 ? forIssuer[0] : null;
}

/**
 * What SmartCompile publishes so a college admin can register it in their VLE. Everything a
 * platform asks for in its tool setup form, in one place, so nobody has to guess.
 */
export function toolConfiguration(baseUrl, { title = 'SmartCompile' } = {}) {
  const base = String(baseUrl).replace(/\/+$/, '');
  return {
    title,
    description: 'Practice, labs, assessments and contests, marked in a sandbox.',
    oidc_initiation_url: `${base}/api/lti/login`,
    target_link_uri: `${base}/api/lti/launch`,
    public_jwk_url: `${base}/api/lti/jwks`,
    scopes: [
      'https://purl.imsglobal.org/spec/lti-ags/scope/lineitem',
      'https://purl.imsglobal.org/spec/lti-ags/scope/score',
      'https://purl.imsglobal.org/spec/lti-nrps/scope/contextmembership.readonly'
    ],
    extensions: [{
      platform: 'generic',
      privacy_level: 'public',
      settings: {
        placements: [{
          placement: 'course_navigation',
          message_type: MESSAGE_TYPES.RESOURCE_LINK,
          target_link_uri: `${base}/api/lti/launch`,
          text: title
        }]
      }
    }]
  };
}
