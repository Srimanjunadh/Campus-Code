// Tests for lib/deployment-posture.mjs.
//
// Every safety in this server used to key off `NODE_ENV === 'production'`, so the safe state
// was the one somebody had to remember to ask for. These tests pin the opposite: an
// undeclared server with a hosted database does not get the permissive answer.
//
// Run: node --test scripts/test-deployment-posture.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assessPosture, enforcePosture, databaseIsLocal } from '../lib/deployment-posture.mjs';

const GOOD_SECRET = 'a'.repeat(48);
const REMOTE_DB = 'postgresql://user:pw@ep-cool-123.ap-south-1.aws.neon.tech/campus';
const LOCAL_DB = 'postgresql://user:pw@localhost:5432/campus';

test('a local database is told from a hosted one', () => {
  assert.equal(databaseIsLocal(LOCAL_DB), true);
  assert.equal(databaseIsLocal('postgresql://u:p@127.0.0.1:5432/c'), true);
  assert.equal(databaseIsLocal(REMOTE_DB), false);
  assert.equal(databaseIsLocal(undefined), null, 'no database is no evidence either way');
  assert.equal(databaseIsLocal(''), null);
  // An unparseable value is not claimed to be local, because guessing wrong here is the
  // expensive direction.
  assert.equal(databaseIsLocal('not a url at all'), false);
});

test('an undeclared server with a hosted database refuses the dangerous switches', () => {
  // THE case this module exists for: somebody deployed, set DATABASE_URL, and carried their
  // development env file over. Nothing here says "production", and the old code read that
  // silence as permission.
  const r = assessPosture({
    DATABASE_URL: REMOTE_DB,
    ALLOW_DEMO_LOGIN: 'true',
    ALLOW_LOCAL_CODE_EXECUTION: 'true',
    JWT_SECRET: GOOD_SECRET
  });

  assert.equal(r.posture, 'production', 'the evidence decides, not the missing variable');
  assert.equal(r.declared, null);
  assert.equal(r.refusals.length, 2);
  assert.ok(r.refusals.some(x => /ALLOW_DEMO_LOGIN/.test(x)));
  assert.ok(r.refusals.some(x => /ALLOW_LOCAL_CODE_EXECUTION/.test(x)));
  // Each refusal names the one change that fixes it, because an error that does not say what
  // to do gets worked around rather than fixed.
  for (const why of r.refusals) {
    assert.match(why, /Remove .* from the environment/, 'the refusal says what to do');
  }
});

test('declaring development keeps working, and says what is on', () => {
  // Working against a hosted database is ordinary, and a tool that refuses the setup its own
  // authors use gets switched off rather than fixed.
  const r = assessPosture({
    NODE_ENV: 'development',
    DATABASE_URL: REMOTE_DB,
    ALLOW_DEMO_LOGIN: 'true'
  });

  assert.equal(r.posture, 'development');
  assert.deepEqual(r.refusals, [], 'a declared workbench is not refused');
  // But the combination that matters is named outright, every boot, rather than being left
  // to be inferred from a quiet env file.
  assert.ok(r.warnings.some(w => /1122.*opens every account/.test(w)),
    'the warning names what the shared password actually opens');
  assert.ok(r.warnings.some(w => /another host/.test(w)),
    'and that the database is not local');
});

test('NODE_ENV=production refuses the same switches', () => {
  const r = assessPosture({
    NODE_ENV: 'production',
    ALLOW_DEMO_LOGIN: 'true',
    JWT_SECRET: GOOD_SECRET
  });
  assert.equal(r.posture, 'production');
  assert.equal(r.refusals.length, 1);
  assert.match(r.refusals[0], /ALLOW_DEMO_LOGIN/);
});

test('a sound production deployment starts with nothing to say', () => {
  const r = assessPosture({
    NODE_ENV: 'production',
    DATABASE_URL: REMOTE_DB,
    JWT_SECRET: GOOD_SECRET
  });
  assert.equal(r.posture, 'production');
  assert.deepEqual(r.refusals, []);
  assert.deepEqual(r.warnings, [], 'a correct setup is not nagged at');
});

test('a plain local development server is left alone', () => {
  const r = assessPosture({ NODE_ENV: 'development', DATABASE_URL: LOCAL_DB, JWT_SECRET: GOOD_SECRET });
  assert.equal(r.posture, 'development');
  assert.deepEqual(r.refusals, []);
  assert.deepEqual(r.warnings, [], 'nothing dangerous is on, so there is nothing to say');

  // Without a secret it still starts, but the consequence is named: this is the one that
  // explains why everybody is logged out after every restart.
  const nosecret = assessPosture({ NODE_ENV: 'development', DATABASE_URL: LOCAL_DB });
  assert.deepEqual(nosecret.refusals, []);
  assert.ok(nosecret.warnings.some(w => /sessions end/.test(w)));
});

test('no database and no declaration is a workbench', () => {
  // The seed-only mode: DATABASE_URL empty on purpose. There is no evidence of a deployment,
  // so this must not start refusing.
  const r = assessPosture({ DATABASE_URL: '', ALLOW_DEMO_LOGIN: 'true' });
  assert.equal(r.posture, 'development');
  assert.deepEqual(r.refusals, []);
  assert.ok(r.warnings.some(w => /demo passwords/.test(w)));
});

test('a hosting platform is evidence on its own', () => {
  for (const key of ['RENDER', 'FLY_APP_NAME', 'RAILWAY_ENVIRONMENT', 'DYNO', 'K_SERVICE', 'WEBSITE_SITE_NAME']) {
    const r = assessPosture({ [key]: '1', ALLOW_DEMO_LOGIN: 'true', JWT_SECRET: GOOD_SECRET });
    assert.equal(r.posture, 'production', `${key} is recognised`);
    assert.ok(r.refusals.length, `${key} with demo login is refused`);
  }
});

test('the placeholder secrets in this repository are refused', () => {
  // Including the one this session has been using for its own walkthroughs, which is exactly
  // the sort of value that ends up pasted into a deployment.
  for (const secret of ['change-me', 'secret', 'walkthrough-secret-0123456789abc', 'DEV-SECRET']) {
    const r = assessPosture({ NODE_ENV: 'production', JWT_SECRET: secret });
    assert.ok(r.refusals.some(x => /JWT_SECRET/.test(x)), `${secret} is refused`);
  }

  const short = assessPosture({ NODE_ENV: 'production', JWT_SECRET: 'x8Kq2mPl' });
  assert.ok(short.refusals.some(x => /8 characters/.test(x)),
    'and a short secret is refused with its length named');

  const missing = assessPosture({ NODE_ENV: 'production' });
  assert.ok(missing.refusals.some(x => /JWT_SECRET is not set/.test(x)));
});

test('an undeclared but otherwise sound deployment is warned, not refused', () => {
  // Refusing here would take down a server that is actually safe, which is not a trade worth
  // making. But every safety that keys off the posture is guessing until somebody says.
  const r = assessPosture({ DATABASE_URL: REMOTE_DB, JWT_SECRET: GOOD_SECRET });
  assert.deepEqual(r.refusals, [], 'a safe server is not taken down over a missing variable');
  assert.ok(r.warnings.some(w => /NODE_ENV is not set/.test(w)));
});

test('enforcePosture exits on a refusal and explains itself', () => {
  const errors = [];
  let code = null;
  enforcePosture(
    { DATABASE_URL: REMOTE_DB, ALLOW_DEMO_LOGIN: 'true', JWT_SECRET: GOOD_SECRET },
    { log: { error: m => errors.push(m), warn: () => {} }, exit: c => { code = c; } }
  );

  assert.equal(code, 1, 'it refuses to start');
  const text = errors.join('\n');
  assert.match(text, /refusing to start/);
  assert.match(text, /another host/, 'it says what the evidence was');
  assert.match(text, /ALLOW_DEMO_LOGIN/, 'it says which setting');
  assert.match(text, /1122/, 'it says what that setting actually allows');
  assert.match(text, /NODE_ENV=development/, 'and it gives the escape hatch');
});

test('the escape hatch it prints actually works', () => {
  // The first version of this module told the operator to set NODE_ENV=development, while a
  // remote DATABASE_URL still counted as evidence -- so following the instruction would have
  // produced the same refusal. An error message that lies is worse than none.
  const env = { DATABASE_URL: REMOTE_DB, ALLOW_DEMO_LOGIN: 'true', JWT_SECRET: GOOD_SECRET };
  assert.ok(assessPosture(env).refusals.length, 'refused as it stands');
  assert.deepEqual(assessPosture({ ...env, NODE_ENV: 'development' }).refusals, [],
    'and following the printed advice starts the server');
});

test('enforcePosture is quiet when there is nothing to report', () => {
  const out = [];
  let code = null;
  const r = enforcePosture(
    { NODE_ENV: 'production', DATABASE_URL: REMOTE_DB, JWT_SECRET: GOOD_SECRET },
    { log: { error: m => out.push(m), warn: m => out.push(m) }, exit: c => { code = c; } }
  );
  assert.equal(code, null, 'it does not exit');
  assert.deepEqual(out, [], 'and does not nag');
  assert.equal(r.posture, 'production');
});
