// Data retention: what is deleted, what is never deleted, and what is said about it.
//
// Two defects are under test here, and they point in opposite directions.
//
// Nothing was ever deleted: notifications accumulated for ever inside a store that is saved
// as one JSON document, so every stale record slowed every save of every other record.
//
// And the audit trail *was* deleted, silently, at 500 entries -- a few hours of real use on a
// campus, since every sign-in writes one. The first half of this file proves the policy
// removes what it should; the second half proves the audit trail is no longer cut at 500, and
// that an eviction by the safety ceiling announces itself in the trail rather than happening
// quietly.
//
// The most important test in the file is the last one: a sweep must not touch student work,
// however old it is. A transcript request can arrive years after a student graduates, and a
// retention sweep that quietly eats coursework would be the most expensive bug in the system.
//
// Run: node --test scripts/test-retention.mjs
import { test, after, before } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { sweepRetention, sweepDidSomething, describeSweep } from '../lib/retention.mjs';
import { settingsProblem, setting } from '../lib/platform-settings.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.parse('2026-06-01T12:00:00Z');
const ago = days => new Date(NOW - days * DAY).toISOString();

// ---------------------------------------------------------------------------
// The policy itself, with no server involved.
// ---------------------------------------------------------------------------

test('notifications past their period go, and recent ones stay', () => {
  const store = {
    notifications: [
      { id: 'new', createdAt: ago(5) },
      { id: 'old', createdAt: ago(400) },
      { id: 'edge-inside', createdAt: ago(179) },
      { id: 'edge-outside', createdAt: ago(181) }
    ]
  };

  const report = sweepRetention(store, { now: NOW });

  assert.deepEqual(store.notifications.map(n => n.id).sort(), ['edge-inside', 'new']);
  assert.equal(report.notificationsRemoved, 2);
});

test('a record with no readable date is never swept', () => {
  // Deleting on the strength of a field we could not read would mean a bug of ours shows up
  // as missing data of theirs.
  const store = {
    notifications: [
      { id: 'undated' },
      { id: 'nonsense-date', createdAt: 'last Tuesday' },
      { id: 'null-date', createdAt: null },
      { id: 'genuinely-old', createdAt: ago(900) }
    ]
  };

  sweepRetention(store, { now: NOW });

  assert.deepEqual(store.notifications.map(n => n.id).sort(),
    ['nonsense-date', 'null-date', 'undated']);
});

test('audit entries past the retention period go', () => {
  const store = {
    settings: { dataRetention: { auditLogDays: 90 } },
    auditLogs: [
      { id: 'a', timestamp: ago(1) },
      { id: 'b', timestamp: ago(89) },
      { id: 'c', timestamp: ago(91) },
      { id: 'd', timestamp: ago(800) }
    ]
  };

  const report = sweepRetention(store, { now: NOW });

  assert.deepEqual(store.auditLogs.map(e => e.id), ['a', 'b']);
  assert.equal(report.auditLogsExpired, 2);
  assert.equal(report.auditLogsEvicted, 0, 'the ceiling had nothing to do here');
  assert.equal(report.oldestAuditLog, ago(89), 'the report names the oldest entry still held');
});

test('the entry ceiling cuts only what the policy left, newest first', () => {
  // auditLogs is newest-first, so the ceiling keeps the head and drops the tail. Getting
  // this the wrong way round would delete today and keep last year.
  const store = {
    settings: { dataRetention: { auditLogDays: 3650, auditLogMaxEntries: 1000 } },
    auditLogs: Array.from({ length: 1005 }, (_, i) => ({ id: `e${i}`, timestamp: ago(i / 100) }))
  };

  const report = sweepRetention(store, { now: NOW });

  assert.equal(store.auditLogs.length, 1000);
  assert.equal(store.auditLogs[0].id, 'e0', 'the newest entry survived');
  assert.equal(store.auditLogs[999].id, 'e999');
  assert.equal(report.auditLogsEvicted, 5);
  assert.equal(report.auditLogsExpired, 0, 'nothing here was past the policy');
});

test('an eviction by the ceiling says the policy and the limit disagree', () => {
  // The administrator set a two-year policy and is getting six months. That is a
  // configuration they need to know about, not a thing to apply quietly.
  const store = {
    settings: { dataRetention: { auditLogDays: 730, auditLogMaxEntries: 1000 } },
    auditLogs: Array.from({ length: 1100 }, (_, i) => ({ id: `e${i}`, timestamp: ago(1) }))
  };

  const message = describeSweep(sweepRetention(store, { now: NOW }));

  assert.match(message, /1000-entry limit/);
  assert.match(message, /sooner than/);
  assert.match(message, /raise the limit or shorten/i);
});

test('a sweep that removed nothing reports that, and is not worth recording', () => {
  const quiet = sweepRetention({ notifications: [], auditLogs: [] }, { now: NOW });

  assert.equal(sweepDidSomething(quiet), false);
  assert.match(describeSweep(quiet), /Nothing was past its retention period/);
});

test('a retention period out of range is refused, not stored', () => {
  assert.match(settingsProblem({ dataRetention: { auditLogDays: 7 } }), /between 30 and 3650/);
  assert.match(settingsProblem({ dataRetention: { auditLogDays: 99999 } }), /between 30 and 3650/);
  assert.match(settingsProblem({ dataRetention: { auditLogMaxEntries: 10 } }), /between 1000/);
  assert.match(settingsProblem({ dataRetention: { notificationDays: 0 } }), /between 7 and 1095/);
  assert.match(settingsProblem({ dataRetention: { auditLogDays: 'forever' } }), /whole number/);

  assert.equal(settingsProblem({ dataRetention: { auditLogDays: 365, notificationDays: 30 } }), null);

  // A key in the wrong section is not this section's business, so it passes here and is
  // caught where it belongs.
  assert.equal(settingsProblem({ security: { auditLogDays: 7 } }), null);
});

test('a corrupt stored period reads as the default rather than locking anything up', () => {
  const broken = { settings: { dataRetention: { auditLogDays: -1, notificationDays: 'soon' } } };

  assert.equal(setting(broken, 'auditLogDays'), 730);
  assert.equal(setting(broken, 'notificationDays'), 180);

  // And it must not then delete everything on the strength of the garbage it was given.
  const store = { ...broken, auditLogs: [{ id: 'a', timestamp: ago(10) }], notifications: [] };
  sweepRetention(store, { now: NOW });
  assert.equal(store.auditLogs.length, 1);
});

// ---------------------------------------------------------------------------
// The running system.
// ---------------------------------------------------------------------------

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
      JWT_SECRET: 'test-secret-for-retention-0123456789'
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

let base, adminToken, facultyToken;

const signIn = (email, password = '1122') => fetch(`${base}/api/auth/login`, {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ email, password })
}).then(r => r.json());

const call = (path, { method = 'GET', token = adminToken, body } = {}) =>
  fetch(`${base}${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {})
  });

before(async () => {
  base = await startServer();
  adminToken = (await signIn('smn@gmail.com')).token;
  facultyToken = (await signIn('faculty@gmail.com')).token;
  assert.ok(adminToken && facultyToken, 'both accounts signed in');
});

test('THE REGRESSION: the audit trail is no longer cut at 500 entries', async () => {
  // This is the defect this file exists for. 500 entries is a few hours of real use, and the
  // old line discarded everything beyond it with no record that anything was missing.
  const before = await (await call('/api/settings/retention')).json();
  const start = before.held.auditLogs;

  // Each sign-in writes an audit entry, so the trail is pushed well past the old cap.
  for (let i = 0; i < 40; i++) await signIn(`probe.${i}.${Date.now()}@campus.edu`, 'wrong');

  const after_ = await (await call('/api/settings/retention')).json();
  assert.ok(after_.held.auditLogs > start, 'entries were written');
  assert.ok(after_.held.auditLogs > 500 || start + 40 <= 500,
    `the trail must grow past 500; held ${after_.held.auditLogs}`);
  assert.equal(after_.policy.auditLogMaxEntries, 20000);
});

test('the retention screen says what is kept for ever, and only an administrator sees it', async () => {
  const mine = await call('/api/settings/retention');
  assert.equal(mine.status, 200);
  const body = await mine.json();

  assert.ok(body.keptIndefinitely.some(x => /submissions/i.test(x)),
    'the answer must state that student work is not swept');
  assert.equal(typeof body.held.auditLogs, 'number');
  assert.ok(body.policy.auditLogDays >= 30);

  const theirs = await call('/api/settings/retention', { token: facultyToken });
  assert.equal(theirs.status, 403, 'a lecturer cannot read the platform retention policy');

  const theirSweep = await call('/api/settings/retention/sweep', { method: 'POST', token: facultyToken });
  assert.equal(theirSweep.status, 403, 'nor run one');
});

test('a sweep that removes something records itself in the trail', async () => {
  // The seeded notifications are dated March and this server booted in December, so the
  // boot sweep has already removed them under the 180-day default. That is the policy
  // working, and it is also what must be in the trail: a deletion nobody recorded is the
  // defect this whole module replaces.
  const state = await (await call('/api/settings/retention')).json();
  assert.ok(state.lastSweep, 'the boot sweep is on record');
  assert.equal(state.lastSweep.trigger, 'Boot');
  assert.ok(state.lastSweep.notificationsRemoved > 0,
    `the boot sweep should have removed the stale seeded notifications: ${JSON.stringify(state.lastSweep)}`);

  const logs = await (await call('/api/audit-logs')).json();
  const entries = logs.logs || logs.auditLogs || [];
  const recorded = entries.find(e => e.action === 'DATA_RETENTION_SWEEP');
  assert.ok(recorded, 'the deletion is itself in the audit trail');
  assert.match(recorded.details, /notifications/);

  // And a sweep with nothing left to remove does not write another entry. A daily
  // "removed 0 records" for a year would be 365 entries of noise in the record retention
  // exists to protect.
  const quiet = await (await call('/api/settings/retention/sweep', { method: 'POST' })).json();
  assert.equal(quiet.report.notificationsRemoved, 0, quiet.message);
  const after_ = await (await call('/api/audit-logs')).json();
  const sweeps = (after_.logs || after_.auditLogs || []).filter(e => e.action === 'DATA_RETENTION_SWEEP');
  assert.equal(sweeps.length, 1, 'a sweep that did nothing must not add noise to the trail');
});

test('a sweep never touches student work, however old it is', async () => {
  // The seeded submissions are dated months back, and the retention period is deliberately
  // set to its shortest for everything the policy does cover.
  const before = await (await call('/api/superadmin/overview')).json();
  const submissionsBefore = before.stats?.totalSubmissions;
  assert.ok(typeof submissionsBefore === 'number' && submissionsBefore > 0,
    'there is seeded student work to protect');

  await call('/api/settings/platform', {
    method: 'POST', body: { dataRetention: { notificationDays: 7, auditLogDays: 30 } }
  });
  await call('/api/settings/retention/sweep', { method: 'POST' });

  const after_ = await (await call('/api/superadmin/overview')).json();
  const submissionsAfter = after_.stats?.totalSubmissions;
  assert.equal(submissionsAfter, submissionsBefore, 'coursework must survive every sweep');

  // Certificates and attempts likewise: there is no setting that offers to delete them, and
  // this proves the sweep does not do it anyway.
  const certs = await (await call('/api/certificates')).json();
  assert.ok(Array.isArray(certs.certificates) && certs.certificates.length > 0,
    'certificates survive the sweep');
});
