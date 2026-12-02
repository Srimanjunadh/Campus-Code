// Security regression tests. Starts its own server instances, so nothing else needs to be running.
// Run: node --test scripts/test-security.mjs
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { SignJWT } from 'jose';

const OLD_HARDCODED_SECRET = 'codelab-campus-secure-jwt-secret-key-32-chars-min';
const servers = [];

async function startServer(port, env) {
  const proc = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', ...env },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  servers.push(proc);
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 50; i++) {
    try { await fetch(`${base}/api/health`); return base; } catch { await new Promise(r => setTimeout(r, 200)); }
  }
  throw new Error(`server on ${port} did not start`);
}

async function call(base, path, { method = 'GET', body, token, ip } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(base + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

const login = (base, email, password) => call(base, '/api/auth/login', { method: 'POST', body: { email, password } });

after(() => servers.forEach(p => p.kill()));

const SECURE = { DATABASE_URL: '', NODE_ENV: 'development', JWT_SECRET: 'test-secret-for-security-suite-0123456789', ALLOW_DEMO_LOGIN: 'false', ALLOW_LOCAL_CODE_EXECUTION: 'false' };
const DEMO = { ...SECURE, ALLOW_DEMO_LOGIN: 'true' };

test('shared demo passwords are rejected by default', async () => {
  const base = await startServer(3191, SECURE);
  for (const pw of ['1122', 'CampusCode2026!']) {
    const r = await login(base, 'smn@gmail.com', pw);
    assert.equal(r.status, 401, `password ${pw} should not sign in`);
  }
});

test('tokens signed with the old hard-coded secret are rejected', async () => {
  const base = await startServer(3192, SECURE);
  const forged = await new SignJWT({ sub: 'usr-super', role: 'SUPER_ADMIN' })
    .setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime('1h')
    .sign(new TextEncoder().encode(OLD_HARDCODED_SECRET));
  const r = await call(base, '/api/auth/me', { token: forged });
  assert.ok(r.status === 401 || r.status === 403, `forged token got ${r.status}`);
});

test('student signup needs 8+ character passwords, and students cannot see credentials or reset passwords', async () => {
  const base = await startServer(3193, SECURE);
  const weak = await call(base, '/api/auth/register-student', { method: 'POST', body: { fullName: 'Weak Pw', rollNumber: 'SEC-T-001', email: 'weak@test.local', password: 'abcd' } });
  assert.equal(weak.status, 400);

  const ok = await call(base, '/api/auth/register-student', { method: 'POST', body: { fullName: 'Strong Pw', rollNumber: 'SEC-T-002', email: 'strong@test.local', password: 'correct-horse-9' } });
  assert.ok(ok.status === 200 || ok.status === 201, `signup failed: ${ok.status} ${JSON.stringify(ok.data)}`);

  const signedIn = await login(base, 'strong@test.local', 'correct-horse-9');
  assert.equal(signedIn.status, 200);
  const token = signedIn.data.token;

  assert.equal((await call(base, '/api/faculty/students/credentials', { token })).status, 403);
  assert.equal((await call(base, '/api/users/reset-password', { method: 'POST', token, body: { userId: 'anything' } })).status, 403);
});

test('repeated failed sign-ins are rate limited', async () => {
  const base = await startServer(3194, SECURE);
  let last;
  for (let i = 0; i < 11; i++) last = await login(base, 'nobody@test.local', 'wrong-password');
  assert.equal(last.status, 429);
});

test('production refuses to start without JWT_SECRET', async () => {
  const proc = spawn(process.execPath, ['server.mjs'], { env: { ...process.env, PORT: '3195', NODE_ENV: 'production', JWT_SECRET: '' }, stdio: 'ignore' });
  const code = await new Promise(r => proc.on('exit', r));
  assert.notEqual(code, 0);
});

test('demo mode: password reset issues a random temporary password that works', async () => {
  const base = await startServer(3196, DEMO);
  const admin = await login(base, 'smn@gmail.com', '1122');
  assert.equal(admin.status, 200, 'demo login should work when ALLOW_DEMO_LOGIN=true');

  const users = await call(base, '/api/users', { token: admin.data.token });
  const list = users.data.users || users.data;
  const target = list.find(u => (u.email || '').toLowerCase() === 'faculty@gmail.com');
  assert.ok(target, 'faculty demo user exists');

  const reset = await call(base, '/api/users/reset-password', { method: 'POST', token: admin.data.token, body: { userId: target.id } });
  assert.equal(reset.status, 200);
  assert.ok(reset.data.temporaryPassword && reset.data.temporaryPassword !== '1122');
  assert.equal((await login(base, 'faculty@gmail.com', reset.data.temporaryPassword)).status, 200);
});

test('demo mode: faculty only see students from their own university', async () => {
  const base = await startServer(3197, DEMO);
  const admin = await login(base, 'smn@gmail.com', '1122');
  const faculty = await login(base, 'faculty@gmail.com', '1122');
  const all = await call(base, '/api/faculty/students/credentials', { token: admin.data.token });
  const own = await call(base, '/api/faculty/students/credentials', { token: faculty.data.token });
  assert.equal(own.status, 200);
  assert.ok(own.data.students.length <= all.data.students.length);
  assert.ok(own.data.students.every(s => s.password !== 'CampusCode2026!'), 'no fabricated default passwords');
});

test('seeded accounts can be given a password of their own, and must change it once', async () => {
  // Demo login is on only so the super administrator can sign in without a password here.
  const base = await startServer(3198, DEMO);
  const admin = await login(base, 'smn@gmail.com', '1122');
  assert.equal(admin.status, 200);

  const issued = await call(base, '/api/users/reset-passwords-bulk', { method: 'POST', body: {}, token: admin.data.token });
  assert.equal(issued.status, 200);
  assert.ok(issued.data.count > 0, 'seeded accounts have no password of their own, so some are issued');
  const one = issued.data.issued.find(u => u.role === 'STUDENT');
  assert.ok(one, 'at least one student is covered');

  // A second run finds nothing left to do.
  const again = await call(base, '/api/users/reset-passwords-bulk', { method: 'POST', body: {}, token: admin.data.token });
  assert.equal(again.data.count, 0);

  // The temporary password signs in and says a change is owed.
  const first = await login(base, one.email, one.temporaryPassword);
  assert.equal(first.status, 200);
  assert.equal(first.data.user.mustChangePassword, true);

  // While a change is owed, no current password is asked for; a short one is still refused.
  const short = await call(base, '/api/auth/change-password', { method: 'POST', body: { newPassword: 'short' }, token: first.data.token });
  assert.equal(short.status, 400);
  const changed = await call(base, '/api/auth/change-password', { method: 'POST', body: { newPassword: 'ChosenByTheStudent2026!' }, token: first.data.token });
  assert.equal(changed.status, 200);

  // The temporary password is spent, the chosen one works, and the flag is gone.
  assert.equal((await login(base, one.email, one.temporaryPassword)).status, 401);
  const second = await login(base, one.email, 'ChosenByTheStudent2026!');
  assert.equal(second.status, 200);
  assert.equal(second.data.user.mustChangePassword, false);

  // Once a password is set, changing it needs the current one.
  const noProof = await call(base, '/api/auth/change-password', { method: 'POST', body: { currentPassword: 'wrong-one', newPassword: 'AnotherChoice2026!' }, token: second.data.token });
  assert.equal(noProof.status, 401);
});

test('only a super administrator can issue passwords in bulk', async () => {
  const base = await startServer(3199, DEMO);
  const student = await login(base, 'student@gmail.com', '1122');
  assert.equal(student.status, 200);
  const r = await call(base, '/api/users/reset-passwords-bulk', { method: 'POST', body: {}, token: student.data.token });
  assert.ok(r.status === 401 || r.status === 403, `a student should not be able to issue passwords, got ${r.status}`);
});

test('changing a password needs a session', async () => {
  const base = await startServer(3200, DEMO);
  const r = await call(base, '/api/auth/change-password', { method: 'POST', body: { newPassword: 'NoSessionHere2026!' } });
  assert.equal(r.status, 401);
});

test('an unknown question or assessment is refused instead of graded against another', async () => {
  const base = await startServer(3201, DEMO);
  const student = await login(base, 'student@gmail.com', '1122');
  assert.equal(student.status, 200);
  const token = student.data.token;

  const made_up = await call(base, '/api/compiler/evaluate', { method: 'POST', token, body: { questionId: 'q-does-not-exist', code: 'print(1)' } });
  assert.equal(made_up.status, 404, 'it used to fall back to the first question in the list');

  const noExam = await call(base, '/api/assessments/submit', { method: 'POST', token, body: { assessmentId: 'asm-does-not-exist', questionId: 'q-1', sourceCode: 'print(1)' } });
  assert.equal(noExam.status, 404);
  assert.match(noExam.data.error, /Assessment not found/);
});

test('a marker cannot put a score above what the question is worth', async () => {
  const base = await startServer(3202, DEMO);
  const faculty = await login(base, 'faculty@gmail.com', '1122');
  assert.equal(faculty.status, 200);

  const list = await call(base, '/api/submissions', { token: faculty.data.token });
  const one = (list.data.submissions || []).find(s => Number.isFinite(s.maxScore) && s.maxScore > 0);
  assert.ok(one, 'the seed data has a submission with a maximum score');

  const over = await call(base, '/api/submissions/evaluate', { method: 'POST', token: faculty.data.token, body: { id: one.id, score: 9999 } });
  assert.equal(over.status, 200);
  assert.equal(over.data.submission.score, one.maxScore, 'the score is held at the ceiling');

  const under = await call(base, '/api/submissions/evaluate', { method: 'POST', token: faculty.data.token, body: { id: one.id, score: -40 } });
  assert.equal(under.data.submission.score, 0, 'and never goes below zero');

  const words = await call(base, '/api/submissions/evaluate', { method: 'POST', token: faculty.data.token, body: { id: one.id, score: 'top marks' } });
  assert.equal(words.status, 400);
});

test('a certificate reflects the work done, not a fixed distinction', async () => {
  const base = await startServer(3203, DEMO);
  const student = await login(base, 'student@gmail.com', '1122');
  const token = student.data.token;

  const first = await call(base, '/api/certificates/generate', { method: 'POST', token, body: { courseId: 'crs-1' } });
  if (first.status === 201) {
    assert.notEqual(first.data.certificate.grade, 'Distinction (94%)', 'the grade used to be this for everyone');
    assert.equal(typeof first.data.certificate.completionScorePct, 'number');
    // Asking again gives the same certificate rather than minting another.
    const again = await call(base, '/api/certificates/generate', { method: 'POST', token, body: { courseId: 'crs-1' } });
    assert.equal(again.status, 200);
    assert.equal(again.data.certificate.certificateId, first.data.certificate.certificateId);
  } else if (first.status === 200) {
    // The seed data already holds one for this course, so it is handed back rather than
    // a second one being minted.
    assert.ok(first.data.certificate, 'the certificate already on file comes back');
    assert.match(first.data.message, /already been issued/);
  } else {
    assert.equal(first.status, 403, `issued, already held, or refused with a reason, got ${first.status}`);
    assert.ok(first.data.error, 'the refusal says why');
    assert.equal(first.data.eligible, false);
  }

  const madeUp = await call(base, '/api/certificates/generate', { method: 'POST', token, body: { courseId: 'crs-nope' } });
  assert.equal(madeUp.status, 404);
});

// The integrations screen masked each key and then sent the object it came from alongside
// the mask, so the real Groq key, the real compiler key and the whole DATABASE_URL -- with
// its password -- all reached the browser next to their own asterisks. Nothing in this suite
// caught it, because every test here asked whether a request was allowed and none asked what
// came back in the body. These do.
const SECRETS = {
  GROQ_API_KEY: 'gsk_sentinel_groq_must_never_be_served_0001',
  ONECOMPILER_API_KEY: 'oc_sentinel_compiler_must_never_be_served_0002',
  DATABASE_URL: 'postgresql://sentinel_user:sentinel_password_0003@sentinel.host.example:5432/sentineldb'
};

test('the integrations screen is never sent a secret, only a mask of one', async () => {
  // DATABASE_URL is set here on purpose: this is the one test that wants a connection string
  // present, to prove it does not come back out. The pool will fail to reach that host, which
  // is fine -- the route reports STANDALONE_FALLBACK and still must not leak the string.
  const base = await startServer(3204, { ...DEMO, ...SECRETS });
  const token = (await login(base, 'smn@gmail.com', '1122')).data.token;
  assert.ok(token, 'super admin signed in');

  const { status, data } = await call(base, '/api/integrations/config', { token });
  assert.equal(status, 200);

  const body = JSON.stringify(data);
  for (const [name, secret] of Object.entries(SECRETS)) {
    assert.ok(!body.includes(secret), `${name} must not appear in the response`);
  }
  // The password alone, in case a URL is ever taken apart and partly re-serialised.
  assert.ok(!body.includes('sentinel_password_0003'), 'the database password must not appear');
  // And no field named like a secret, however it is filled.
  assert.ok(!('apiKey' in data.groq), 'no apiKey field on groq');
  assert.ok(!('apiKey' in data.compiler), 'no apiKey field on compiler');
  assert.ok(!('url' in data.database), 'no url field on database');

  // What it may show: enough of the key to recognise, and the host without credentials.
  assert.match(data.groq.apiKeyMasked, /^gsk_•{8}0001$/, 'four either side, the rest hidden');
  assert.equal(data.groq.configured, true);
  assert.equal(data.database.target, 'sentinel.host.example:5432/sentineldb');
});

test('integrations status and usage are measured, not asserted', async () => {
  // Without a key, the status said ACTIVE and the screen drew it in green. The quota gauge
  // read 1,420,800 of 5,000,000 tokens -- 28% -- off a figure that was typed into the seed
  // data once and never counted.
  const base = await startServer(3205, { ...DEMO, GROQ_API_KEY: '', ONECOMPILER_API_KEY: '' });
  const token = (await login(base, 'smn@gmail.com', '1122')).data.token;

  const { data } = await call(base, '/api/integrations/config', { token });
  assert.equal(data.groq.status, 'NOT_CONFIGURED', 'a service with no key is not ACTIVE');
  assert.equal(data.groq.configured, false);
  assert.equal(data.groq.apiKeyMasked, '', 'nothing to mask');
  assert.equal(data.compiler.status, 'NOT_CONFIGURED');

  assert.equal(data.groq.usedTokensThisMonth, null,
    'nothing has recorded a token count, so the answer is "not measured", not a number');

  // No connection string, so there is no host to name -- and it must not fall back to the
  // Supabase address that used to be hard-coded into the masked URL.
  assert.equal(data.database.target, null);
  assert.equal(data.database.status, 'STANDALONE_FALLBACK');
});
