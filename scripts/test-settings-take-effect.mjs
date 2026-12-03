// A setting on the Settings screen changes what the system does.
//
// scripts/test-platform-settings.mjs covers the reading and validating. This covers the part
// that was actually broken: whether anything downstream cares. The platform governance screen
// had eleven controls, three of them under "Security & Authentication Rules", and
// `dbStore.settings` was written by one route and read by one route and touched nowhere else
// in 9,800 lines. An administrator who set "lock out after 3 failed logins" and ticked
// "require complex passwords" was told "Platform governance settings updated and saved" and
// had changed nothing.
//
// A unit test on the accessor cannot catch that, because the accessor was not the broken part
// -- there wasn't one. So each test here changes a setting through the real route and then
// observes the behaviour it is supposed to govern, from outside.
//
// Run: node --test scripts/test-settings-take-effect.mjs
import { test, after, before } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { decodeJwt } from 'jose';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const servers = [];
after(() => servers.forEach(p => p.kill()));

function boundPort(proc, timeoutMs = 30_000) {
  return new Promise((resolve, reject) => {
    let out = '';
    const timer = setTimeout(() => reject(new Error('server never reported a port')), timeoutMs);
    proc.stdout.on('data', chunk => {
      out += chunk;
      const m = out.match(/LISTENING_ON (\d+)/);
      if (m) { clearTimeout(timer); resolve(Number(m[1])); }
    });
    proc.once('exit', code => { clearTimeout(timer); reject(new Error(`server exited (${code})`)); });
  });
}

async function startServer() {
  const proc = spawn(process.execPath, ['server.mjs'], {
    cwd: root,
    env: {
      ...process.env,
      PORT: '0', HOST: '127.0.0.1', DATABASE_URL: '',
      NODE_ENV: 'development', ALLOW_DEMO_LOGIN: 'true',
      JWT_SECRET: 'test-secret-for-settings-effect-0123456789'
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  servers.push(proc);
  const url = `http://127.0.0.1:${await boundPort(proc)}`;
  for (let i = 0; i < 60; i++) {
    try { await fetch(`${url}/api/health`); return url; } catch { await new Promise(r => setTimeout(r, 100)); }
  }
  throw new Error(`server at ${url} did not answer`);
}

let base, adminToken;

const login = (email, password) => fetch(`${base}/api/auth/login`, {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ email, password })
});

async function configure(patch) {
  const res = await fetch(`${base}/api/settings/platform`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}`, 'content-type': 'application/json' },
    body: JSON.stringify(patch)
  });
  return { status: res.status, body: await res.json().catch(() => ({})) };
}

before(async () => {
  base = await startServer();
  adminToken = (await (await login('smn@gmail.com', '1122')).json()).token;
  assert.ok(adminToken, 'the platform administrator signed in');
});

test('the session timeout governs how long a token lasts', async () => {
  // Every token was signed with a literal '7d' while this control sat on the screen.
  await configure({ security: { sessionTimeoutMinutes: 30 } });

  const { token } = await (await login('faculty@gmail.com', '1122')).json();
  assert.ok(token, 'the lecturer signed in');

  const { iat, exp } = decodeJwt(token);
  const minutes = Math.round((exp - iat) / 60);
  assert.equal(minutes, 30, 'the token lasts as long as the setting says');

  // Changed again, so this is not one value that happens to match a new literal.
  await configure({ security: { sessionTimeoutMinutes: 120 } });
  const second = await (await login('faculty@gmail.com', '1122')).json();
  const again = decodeJwt(second.token);
  assert.equal(Math.round((again.exp - again.iat) / 60), 120);
});

test('the lockout threshold governs how many failures are allowed', async () => {
  await configure({ security: { maxFailedLogins: 3 } });

  // A distinct identifier each run, so the per-account bucket starts empty.
  const who = `lockout.probe.${Date.now()}@campus.edu`;
  const statuses = [];
  for (let i = 0; i < 5; i++) statuses.push((await login(who, 'wrong-password-here')).status);

  // Three failures answered on their merits; the fourth is refused without being tried.
  assert.deepEqual(statuses.slice(0, 3), [401, 401, 401], `saw ${statuses}`);
  assert.equal(statuses[3], 429, `the fourth attempt must be locked out; saw ${statuses}`);
  assert.equal(statuses[4], 429);
});

test('a correct password is not an attempt, and clears the ones that failed', async () => {
  // My first wiring of this used the limiter's own check, which records a hit when asked --
  // so every sign-in counted and somebody signing in correctly on five devices was locked
  // out. The suite caught it. A lockout after N failures has to count failures.
  await configure({ security: { maxFailedLogins: 3 } });

  for (let i = 0; i < 8; i++) {
    const res = await login('student@gmail.com', '1122');
    assert.equal(res.status, 200, `correct sign-in number ${i + 1} must not be rate limited`);
  }

  // And two failures followed by the right password leaves no debt behind.
  assert.equal((await login('student@gmail.com', 'wrong')).status, 401);
  assert.equal((await login('student@gmail.com', 'wrong')).status, 401);
  assert.equal((await login('student@gmail.com', '1122')).status, 200);
  assert.equal((await login('student@gmail.com', 'wrong')).status, 401, 'the count restarted');
  assert.equal((await login('student@gmail.com', 'wrong')).status, 401);
  assert.equal((await login('student@gmail.com', 'wrong')).status, 401);
});

test('the complex password requirement governs what a password may be', async () => {
  // A fresh account with a password this test knows, because the demo accounts are let in by
  // the demo bypass at sign-in and their stored hash is not for '1122' -- so there is no
  // current password to prove ownership with. My first version of this test used one and
  // read the 401 as a failure of the setting.
  const email = `complexity.probe.${Date.now()}@campus.edu`;
  const first = 'Initial-Probe-Password-1';
  const made = await fetch(`${base}/api/users`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}`, 'content-type': 'application/json' },
    // A platform administrator belongs to no university by design, so this one has to say
    // which university the new account is for.
    body: JSON.stringify({
      fullName: 'Complexity Probe', email, role: 'FACULTY', password: first,
      tenantId: 'ten-1', departmentId: 'dept-cs'
    })
  });
  assert.equal(made.status, 201, await made.text());

  const token = (await (await login(email, first)).json()).token;
  assert.ok(token, 'the new account signed in');

  const change = (newPassword) => fetch(`${base}/api/auth/change-password`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ currentPassword: first, newPassword })
  });

  await configure({ security: { requireComplexPassword: true } });
  const refused = await change('plainbutlongenough');
  assert.equal(refused.status, 400, 'a password with no capital, digit or symbol is refused');
  assert.match((await refused.json()).error, /capital letter|number|symbol/);

  // Eight characters stays the floor whichever way the control is set. That was the rule
  // before this change and the new control must not be able to weaken it.
  await configure({ security: { requireComplexPassword: false } });
  const short = await change('abc');
  assert.equal(short.status, 400);
  assert.match((await short.json()).error, /at least 8 characters/);

  // And with the requirement off, the same password the complexity rule refused is accepted.
  const allowed = await change('plainbutlongenough');
  assert.equal(allowed.status, 200, await allowed.text());
});

test('the passing score governs the pass rate that is reported', async () => {
  const report = async () => {
    const res = await fetch(`${base}/api/faculty/analytics`, {
      headers: { Authorization: `Bearer ${(await (await login('faculty@gmail.com', '1122')).json()).token}` }
    });
    return (await res.json()).analytics;
  };

  await configure({ academicDefaults: { passingScorePct: 50 } });
  const at50 = await report();
  assert.equal(at50.passMark, 50, 'the figure the screen prints is the configured one');

  await configure({ academicDefaults: { passingScorePct: 95 } });
  const at95 = await report();
  assert.equal(at95.passMark, 95);

  // And it is used, not merely displayed. Nothing can pass at 95 that failed to pass at 50.
  if (at50.overallPassRate !== null && at95.overallPassRate !== null) {
    assert.ok(at95.overallPassRate <= at50.overallPassRate,
      `raising the pass mark cannot raise the pass rate: ${at50.overallPassRate} -> ${at95.overallPassRate}`);
  }

  await configure({ academicDefaults: { passingScorePct: 50 } });
});

test('the assessment defaults govern a new assessment', async () => {
  await configure({ academicDefaults: { defaultAssessmentDurationMin: 45, maxAttemptsAllowed: 7 } });

  const token = (await (await login('faculty@gmail.com', '1122')).json()).token;
  const subjects = await (await fetch(`${base}/api/faculty/subjects`, {
    headers: { Authorization: `Bearer ${token}` }
  })).json();

  const created = await fetch(`${base}/api/assessments`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ title: 'Defaults probe', kind: 'ASSIGNMENT', courseId: subjects.subjects[0].id })
  });
  const { assessment } = await created.json();
  assert.equal(created.status, 201);

  // Were the literals 90 and 1.
  assert.equal(assessment.durationMinutes, 45);
  assert.equal(assessment.attemptsAllowed, 7);
});

test('a value outside its range is refused rather than stored and ignored', async () => {
  const before = await configure({ security: { sessionTimeoutMinutes: 90 } });
  assert.equal(before.status, 200);

  for (const patch of [
    { security: { sessionTimeoutMinutes: 0 } },
    { security: { maxFailedLogins: -1 } },
    { security: { requireComplexPassword: 'yes' } },
    { academicDefaults: { passingScorePct: 250 } },
    { academicDefaults: { codeExecutionTimeoutSec: 9999 } }
  ]) {
    const { status } = await configure(patch);
    assert.equal(status, 400, `${JSON.stringify(patch)} must be refused`);
  }

  // Refused means unchanged, not partly applied.
  const { settings } = await (await fetch(`${base}/api/settings/platform`, {
    headers: { Authorization: `Bearer ${adminToken}` }
  })).json();
  assert.equal(settings.security.sessionTimeoutMinutes, 90);
});

test('the rest of the settings document is still editable', async () => {
  // The validation must not have made the branding and platform panels unsaveable: they are
  // on the same screen and go in the same request.
  const { status } = await configure({
    platform: { name: 'Probe Platform' },
    branding: { portalTitle: 'Probe Portal', primaryColor: '#123456' },
    notifications: { maintenanceBanner: true }
  });
  assert.equal(status, 200);

  const { settings } = await (await fetch(`${base}/api/settings/platform`, {
    headers: { Authorization: `Bearer ${adminToken}` }
  })).json();
  assert.equal(settings.branding.portalTitle, 'Probe Portal');
  assert.equal(settings.notifications.maintenanceBanner, true);
});

test('a setting that governs nothing would be caught', async () => {
  // The check on the check, and the only honest way to make it: each test above reads a
  // setting's effect through the running system, so a setting that was stored and ignored
  // would fail it. This asserts the shape that makes that true -- that changing the value
  // changes the observation -- by doing it twice with different values and requiring the two
  // observations to differ. If a future edit went back to a literal, the two would agree.
  await configure({ security: { sessionTimeoutMinutes: 15 } });
  const first = decodeJwt((await (await login('hod@gmail.com', '1122')).json()).token);

  await configure({ security: { sessionTimeoutMinutes: 240 } });
  const second = decodeJwt((await (await login('hod@gmail.com', '1122')).json()).token);

  assert.notEqual(first.exp - first.iat, second.exp - second.iat,
    'two different settings produced the same behaviour, so the setting is being ignored');
});
