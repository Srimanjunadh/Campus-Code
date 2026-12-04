// A last check on everything about to leave the server as JSON.
//
// The defect this exists to prevent was found on GET /api/integrations/config, which masked
// an API key and then spread the object the key came from alongside the mask -- so the real
// Groq key, the real compiler key and the whole DATABASE_URL with its password all went to
// the browser next to their own asterisks. Nothing caught it. The suite had 647 tests and not
// one of them had ever looked at a response body.
//
// Auditing all 179 routes by hand would find today's leaks and none of tomorrow's. Every
// response in this server goes through json() in server.mjs -- 530 call sites, one function
// -- so the check belongs there, where a route added next year gets it without knowing.
//
// Two kinds of check, because each catches what the other misses:
//
//   By name, for the fields that are secret whatever they contain. This catches the ordinary
//   mistake: a stored record spread into a response, carrying its passwordHash along.
//
//   By value, against the secrets this process actually holds. This catches the renamed
//   field, the one nested somewhere nobody thought to look, and the one built by string
//   concatenation -- cases a name list cannot see.

/** Field names that are a secret whatever they hold. Compared case-insensitively, without
 *  separators, so apiKey, api_key and API-KEY are all the same name. */
const SECRET_KEYS = new Set([
  'password', 'passwordhash', 'passwordplain', 'newpassword', 'currentpassword',
  'apikey', 'secret', 'secretkey', 'clientsecret', 'privatekey', 'realtimesecret',
  'jwtsecret', 'connectionstring', 'databaseurl', 'sessionsecret', 'refreshsecret'
]);

// `token` is deliberately absent: the sign-in route's whole job is to return one, and a JWT
// handed to the person it was minted for is not a leak. `url` is absent too -- most URLs are
// fine -- so a credentialed one is caught by value instead, below.

const normaliseKey = k => String(k).toLowerCase().replace(/[_\-\s]/g, '');

export const REDACTED = '[redacted]';

/**
 * The secret values this process is holding, as strings worth searching for. Read at call
 * time rather than cached, so a key rotated into the environment after boot is still covered.
 *
 * Short values are left out. A six-character secret would match so much ordinary text that
 * the check would redact real data, and a secret that short is not one.
 */
export function processSecrets(env = process.env) {
  const names = [
    'DATABASE_URL', 'GROQ_API_KEY', 'GROQ_API_KEY_2', 'ONECOMPILER_API_KEY',
    'JUDGE0_AUTH_TOKEN', 'JUDGE0_API_KEY',
    'JWT_SECRET', 'REALTIME_SECRET', 'SMTP_PASSWORD', 'SESSION_SECRET'
  ];
  const out = [];
  for (const name of names) {
    const v = env[name];
    if (typeof v === 'string' && v.length >= 12) out.push(v);
  }
  // A connection string's password on its own, since a URL is often taken apart and only
  // partly put back together.
  const url = env.DATABASE_URL;
  if (typeof url === 'string' && url) {
    const m = /:\/\/[^:/@]+:([^@]+)@/.exec(url);
    if (m && m[1] && m[1].length >= 8) out.push(decodeURIComponent(m[1]));
  }
  return out;
}

const looksCredentialed = s =>
  typeof s === 'string' && /^[a-z][a-z0-9+.-]*:\/\/[^:/?#@\s]+:[^@/\s]+@/i.test(s);

/**
 * Walk a value about to be serialised, replacing anything secret and reporting where it was.
 *
 * Returns `{ value, found }`. `found` is the list of paths redacted, empty when the response
 * was clean -- so the caller can treat a leak as a test failure in development and as
 * something to strip and shout about in production, rather than having to choose here.
 *
 * `allow` is for the routes that legitimately hand over a credential once: issuing a
 * temporary password is the whole point of a password reset. Paths are exact, so allowing
 * `credentials.password` does not allow `student.password`.
 */
export function scrubSecrets(value, { allow = [], secrets = processSecrets() } = {}) {
  const allowed = new Set(allow);
  const found = [];
  const seen = new WeakSet();

  const containsSecret = s => secrets.some(secret => s.includes(secret));

  const walk = (node, path) => {
    if (node === null || node === undefined) return node;

    if (typeof node === 'string') {
      if (allowed.has(path)) return node;
      if (containsSecret(node) || looksCredentialed(node)) {
        found.push(path);
        return REDACTED;
      }
      return node;
    }

    if (typeof node !== 'object') return node;

    // A cycle cannot be serialised anyway, but walking one would hang before JSON.stringify
    // got the chance to say so.
    if (seen.has(node)) return node;
    seen.add(node);

    if (Array.isArray(node)) return node.map((item, i) => walk(item, path ? `${path}.${i}` : String(i)));

    const out = {};
    for (const [k, v] of Object.entries(node)) {
      const here = path ? `${path}.${k}` : k;
      if (allowed.has(here)) { out[k] = v; continue; }
      if (SECRET_KEYS.has(normaliseKey(k))) {
        // Only report a field that actually held something. An empty string or a null in a
        // password field is not a leak, and reporting it would train people to ignore this.
        if (v !== null && v !== undefined && v !== '') found.push(here);
        continue;                      // dropped entirely, not set to REDACTED: a response
      }                                // with no password field is the shape routes expect
      out[k] = walk(v, here);
    }
    return out;
  };

  return { value: walk(value, ''), found };
}
