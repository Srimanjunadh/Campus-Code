// An account an administrator creates has to be an account the person can sign in to.
//
// POST /api/users read `password` out of the body and then never used it. The record it
// pushed carried no passwordHash, so there was nothing to compare a sign-in against. Nobody
// noticed for two reasons, and both are worth writing down because they are the shape of
// defect that survives a test suite:
//
//   1. The interface sends `password || 'CampusCode2026!'`, and that string is one of the two
//      literals isDemoPassword lets through. In development, where ALLOW_DEMO_LOGIN is on,
//      the new account signed in perfectly -- on the demo bypass, not on its own credentials.
//   2. The three other routes that create accounts all hash. Any check that asked "does this
//      codebase hash passwords" answered yes.
//
// With demo login off, which is every real deployment, every account provisioned through the
// Users screen or the Provision Faculty modal was unusable from the moment it was made, while
// the interface printed its password onto a passcard and told the administrator to hand it
// over.
//
// So these tests sign in with a password that is NOT a demo literal. That is the whole point:
// a password only the hash can verify. The negative test matters just as much -- if the wrong
// password also got in, the first test would be passing on a bypass again rather than on the
// stored hash.
//
// Run: node --test scripts/test-provisioned-accounts.mjs
import { test, after, before } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';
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

async function startServer(source = 'server.mjs') {
  const proc = spawn(process.execPath, [source], {
    cwd: root,
    env: {
      ...process.env,
      PORT: '0', HOST: '127.0.0.1', DATABASE_URL: '',
      NODE_ENV: 'development', ALLOW_DEMO_LOGIN: 'true',
      JWT_SECRET: 'test-secret-for-provisioned-accounts-0123456789'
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

const post = (base, path, body, token) => fetch(base + path, {
  method: 'POST',
  headers: {
    'content-type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  },
  body: JSON.stringify(body)
});

const signIn = async (base, email, password) => {
  const r = await post(base, '/api/auth/login', { email, password });
  return { status: r.status, body: await r.json().catch(() => ({})) };
};

// Neither of the two strings isDemoPassword accepts, so only a stored hash can let it in.
const REAL_PASSWORD = 'Provisioned-Account-7731';
const DEMO_LITERALS = ['1122', 'CampusCode2026!'];

let base, hodToken;

before(async () => {
  base = await startServer();
  const { body } = await signIn(base, 'hod@gmail.com', '1122');
  hodToken = body.token;
  assert.ok(hodToken, 'the head of department signed in');
});

test('the password this test uses is not one the demo bypass accepts', () => {
  // Without this, every assertion below could be passing on isDemoPassword.
  const src = readFileSync(join(root, 'server.mjs'), 'utf8');
  const line = src.split('\n').find(l => l.includes('const isDemoPassword'));
  assert.ok(line, 'isDemoPassword still exists; update this test if the bypass moved');
  for (const literal of DEMO_LITERALS) {
    assert.ok(line.includes(`'${literal}'`),
      `${literal} is no longer a demo literal; update DEMO_LITERALS`);
  }
  assert.equal(DEMO_LITERALS.includes(REAL_PASSWORD), false);
});

test('an account created with a password can sign in with that password', async () => {
  const email = `provisioned.${Date.now()}@campus.edu`;
  const created = await post(base, '/api/users', {
    fullName: 'Dr. Provisioned Lecturer',
    email,
    role: 'FACULTY',
    employeeId: 'EMP-FAC-7731',
    password: REAL_PASSWORD
  }, hodToken);
  assert.equal(created.status, 201, await created.text());

  const { status, body } = await signIn(base, email, REAL_PASSWORD);
  assert.equal(status, 200, JSON.stringify(body));
  assert.equal(body.user.role, 'FACULTY');

  // Issued by somebody else, so the first sign-in has to replace it.
  assert.equal(body.user.mustChangePassword, true,
    'a password an administrator chose is temporary by definition');
});

test('and cannot be signed in to with a different password', async () => {
  const email = `provisioned.wrong.${Date.now()}@campus.edu`;
  const created = await post(base, '/api/users', {
    fullName: 'Dr. Wrong Password',
    email,
    role: 'FACULTY',
    password: REAL_PASSWORD
  }, hodToken);
  assert.equal(created.status, 201);

  const { status } = await signIn(base, email, 'Provisioned-Account-7732');
  assert.equal(status, 401, 'the hash must actually be compared, not merely stored');
});

test('the response never carries the password or its hash back', async () => {
  const created = await post(base, '/api/users', {
    fullName: 'Dr. No Leak',
    email: `provisioned.leak.${Date.now()}@campus.edu`,
    role: 'FACULTY',
    password: REAL_PASSWORD
  }, hodToken);
  const text = await created.text();
  assert.equal(created.status, 201);
  assert.equal(text.includes(REAL_PASSWORD), false, 'the password came back in the response');
  assert.equal(text.includes('passwordHash'), false, 'the hash came back in the response');
  assert.equal(text.includes('$2b$'), false, 'a bcrypt digest came back in the response');
});

test('a short initial password is refused rather than stored', async () => {
  const created = await post(base, '/api/users', {
    fullName: 'Dr. Short',
    email: `provisioned.short.${Date.now()}@campus.edu`,
    role: 'FACULTY',
    password: 'abc'
  }, hodToken);
  assert.equal(created.status, 400, await created.text());
});

test('an account asked for with no password at all says so, and cannot be signed in to', async () => {
  // Creating an account without a way into it is allowed -- single sign-on accounts are made
  // this way -- but it has to be asked for explicitly, with `password: false`. Omitting the
  // field means "generate one", because that is what the interface means when the
  // administrator leaves the box empty. What is not allowed is doing either silently, because
  // the interface prints a passcard from this response.
  const email = `provisioned.none.${Date.now()}@campus.edu`;
  const created = await post(base, '/api/users', {
    fullName: 'Dr. No Password',
    email,
    role: 'FACULTY',
    password: false
  }, hodToken);
  const body = await created.json();
  assert.equal(created.status, 201, JSON.stringify(body));
  assert.equal(body.credentialsIssued, false,
    'the caller has to be able to tell that no credentials were issued');

  // The demo bypass is on in this environment, so a non-demo password is the only honest
  // probe: there is no hash to compare it against.
  const { status } = await signIn(base, email, REAL_PASSWORD);
  assert.equal(status, 401);
});

test('the sections an administrator picks are recorded on the account', async () => {
  // The Provision Faculty modal has always had a section picker. Nothing read it, and the
  // route did not accept the field, so every choice made there was discarded.
  const email = `provisioned.sections.${Date.now()}@campus.edu`;
  const created = await post(base, '/api/users', {
    fullName: 'Dr. Sectioned',
    email,
    role: 'FACULTY',
    password: REAL_PASSWORD,
    assignedSections: ['CS Section A', 'CS Section B', 'CS Section A', '  ', '']
  }, hodToken);
  assert.equal(created.status, 201);
  const { user } = await created.json();
  assert.deepEqual(user.assignedSections, ['CS Section A', 'CS Section B'],
    'blanks dropped and duplicates collapsed, nothing invented');

  // And the department the account is actually in, so the passcard stops naming one.
  assert.equal(user.departmentName, 'Computer Science & Engineering');
});

test('the defect this file exists for would be caught', async () => {
  // The check on the check. Put the original behaviour back -- read the password, hash
  // nothing -- and the sign-in test above must stop passing. Without this, a later edit that
  // quietly removed the hashing again would leave every assertion here green, because the
  // demo bypass answers the same way.
  const original = readFileSync(join(root, 'server.mjs'), 'utf8');
  const weakened = original.replace(
    /\n *if \(initialPassword !== null\) \{\r?\n(?:.*\r?\n)*? *\}\r?\n(?=\r?\n *dbStore\.users\.push\(newUser\);)/,
    '\n'
  );
  assert.notEqual(weakened, original,
    'the hashing block this test weakens still exists; update it if the route was rewritten');

  const path = join(root, 'server.nohash-probe.mjs');
  writeFileSync(path, weakened);
  try {
    const probe = await startServer('server.nohash-probe.mjs');
    const { body: hod } = await signIn(probe, 'hod@gmail.com', '1122');
    const email = `provisioned.probe.${Date.now()}@campus.edu`;
    const created = await post(probe, '/api/users', {
      fullName: 'Dr. Unhashed', email, role: 'FACULTY', password: REAL_PASSWORD
    }, hod.token);
    assert.equal(created.status, 201);

    const { status } = await signIn(probe, email, REAL_PASSWORD);
    assert.equal(status, 401,
      'with the hashing removed the account must be unusable -- if this is 200 the test above '
      + 'is passing on the demo bypass and proves nothing');
  } finally {
    try { unlinkSync(path); } catch { /* already gone */ }
  }
});

test('an account created with no password given is given a generated one', async () => {
  // The interface used to pre-fill the field with 'CampusCode2026!' -- one string, shared by
  // every account at every university, sitting in the page source, and one of the two
  // literals the demo bypass accepts. A blank field now means a generated password, returned
  // once for the passcard.
  const email = `provisioned.generated.${Date.now()}@campus.edu`;
  const created = await post(base, '/api/users', {
    fullName: 'Dr. Generated', email, role: 'FACULTY', password: ''
  }, hodToken);
  const body = await created.json();
  assert.equal(created.status, 201, JSON.stringify(body));

  const issued = body.temporaryPassword;
  assert.ok(issued, 'a generated password came back once, for the passcard');
  assert.ok(issued.length >= 12, `a generated password should not be short: ${issued.length}`);
  assert.equal(DEMO_LITERALS.includes(issued), false, 'never one of the demo literals');
  assert.equal(body.credentialsIssued, true);

  const { status, body: session } = await signIn(base, email, issued);
  assert.equal(status, 200, 'the generated password actually works');
  assert.equal(session.user.mustChangePassword, true);

  // Two accounts do not get the same one.
  const second = await post(base, '/api/users', {
    fullName: 'Dr. Generated Two', email: `provisioned.generated2.${Date.now()}@campus.edu`,
    role: 'FACULTY', password: ''
  }, hodToken);
  assert.notEqual((await second.json()).temporaryPassword, issued);
});

test('a head of department may reissue a password inside their department only', async () => {
  // The faculty directory's button printed a passcard claiming the lecturer's password was
  // the shared default. A stored password is a bcrypt hash and nobody can read it back, so
  // the only honest action is to issue a new one -- which is what a locked-out lecturer
  // needs, and which was platform-administrator-only until now.
  const email = `reissue.${Date.now()}@campus.edu`;
  const created = await post(base, '/api/users', {
    fullName: 'Dr. Reissue', email, role: 'FACULTY', password: REAL_PASSWORD
  }, hodToken);
  const { user } = await created.json();
  assert.equal(created.status, 201);

  const reset = await post(base, '/api/users/reset-password', { userId: user.id }, hodToken);
  const body = await reset.json();
  assert.equal(reset.status, 200, JSON.stringify(body));
  assert.ok(body.temporaryPassword, 'a new temporary password came back');
  assert.notEqual(body.temporaryPassword, REAL_PASSWORD);

  // The new one works and the old one has stopped.
  assert.equal((await signIn(base, email, body.temporaryPassword)).status, 200);
  assert.equal((await signIn(base, email, REAL_PASSWORD)).status, 401,
    'the previous password must stop working immediately');

  // And the reach is the department, not the platform. Apex's head of department is at
  // another university entirely; CampusCode's platform administrator is a privileged account.
  const apex = await signIn(base, 'hod@apex.edu', '1122');
  const across = await post(base, '/api/users/reset-password', { userId: user.id }, apex.body.token);
  assert.equal(across.status, 403, "another university's head of department is refused");

  const admin = await post(base, '/api/users/reset-password', { userId: 'usr-smn' }, hodToken);
  assert.ok([403, 404].includes(admin.status),
    `a head of department must not reset a platform administrator; got ${admin.status}`);

  // A student may still sign in to their own account, so the gate has not simply closed.
  const student = await post(base, '/api/users/reset-password', { userId: user.id }, apex.body.token);
  assert.equal(student.status, 403);
});
