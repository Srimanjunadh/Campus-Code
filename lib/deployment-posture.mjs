// What kind of deployment is this, and may it do the dangerous things?
//
// Every safety in this server used to key off `NODE_ENV === 'production'`, which means the
// safe state was the one you had to remember to ask for. A deploy that set DATABASE_URL to
// the hosted database and forgot NODE_ENV got: a random JWT secret regenerated on every
// restart, shared demo passwords accepted for every account if ALLOW_DEMO_LOGIN was carried
// over from a developer's env file, and student-submitted code executed on the host.
//
// None of that announces itself. The server starts, the pages load, and the only visible
// symptom is that everybody is logged out after a deploy.
//
// So this module does not read the posture from one variable. It distinguishes three cases,
// and the one that matters is the third:
//
//   NODE_ENV=production   -- declared live. Dangerous switches are refused outright.
//   NODE_ENV=development  -- declared a workbench. Allowed, and told plainly what is on.
//   NODE_ENV unset        -- nobody said. If the evidence suggests a real deployment, refuse
//                            to start and ask to be told, rather than guessing the
//                            permissive answer in silence.
//
// The third case is the whole point. Declaring development keeps working -- including against
// a hosted database, which is an ordinary way to work -- because a tool that refuses the
// setup its own authors use gets switched off. What it will not do is decide for itself that
// an undeclared server with a remote database is somebody's laptop.

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '0.0.0.0', '[::1]']);

// Values that exist in this repository's own example and development files, so a deployment
// that shipped one of them is a deployment that never set a secret at all.
const WEAK_SECRETS = new Set([
  'change-me', 'changeme', 'secret', 'dev-secret', 'development',
  'your-secret-here', 'walkthrough-secret-0123456789abc',
  'campuscode-dev-secret', 'test', 'testing'
]);

/** Is this database on this machine? Null means no database; unparseable is not called local. */
export function databaseIsLocal(url) {
  if (!url) return null;
  try {
    return LOCAL_HOSTS.has(new URL(url).hostname.toLowerCase());
  } catch {
    return false;
  }
}

/** The signs that this process is a real deployment rather than a workbench. */
function deploymentEvidence(env) {
  const evidence = [];
  if (databaseIsLocal(env.DATABASE_URL) === false) {
    evidence.push('DATABASE_URL points at a database on another host');
  }
  for (const key of ['RENDER', 'FLY_APP_NAME', 'RAILWAY_ENVIRONMENT', 'DYNO', 'K_SERVICE', 'WEBSITE_SITE_NAME']) {
    if (env[key]) {
      evidence.push(`${key} is set, so this is running on a hosting platform`);
      break;
    }
  }
  return evidence;
}

function secretProblem(secret) {
  if (!secret) {
    return 'JWT_SECRET is not set, so sign-in tokens would be signed with a key generated '
      + 'fresh on each restart and every session would end on every deploy. Set JWT_SECRET '
      + 'to a long random value.';
  }
  if (WEAK_SECRETS.has(secret.toLowerCase())) {
    return 'JWT_SECRET is one of the placeholder values that ship in this repository, so '
      + 'anybody with the source can mint a valid token for any account. Set JWT_SECRET to '
      + 'a long random value.';
  }
  if (secret.length < 32) {
    return `JWT_SECRET is ${secret.length} characters, which is short enough to attack `
      + 'offline. Set it to at least 32 random characters.';
  }
  return null;
}

/**
 * Decide the posture, what must be refused, and what the operator should be told.
 *
 * `declared` is what NODE_ENV said: 'production', 'development', or null for unset. The
 * refusal text names the one change that fixes each problem, because an error that does not
 * say what to do gets worked around rather than fixed.
 */
export function assessPosture(env = {}) {
  const declared = env.NODE_ENV === 'production' ? 'production'
    : env.NODE_ENV === 'development' || env.NODE_ENV === 'test' ? 'development'
      : null;

  const evidence = deploymentEvidence(env);
  const demo = env.ALLOW_DEMO_LOGIN === 'true';
  const exec = env.ALLOW_LOCAL_CODE_EXECUTION === 'true';
  const secret = (env.JWT_SECRET || '').trim();

  const refusals = [];
  const warnings = [];

  const DEMO = 'ALLOW_DEMO_LOGIN is true, which accepts the shared passwords "1122" and '
    + '"CampusCode2026!" for every account on this server, staff and administrators '
    + 'included. Remove ALLOW_DEMO_LOGIN from the environment.';
  const EXEC = 'ALLOW_LOCAL_CODE_EXECUTION is true, which runs code students submit on this '
    + 'host, as this process, with its database credentials in reach. Remove '
    + 'ALLOW_LOCAL_CODE_EXECUTION from the environment.';

  if (declared === 'production') {
    if (demo) refusals.push(DEMO);
    if (exec) refusals.push(EXEC);
    const problem = secretProblem(secret);
    if (problem) refusals.push(problem);
    return { posture: 'production', declared, evidence, refusals, warnings };
  }

  if (declared === 'development') {
    // Trusted, because working against a hosted database is ordinary. But a shared password
    // that opens every account on a database holding real people is worth saying out loud
    // every single boot, rather than being inferred from a quiet env file.
    if (demo && evidence.length) {
      warnings.push('Shared demo passwords are accepted AND ' + evidence[0]
        + '. "1122" currently opens every account in that database.');
    } else if (demo) {
      warnings.push('Shared demo passwords are accepted (ALLOW_DEMO_LOGIN=true).');
    }
    if (exec && evidence.length) {
      warnings.push('Student code runs on this host AND ' + evidence[0] + '.');
    } else if (exec) {
      warnings.push('Student code runs on this host (ALLOW_LOCAL_CODE_EXECUTION=true).');
    }
    if (!secret) warnings.push('JWT_SECRET is not set: sessions end when this process restarts.');
    return { posture: 'development', declared, evidence, refusals, warnings };
  }

  // Nobody said. This is the case the module exists for.
  if (evidence.length) {
    if (demo) refusals.push(DEMO);
    if (exec) refusals.push(EXEC);
    const problem = secretProblem(secret);
    if (problem) refusals.push(problem);
    // Even with nothing dangerous on, an undeclared posture means every future safety that
    // keys off it is guessing. Say so, but do not refuse a server that is otherwise sound.
    if (!refusals.length) {
      warnings.push('NODE_ENV is not set and this looks like a real deployment ('
        + evidence[0] + '). Set NODE_ENV=production so the production safeties apply.');
    }
    return { posture: 'production', declared, evidence, refusals, warnings };
  }

  if (demo) warnings.push('Shared demo passwords are accepted (ALLOW_DEMO_LOGIN=true).');
  if (exec) warnings.push('Student code runs on this host (ALLOW_LOCAL_CODE_EXECUTION=true).');
  return { posture: 'development', declared, evidence, refusals, warnings };
}

/**
 * The boot-time gate. Kept apart from assessPosture so the decision is testable without a
 * process that exits.
 */
export function enforcePosture(env = {}, { log = console, exit = () => {} } = {}) {
  const result = assessPosture(env);

  if (result.refusals.length) {
    const lines = ['', 'SmartCompile is refusing to start.', ''];
    if (result.declared === 'production') {
      lines.push('NODE_ENV is production, and these settings are not safe for a live server:');
    } else {
      lines.push('NODE_ENV is not set, and this looks like a real deployment:');
      for (const why of result.evidence) lines.push(`  - ${why}`);
      lines.push('');
      lines.push('These settings are not safe for one:');
    }
    for (const why of result.refusals) lines.push(`  - ${why}`);
    lines.push('');
    if (result.declared !== 'production') {
      lines.push('If this really is a development machine, set NODE_ENV=development and');
      lines.push('this server will start with those switches on and say so on every boot.');
      lines.push('');
    }
    for (const line of lines) log.error(line);
    exit(1);
    return result;
  }

  for (const why of result.warnings) log.warn(`[posture] ${why}`);
  return result;
}
