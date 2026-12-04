// Security regression tests. Starts its own server instances, so nothing else needs to be running.
// Run: node --test scripts/test-security.mjs
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { SignJWT } from 'jose';

const OLD_HARDCODED_SECRET = 'codelab-campus-secure-jwt-secret-key-32-chars-min';
const servers = [];

// Was: take a hand-picked port, then poll it until /api/health answers. Thirty ports were
// assigned by hand across this suite and two of them collided -- but the quieter failure is
// the dangerous one. If another test's server is still bound to that port, /api/health answers
// at once and the test talks to THAT server, with that server's environment. A security test
// can then pass against an instance started with entirely different settings.
//
// PORT=0 lets the operating system pick a free one and the server prints what it bound, so the
// address can only ever be this server's.
async function startServer(_legacyPort, env) {
  const proc = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, PORT: '0', HOST: '127.0.0.1', ...env },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  servers.push(proc);
  const base = `http://127.0.0.1:${await boundPort(proc)}`;
  for (let i = 0; i < 50; i++) {
    try { await fetch(`${base}/api/health`); return base; } catch { await new Promise(r => setTimeout(r, 100)); }
  }
  throw new Error(`server at ${base} did not answer`);
}

export function boundPort(proc, timeoutMs = 30_000) {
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

  // The university, department and section are named now. They used to default to
  // 'ten-1', 'dept-cs' and CampusCode's Section A, so anybody who posted a name and a
  // password without naming an institution got an account at that one -- on a route that
  // needs no sign-in.
  const signup = {
    fullName: 'Strong Pw', rollNumber: 'SEC-T-002', email: 'strong@test.local',
    password: 'correct-horse-9',
    tenantId: 'ten-1', departmentId: 'dept-cs', className: 'CS Section A'
  };
  const vague = await call(base, '/api/auth/register-student', { method: 'POST', body: { ...signup, tenantId: undefined } });
  assert.equal(vague.status, 400, 'a signup that names no university is refused');

  const madeUpSection = await call(base, '/api/auth/register-student', { method: 'POST', body: { ...signup, className: 'Section Q' } });
  assert.equal(madeUpSection.status, 400, 'and one naming a section that does not exist');

  const ok = await call(base, '/api/auth/register-student', { method: 'POST', body: signup });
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
  // ALLOW_START_WITHOUT_DATABASE: a server with DATABASE_URL set refuses to start when the
  // database is out of reach, and this one is meant to be out of reach.
  const base = await startServer(3204, { ...DEMO, ...SECRETS, ALLOW_START_WITHOUT_DATABASE: 'true' });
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

// The two tests above prove the integrations route was fixed. These prove the guard that
// stops the next one is actually wired into json(), not merely correct in isolation --
// lib/response-guard.mjs has its own 16 tests for that, and a module that works but is
// never called is exactly the kind of thing that passes a suite and protects nothing.

// Every GET route in the server that takes no path parameter. Generated from the routes
// object rather than chosen, because a sample proves whatever the person choosing it
// already believed -- the first version of this test was eleven paths I picked, and three
// of them did not exist, so a quarter of it was asserting things about 404s.
const PARAMETERLESS_GETS = [
    '/api/admin/notifications',
    '/api/assessments',
    '/api/assessments/attempt',
    '/api/audit-logs',
    '/api/auth/me',
    '/api/auth/registration-options',
    '/api/certificates',
    '/api/classes',
    '/api/contests',
    '/api/courses',
    '/api/departments',
    '/api/documents',
    '/api/engagement/at-risk',
    '/api/engagement/leaderboard',
    '/api/engagement/me',
    '/api/faculty/analytics',
    '/api/faculty/announcements',
    '/api/faculty/assessments',
    '/api/faculty/calendar',
    '/api/faculty/certificates',
    '/api/faculty/classes',
    '/api/faculty/dashboard',
    '/api/faculty/lab-assignments',
    '/api/faculty/notifications',
    '/api/faculty/profile',
    '/api/faculty/resources',
    '/api/faculty/students',
    '/api/faculty/students/credentials',
    '/api/faculty/subjects',
    '/api/faculty/submissions',
    '/api/guardians',
    '/api/guardians/confirm',
    '/api/guardians/messages',
    '/api/guardians/run',
    '/api/health',
    '/api/hod/overview',
    '/api/integrations/config',
    '/api/integrity/similar',
    '/api/labs',
    '/api/lti/config',
    '/api/lti/jwks',
    '/api/lti/login',
    '/api/lti/registrations',
    '/api/notifications',
    '/api/placement/tracks',
    '/api/platform/health-live',
    '/api/practice/path',
    '/api/practice/topics',
    '/api/questions',
    '/api/reports/department',
    '/api/reports/export/csv',
    '/api/reports/platform',
    '/api/sandbox/status',
    '/api/settings/platform',
    '/api/sso/callback',
    '/api/sso/options',
    '/api/sso/providers',
    '/api/sso/start',
    '/api/student/labs',
    '/api/student/profile',
    '/api/student/snapshot',
    '/api/submissions',
    '/api/superadmin/overview',
    '/api/superadmin/revenue',
    '/api/tenants',
    '/api/users',
    '/api/viva'
];

test('no route hands over a password hash, whatever it was asked for', async () => {
  // Walked as a super administrator, who can see the most. The guard in json() throws in
  // development rather than stripping, so a route that leaks fails here with the path of
  // the offending field.
  const base = await startServer(3206, DEMO);
  const token = (await login(base, 'smn@gmail.com', '1122')).data.token;

  // Give the accounts real credentials before looking. Not one account in lib/seed-data.mjs
  // holds a password or a hash -- the demo sign-ins are let through by isDemoPassword, which
  // compares the string directly -- so a sweep run against the seed as it ships cannot catch
  // a credential leak, because there is no credential to leak. The first version of this test
  // did exactly that: I injected a deliberate leak into GET /api/users and the sweep passed.
  const issued = await call(base, '/api/users/reset-passwords-bulk', { method: 'POST', token });
  assert.equal(issued.status, 200, JSON.stringify(issued.data));
  assert.ok(issued.data.count > 0, 'accounts now hold a hash there is something to leak');

  let answered = 0;
  const serverErrors = [];

  for (const path of PARAMETERLESS_GETS) {
    const res = await fetch(base + path, { headers: { Authorization: `Bearer ${token}` } });
    const body = await res.text();
    if (res.status >= 500) { serverErrors.push(`${path} -> ${res.status}`); continue; }
    if (res.status !== 200) continue;
    answered++;

    for (const field of ['passwordHash', '"password"', 'password_hash', 'passwordPlain']) {
      assert.ok(!body.includes(field), `${path} must not carry ${field}`);
    }
    assert.ok(!/\$2[aby]\$\d\d\$/.test(body), `${path} must not carry a bcrypt hash`);
    assert.ok(!/postgres(ql)?:\/\/[^\s"]*:[^\s"@]+@/.test(body), `${path} must not carry a connection string`);
  }

  // Without this the test would still pass if every route started refusing the request, or
  // if the list went stale and matched nothing. It is the check on the check.
  assert.ok(answered >= 30, `only ${answered} routes answered 200; the sweep is not covering anything`);
  assert.deepEqual(serverErrors, [], 'no route answered with a server error');
});

test('registering one student still hands its one-time credential to the staff member', async () => {
  // This route had no test at all, which is how it came to be the only place in the server
  // that deliberately returns a password -- and why adding the guard could have broken it
  // silently. It is allowed by the exact path `credentials.password`; the student record
  // beside it is not.
  const base = await startServer(3207, DEMO);
  const token = (await login(base, 'hod@gmail.com', '1122')).data.token;
  assert.ok(token, 'the department head signed in');

  const { status, data } = await call(base, '/api/faculty/students/register-single', {
    method: 'POST',
    token,
    body: {
      fullName: 'Guard Test Student',
      rollNumber: 'CS2026-GUARD-1',
      email: 'guard.test.student@example.edu',
      // The class is named by id now. It used to be a free-text section name, which the
      // route resolved with a substring test that answered 'cls-1' for anything it did not
      // recognise -- so a student could be registered into a class nobody had chosen.
      classId: 'cls-1'
    }
  });

  assert.equal(status, 201, JSON.stringify(data));
  assert.ok(data.credentials, 'credentials came back');
  assert.ok(data.credentials.password, 'including the one-time password the staff member passes on');
  assert.ok(data.credentials.password.length >= 12, 'which is the generated kind, not a pattern');

  // And the account record alongside it carries neither the password nor its hash.
  assert.ok(!('password' in data.student), 'the student record has no password');
  assert.ok(!('passwordHash' in data.student), 'nor a hash');
});

// ---------------------------------------------------------------------------------------
// Tenant isolation.
//
// The test above called 'demo mode: faculty only see students from their own university'
// did not test that. It compared two list lengths with <=, so it passed if the faculty
// member saw none of the other university's students and equally if they saw all of them,
// and both accounts it signed in as belonged to the same university anyway, so no request
// in it ever crossed a tenant boundary.
//
// It could not be fixed in place, because lib/seed-data.mjs had one solitary faculty member
// in tenant ten-2 and no students at all -- there was no second university to cross into.
// Apex Institute of Technology now has a head of department, two faculty and six students
// of its own, and these tests sign in as Apex staff and assert that nothing belonging to
// CampusCode University comes back from anywhere.

// Matched on a word boundary, not as a substring. The first version of this list used
// String.includes, which reported `usr-faculty` against `usr-faculty3` -- an Apex faculty
// member, correctly returned to Apex staff -- and so accused routes that were filtering
// properly. I nearly reported fifteen cross-tenant breaches on the strength of it.
//
// The marker list holds only letters, digits, hyphens, spaces, dots and an @, so the only
// character needing an escape is the dot; nothing here needs a general regex escaper.
const CAMPUSCODE_MARKERS = [
  'usr-hod', 'usr-faculty', 'dept-cs', 'dept-ds', 'dept-it', 'cls-1', 'crs-1',
  'hod@gmail.com', 'faculty@gmail.com', 'campuscode.edu',
  'CampusCode University', 'Dr. Ravi Kumar'
];

const MARKER_PATTERNS = CAMPUSCODE_MARKERS.map(marker => ({
  marker,
  // A hyphen counts as part of an identifier here, so usr-faculty does not match
  // usr-faculty3 and dept-cs does not match dept-cse.
  re: new RegExp('(?<![\\w-])' + marker.replace(/\./g, '\\.') + '(?![\\w-])')
}));

// Roll numbers of the CampusCode cohort: CS2026-001 and the like. Apex's are AIT2026-.
const FOREIGN_ROLL = /\bCS2026-\d+/;

// The one route that must answer without a session, because a student registering has
// no session yet. Listing universities by name is its entire purpose, so the sweeps
// skip it and the test below holds it to a tighter rule instead.
const SIGNUP_ROUTE = '/api/auth/registration-options';

function findForeignMarkers(body) {
  const found = MARKER_PATTERNS.filter(({ re }) => re.test(body)).map(({ marker }) => marker);
  const roll = FOREIGN_ROLL.exec(body);
  if (roll) found.push(roll[0]);
  return found;
}

test('a head of department at one university sees nothing from another', async () => {
  const base = await startServer(3208, DEMO);
  const apex = await login(base, 'hod@apex.edu', '1122');
  assert.equal(apex.status, 200, JSON.stringify(apex.data));
  const token = apex.data.token;

  // Proof the account is who we think, and in the tenant we think.
  const me = await call(base, '/api/auth/me', { token });
  assert.equal(me.data.user.role, 'HOD');
  assert.equal(me.data.user.tenantId ?? me.data.user.tenant_id, 'ten-2');

  const breaches = [];
  let answered = 0;

  for (const path of PARAMETERLESS_GETS) {
    if (path === SIGNUP_ROUTE) continue;   // see the test below: names are its whole purpose
    const res = await fetch(base + path, { headers: { Authorization: `Bearer ${token}` } });
    if (res.status !== 200) continue;
    answered++;
    const found = findForeignMarkers(await res.text());
    if (found.length) breaches.push(`${path} -> ${found.join(', ')}`);
  }

  assert.ok(answered >= 20, `only ${answered} routes answered for an Apex head of department`);
  assert.deepEqual(breaches, [], 'no route may hand over another university\'s records');
});

test('a faculty member at one university sees nothing from another', async () => {
  const base = await startServer(3209, DEMO);
  const token = (await login(base, 'arjun.nair@apex.edu', '1122')).data.token;
  assert.ok(token, 'the Apex faculty member signed in');

  const breaches = [];
  let answered = 0;
  for (const path of PARAMETERLESS_GETS) {
    if (path === SIGNUP_ROUTE) continue;   // see the test below: names are its whole purpose
    const res = await fetch(base + path, { headers: { Authorization: `Bearer ${token}` } });
    if (res.status !== 200) continue;
    answered++;
    const found = findForeignMarkers(await res.text());
    if (found.length) breaches.push(`${path} -> ${found.join(', ')}`);
  }

  assert.ok(answered >= 15, `only ${answered} routes answered for an Apex faculty member`);
  assert.deepEqual(breaches, [], 'no route may hand over another university\'s records');
});

test('a student at one university sees nothing from another', async () => {
  const base = await startServer(3210, DEMO);
  const token = (await login(base, 'AIT2026-001', '1122')).data.token;
  assert.ok(token, 'the Apex student signed in by roll number');

  const breaches = [];
  let answered = 0;
  for (const path of PARAMETERLESS_GETS) {
    if (path === SIGNUP_ROUTE) continue;   // see the test below: names are its whole purpose
    const res = await fetch(base + path, { headers: { Authorization: `Bearer ${token}` } });
    if (res.status !== 200) continue;
    answered++;
    const found = findForeignMarkers(await res.text());
    if (found.length) breaches.push(`${path} -> ${found.join(', ')}`);
  }

  assert.ok(answered >= 8, `only ${answered} routes answered for an Apex student`);
  assert.deepEqual(breaches, [], 'no route may hand over another university\'s records');
});

test('signup lists universities, and nothing else about them, until one is chosen', async () => {
  // This route used to return every active university, every department and every class on
  // the platform to any anonymous caller. A competitor could enumerate each customer's
  // internal structure, and the signup form's own department list offered every other
  // university's departments alongside the right ones.
  const base = await startServer(3211, DEMO);

  const anon = await fetch(`${base}${SIGNUP_ROUTE}`);
  assert.equal(anon.status, 200, 'it must answer without a session');
  const first = await anon.json();

  assert.ok(first.universities.length >= 2, 'the chooser needs the universities');
  assert.deepEqual(first.departments, [], 'but not their departments');
  assert.deepEqual(first.classes, [], 'nor their class sections');

  // Asking about one university returns that one's structure and no other's.
  const apex = first.universities.find(u => u.name.includes('Apex'));
  assert.ok(apex, 'Apex is listed');

  const scoped = await (await fetch(`${base}${SIGNUP_ROUTE}?tenantId=${apex.id}`)).json();
  assert.ok(scoped.departments.length >= 1, 'Apex has departments');
  assert.ok(
    scoped.departments.every(d => d.tenantId === apex.id),
    'every department returned belongs to the university asked about'
  );
  assert.ok(
    scoped.classes.every(c => c.tenantId === apex.id),
    'and every class section does too'
  );
  assert.ok(
    !JSON.stringify(scoped.departments.concat(scoped.classes)).includes('dept-cs'),
    'no department of another university comes back'
  );

  // An id that is not a university is refused rather than answered with the first one.
  const bogus = await fetch(`${base}${SIGNUP_ROUTE}?tenantId=ten-does-not-exist`);
  assert.equal(bogus.status, 404);
});
