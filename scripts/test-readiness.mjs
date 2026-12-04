// "Ready for lab day?" checks.
// Run: node --test scripts/test-readiness.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readinessChecks } from '../lib/readiness.mjs';

const good = {
  experiments: 10, keysReady: 10, students: 60, firstPassword: 0,
  runner: { ok: true, backend: 'piston', sandboxed: true, timeMs: 80 }, runnerCount: 2, runnerNames: ['piston', 'piston-backup'],
  publicRunner: false, judge0: { configured: true, reachable: true, version: '1.13.1', workers: 8, queued: 0 }, aiReady: true, persistent: true, nextSession: '5 Dec 2026, 10:00 am', upcomingExams: []
};

test('a lab with everything in place is ready', () => {
  const r = readinessChecks(good);
  assert.equal(r.ready, true);
  assert.ok(r.checks.every(c => c.level === 'ok'));
});

test('anything that stops students working fails; risks only warn; each says how to fix it', () => {
  const r = readinessChecks({ ...good, keysReady: 7, runner: { ok: false, error: 'connection refused' }, persistent: false, firstPassword: 12, runnerCount: 1, runnerNames: ['judge0-hosted'], publicRunner: true, upcomingExams: [{ kind: 'EXTERNAL', startsAt: '20 Dec', examiners: 0 }] });
  assert.equal(r.ready, false);
  const by = level => r.checks.filter(c => c.level === level).map(c => c.title);
  assert.deepEqual(by('fail'), ['Test cases ready for 7 of 10 experiments', 'Code runner is not working', 'Work is only kept in memory']);
  assert.deepEqual(by('warn').length, 4);
  assert.ok(r.checks.filter(c => c.level !== 'ok').every(c => c.fix));
});

test('Judge0 is checked on its own: missing, down or without workers warns, and each says how to fix it', () => {
  const title = judge0 => readinessChecks({ ...good, judge0 }).checks.find(c => /Judge0/.test(c.title));
  assert.equal(title(good.judge0).level, 'ok');
  assert.equal(title(good.judge0).title, 'Judge0 is answering (v1.13.1, 8 workers)');
  for (const judge0 of [{ configured: false }, { configured: true, reachable: false, error: 'ECONNREFUSED' }, { configured: true, reachable: true, workers: 0 }]) {
    const c = title(judge0);
    assert.equal(c.level, 'warn', JSON.stringify(judge0));
    assert.ok(c.fix);
  }
  assert.equal(readinessChecks({ ...good, judge0: { configured: false } }).ready, true, 'a working backup still lets the lab run');
});

import { spawn } from 'node:child_process';
import http from 'node:http';
import { after } from 'node:test';
const cleanup = [];
after(() => cleanup.forEach(f => f()));

test('the readiness route runs real code through the runner and reports a fallback to the backup', async () => {
  // The main Piston server is down; the backup answers.
  const backup = http.createServer(async (req, res) => {
    for await (const _ of req);
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ run: { stdout: '42\n', stderr: '', code: 0 }, compile: { code: 0 } }));
  });
  await new Promise(r => backup.listen(0, '127.0.0.1', r));
  cleanup.push(() => backup.close());
  const proc = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, PORT: '3254', HOST: '127.0.0.1', DATABASE_URL: '', NODE_ENV: 'development', JWT_SECRET: 'test-secret-for-readiness-0123456789', ALLOW_DEMO_LOGIN: 'true', ALLOW_LOCAL_CODE_EXECUTION: 'false', GROQ_API_KEY: '', OCR_API_KEY: '', JUDGE0_URL: '', PISTON_URL: 'http://127.0.0.1:9', PISTON_BACKUP_URL: `http://127.0.0.1:${backup.address().port}` },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  cleanup.push(() => proc.kill());
  const base = 'http://127.0.0.1:3254';
  for (let i = 0; i < 50; i++) { try { await fetch(`${base}/api/health`); break; } catch { await new Promise(r => setTimeout(r, 200)); } }
  const login = async email => (await (await fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: '1122' }) })).json()).token;
  const get = async (token) => { const r = await fetch(`${base}/api/faculty/labs/lab-1/readiness`, { headers: { Authorization: `Bearer ${token}` } }); return { status: r.status, data: await r.json() }; };
  assert.equal((await get(await login('student@gmail.com'))).status, 403);
  const r = await get(await login('faculty@gmail.com'));
  assert.equal(r.status, 200);
  const titles = r.data.checks.map(c => c.title);
  assert.ok(titles.some(t => /^Code runner works \(piston-backup/.test(t)), titles.join(' | '));
  assert.ok(titles.includes('Backup code runner ready (piston, piston-backup)'));
  assert.ok(titles.includes('Work is only kept in memory'));
  assert.ok(titles.includes('Judge0 is not set up'));
  assert.equal(r.data.ready, false);
});

test('the readiness route asks the Judge0 server whether it is up and how many workers it has', async () => {
  const seen = [];
  const judge0 = http.createServer(async (req, res) => {
    for await (const _ of req);
    seen.push({ url: req.url, token: req.headers['x-auth-token'] });
    res.setHeader('content-type', 'application/json');
    if (req.url === '/about') return res.end(JSON.stringify({ version: '1.13.1' }));
    if (req.url === '/workers') return res.end(JSON.stringify([{ queue: 'judge0', size: 2, available: 6, idle: 4, working: 2 }]));
    if (req.method === 'POST') return res.end(JSON.stringify([{ token: 't1' }]));
    res.end(JSON.stringify({ submissions: [{ token: 't1', stdout: Buffer.from('42\n').toString('base64'), status: { id: 3, description: 'Accepted' }, time: '0.01' }] }));
  });
  await new Promise(r => judge0.listen(0, '127.0.0.1', r));
  cleanup.push(() => judge0.close());
  const proc = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, PORT: '3255', HOST: '127.0.0.1', DATABASE_URL: '', NODE_ENV: 'development', JWT_SECRET: 'test-secret-for-readiness-0123456789', ALLOW_DEMO_LOGIN: 'true', ALLOW_LOCAL_CODE_EXECUTION: 'false', GROQ_API_KEY: '', OCR_API_KEY: '', PISTON_URL: '', PISTON_BACKUP_URL: '', ONECOMPILER_API_KEY: '', JUDGE0_URL: `http://127.0.0.1:${judge0.address().port}`, JUDGE0_AUTH_TOKEN: 'judge0-token-for-tests-0123' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  cleanup.push(() => proc.kill());
  const base = 'http://127.0.0.1:3255';
  for (let i = 0; i < 50; i++) { try { await fetch(`${base}/api/health`); break; } catch { await new Promise(r => setTimeout(r, 200)); } }
  const token = (await (await fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'faculty@gmail.com', password: '1122' }) })).json()).token;
  const r = await (await fetch(`${base}/api/faculty/labs/lab-1/readiness`, { headers: { Authorization: `Bearer ${token}` } })).json();
  const titles = r.checks.map(c => c.title);
  assert.ok(titles.some(t => /^Code runner works \(judge0-self-hosted/.test(t)), titles.join(' | '));
  assert.ok(titles.includes('Judge0 is answering (v1.13.1, 6 workers); 2 runs queued'), titles.join(' | '));
  assert.ok(seen.every(s => s.token === 'judge0-token-for-tests-0123'), 'every call carries the token');
  assert.ok(!JSON.stringify(r).includes('judge0-token-for-tests-0123'), 'the token is never returned');
});

test('a hosted Judge0 on RapidAPI is reported as such, not as "not set up"', () => {
  const up = readinessChecks({ ...good, judge0: { configured: true, hosted: 'rapidapi', reachable: true, version: '1.13.1' } });
  assert.ok(up.checks.some(c => c.level === 'ok' && /Hosted Judge0 \(RapidAPI\) is answering/.test(c.title)));
  const down = readinessChecks({ ...good, judge0: { configured: true, hosted: 'rapidapi', reachable: false, error: 'refused' } });
  const c = down.checks.find(c => /RapidAPI/.test(c.title));
  assert.equal(c.level, 'warn');
  assert.match(c.fix, /JUDGE0_API_KEY/);
});
