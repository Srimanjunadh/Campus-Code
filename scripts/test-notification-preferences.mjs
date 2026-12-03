// A lecturer's notification preferences, which until now governed nothing.
//
// Profile & Settings offered three checkboxes under "System Preferences". All three were
// written into the markup as already ticked, whatever the person had chosen, and nothing in
// the system read the values the route stored. So a lecturer who turned submission alerts off
// found them ticked again on the next load, and went on getting them.
//
// Two of the three are now real: they govern what the bell in the top bar shows, and the
// at-risk one generates an alert that previously did not exist at all, from the same rules
// the at-risk screen uses. The third offered "Auto-save draft assessments every 60 seconds"
// and there is no draft to auto-save anywhere in this codebase, and the submission one said
// "email alerts" when nothing here sends email. Those were removed rather than wired up: a
// control that cannot work is not a setting, it is a claim.
//
// This file gets its own server because it needs the seeded state. Run after another suite
// has graded the pending submissions and the thing being switched off is already gone, which
// would leave the test passing over nothing.
//
// Run: node --test scripts/test-notification-preferences.mjs
import { test, after, before } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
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
      JWT_SECRET: 'test-secret-for-notification-prefs-0123'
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

let base, token;

before(async () => {
  base = await startServer();
  token = (await (await fetch(`${base}/api/auth/login`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'faculty@gmail.com', password: '1122' })
  })).json()).token;
  assert.ok(token, 'the lecturer signed in');
});

const feed = () => fetch(`${base}/api/faculty/notifications`, {
  headers: { Authorization: `Bearer ${token}` }
}).then(r => r.json()).then(b => b.notifications || []);

const prefer = patch => fetch(`${base}/api/faculty/profile/settings`, {
  method: 'PUT',
  headers: { Authorization: `Bearer ${token}`, 'content-type': 'application/json' },
  body: JSON.stringify(patch)
});

const count = (list, category) => list.filter(n => n.category === category).length;

test('turning submission alerts off stops them, and on brings them back', async () => {
  const baseline = count(await feed(), 'SUBMISSION');
  assert.ok(baseline > 0, 'this lecturer has work waiting, so there is something to switch off');

  assert.equal((await prefer({ submissionAlerts: false })).status, 200);
  assert.equal(count(await feed(), 'SUBMISSION'), 0, 'the preference must stop the alerts');

  // Back on, so this is not a feed that merely went empty.
  assert.equal((await prefer({ submissionAlerts: true })).status, 200);
  assert.equal(count(await feed(), 'SUBMISSION'), baseline);
});

test('the at-risk alert exists at all, and obeys its preference', async () => {
  // This is the one that governed nothing, because no such alert was ever generated. A
  // lecturer whose student has never handed anything in should be told by the system that
  // already knows it.
  const on = await feed();
  assert.ok(count(on, 'AT_RISK') > 0,
    'a lecturer with students who have fallen behind should be told');

  const flagged = on.find(n => n.category === 'AT_RISK');
  assert.match(flagged.body, /\S/, 'the alert says who and why');
  assert.ok(!/undefined|null/.test(flagged.body), `the alert reads: ${flagged.body}`);

  assert.equal((await prefer({ atRiskStudentAlerts: false })).status, 200);
  assert.equal(count(await feed(), 'AT_RISK'), 0);

  assert.equal((await prefer({ atRiskStudentAlerts: true })).status, 200);
  assert.ok(count(await feed(), 'AT_RISK') > 0);
});

test('a preference survives the round trip the screen makes', async () => {
  // The screen reads GET /api/faculty/profile, so what it is handed must be what was stored.
  await prefer({ submissionAlerts: false, atRiskStudentAlerts: true });

  const { settings } = await fetch(`${base}/api/faculty/profile`, {
    headers: { Authorization: `Bearer ${token}` }
  }).then(r => r.json());

  assert.equal(settings.submissionAlerts, false);
  assert.equal(settings.atRiskStudentAlerts, true);

  await prefer({ submissionAlerts: true });
});

test('the screen ticks from the stored setting, and offers nothing it cannot do', async () => {
  // The defect lived in the markup, which no request-level test can see.
  const app = await readFile(join(root, 'public', 'app.js'), 'utf8');

  const at = app.indexOf('id="set-sub-alerts"');
  assert.ok(at > 0, 'the submission-alerts checkbox is gone');
  assert.match(app.slice(at, at + 140), /submissionAlerts/,
    'the checkbox must be ticked from the stored setting rather than unconditionally');

  const risk = app.indexOf('id="set-risk-alerts"');
  assert.ok(risk > 0);
  assert.match(app.slice(risk, risk + 140), /atRiskStudentAlerts/);

  // There is no mail transport anywhere in this codebase, so an email-alert control would be
  // a promise rather than a setting; and nothing in the system holds a draft assessment.
  assert.ok(!/Instant email/i.test(app), 'the screen offers email alerts and nothing sends email');
  assert.ok(!/set-autosave/.test(app), 'the auto-save preference has nothing to auto-save');

  const server = await readFile(join(root, 'server.mjs'), 'utf8');
  assert.ok(!/nodemailer|sendMail/.test(server),
    'if mail has been added, the email-alert preference can come back -- and must then be wired up');
});
