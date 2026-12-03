// Two-factor sign-in, end to end, including the ways it could be bypassed.
//
// scripts/test-totp.mjs proves the code generation agrees with RFC 6238, which is the part
// that is easy to get subtly and invisibly wrong. This file is about the flow around it, and
// most of it is adversarial, because that is where the real risk is: a second factor that can
// be stepped around is worse than none, since the person believes they have it.
//
// The one that matters most is the challenge token. Signing in with a correct password now
// returns a short-lived token saying "this person's password was right" -- and if that token
// also worked as a session, the whole feature would be theatre: present the password, take
// the challenge, and call every route with it. profile() refuses any token carrying a
// `purpose` claim, and the test below proves that by trying it.
//
// Run: node --test scripts/test-mfa.mjs
import { test, after, before } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { totpCode } from '../lib/totp.mjs';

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
      JWT_SECRET: 'test-secret-for-mfa-0123456789'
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

const call = (path, { method = 'GET', token, body } = {}) => fetch(base + path, {
  method,
  headers: {
    'content-type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  },
  body: body === undefined ? undefined : JSON.stringify(body)
});

const signIn = async (email, password) => {
  const res = await call('/api/auth/login', { method: 'POST', body: { email, password } });
  return { status: res.status, body: await res.json().catch(() => ({})) };
};

/** A fresh account with a password this test knows, and two-factor turned on for it. */
async function enrolledAccount(label) {
  const email = `mfa.${label}.${Date.now()}.${Math.random().toString(36).slice(2, 7)}@campus.edu`;
  const password = 'Mfa-Probe-Password-1';

  const made = await call('/api/users', {
    method: 'POST', token: adminToken,
    body: {
      fullName: `MFA Probe ${label}`, email, role: 'FACULTY', password,
      tenantId: 'ten-1', departmentId: 'dept-cs'
    }
  });
  assert.equal(made.status, 201, await made.text());

  const { body: session } = await signIn(email, password);
  assert.ok(session.token, 'the new account signed in before enrolling');

  const begun = await call('/api/auth/mfa/begin', { method: 'POST', token: session.token });
  const enrolment = await begun.json();
  assert.equal(begun.status, 200, JSON.stringify(enrolment));

  const confirmed = await call('/api/auth/mfa/confirm', {
    method: 'POST', token: session.token, body: { code: totpCode(enrolment.secret) }
  });
  const result = await confirmed.json();
  assert.equal(confirmed.status, 200, JSON.stringify(result));

  return { email, password, secret: enrolment.secret, recoveryCodes: result.recoveryCodes, enrolment };
}

before(async () => {
  base = await startServer();
  adminToken = (await signIn('smn@gmail.com', '1122')).body.token;
  assert.ok(adminToken, 'the platform administrator signed in');
});

test('an account with no second factor signs in exactly as before', async () => {
  // The feature is opt-in. Nobody who has not turned it on may notice any difference, or
  // turning it on at all becomes a migration rather than a choice.
  const { status, body } = await signIn('faculty@gmail.com', '1122');
  assert.equal(status, 200);
  assert.ok(body.token, 'a session token straight away');
  assert.equal(body.mfaRequired, undefined);
  assert.equal(body.user.mfaEnabled, false);
});

test('enrolment hands over a secret and a QR code, and changes nothing until confirmed', async () => {
  const email = `mfa.pending.${Date.now()}@campus.edu`;
  const password = 'Mfa-Probe-Password-1';
  await call('/api/users', {
    method: 'POST', token: adminToken,
    body: { fullName: 'MFA Pending', email, role: 'FACULTY', password, tenantId: 'ten-1', departmentId: 'dept-cs' }
  });
  const token = (await signIn(email, password)).body.token;

  const begun = await call('/api/auth/mfa/begin', { method: 'POST', token });
  const enrolment = await begun.json();
  assert.equal(begun.status, 200);
  assert.match(enrolment.secret, /^[A-Z2-7]{32}$/);
  assert.match(enrolment.otpauthUrl, /^otpauth:\/\/totp\//);
  assert.match(enrolment.qrCodeDataUrl, /^data:image\/png;base64,/);

  // Scanning the QR and then losing the phone must not lock somebody out of their own
  // account, so an unconfirmed enrolment is not in force.
  const still = await signIn(email, password);
  assert.ok(still.body.token, 'the password alone still signs in while setup is unfinished');
  assert.equal(still.body.mfaRequired, undefined);

  const status = await (await call('/api/auth/mfa', { token })).json();
  assert.equal(status.enabled, false);
  assert.equal(status.enrolmentInProgress, true);
});

test('a wrong code does not turn it on', async () => {
  const email = `mfa.wrongconfirm.${Date.now()}@campus.edu`;
  const password = 'Mfa-Probe-Password-1';
  await call('/api/users', {
    method: 'POST', token: adminToken,
    body: { fullName: 'MFA Wrong', email, role: 'FACULTY', password, tenantId: 'ten-1', departmentId: 'dept-cs' }
  });
  const token = (await signIn(email, password)).body.token;
  await call('/api/auth/mfa/begin', { method: 'POST', token });

  const refused = await call('/api/auth/mfa/confirm', { method: 'POST', token, body: { code: '000000' } });
  assert.equal(refused.status, 400);

  const status = await (await call('/api/auth/mfa', { token })).json();
  assert.equal(status.enabled, false, 'an unproven secret is never put in force');
});

test('once on, the password alone is not enough, and the code finishes the job', async () => {
  const account = await enrolledAccount('happy');

  const first = await signIn(account.email, account.password);
  assert.equal(first.status, 200);
  assert.equal(first.body.mfaRequired, true);
  assert.ok(first.body.challenge, 'a challenge came back');
  assert.equal(first.body.token, undefined, 'and no session token');

  const second = await call('/api/auth/login/mfa', {
    method: 'POST',
    body: { challenge: first.body.challenge, code: totpCode(account.secret) }
  });
  const session = await second.json();
  assert.equal(second.status, 200, JSON.stringify(session));
  assert.ok(session.token, 'now a session token');
  assert.equal(session.via, 'AUTHENTICATOR');
  assert.equal(session.user.mfaEnabled, true);

  // And it is a real session.
  const me = await call('/api/auth/me', { token: session.token });
  assert.equal(me.status, 200);
});

test('THE BYPASS: the challenge token is not a session token', async () => {
  // If this fails, the feature is decoration. Somebody who knows the password takes the
  // challenge and uses it as a bearer token, and the second factor is never asked for.
  const account = await enrolledAccount('bypass');
  const { body } = await signIn(account.email, account.password);
  assert.ok(body.challenge);

  for (const path of ['/api/auth/me', '/api/faculty/subjects', '/api/courses', '/api/classes']) {
    const res = await call(path, { token: body.challenge });
    // 401 or 403: a route whose guard checks the role answers 403 when profile() gives it
    // nobody. Either way the token opened nothing, which is the whole claim here.
    assert.ok([401, 403].includes(res.status),
      `the challenge token must not open ${path}; it answered ${res.status}`);
  }

  // Nor may it be used to turn the second factor off, or to start a new enrolment.
  const off = await call('/api/auth/mfa/disable', { method: 'POST', token: body.challenge, body: { code: '000000' } });
  assert.equal(off.status, 401);
  const again = await call('/api/auth/mfa/begin', { method: 'POST', token: body.challenge });
  assert.equal(again.status, 401);
});

test('a wrong code at the second step does not sign anybody in', async () => {
  const account = await enrolledAccount('wrongcode');
  const { body } = await signIn(account.email, account.password);

  const res = await call('/api/auth/login/mfa', {
    method: 'POST', body: { challenge: body.challenge, code: '000000' }
  });
  assert.equal(res.status, 401);
  assert.equal((await res.json()).token, undefined);
});

test('another account\'s code does not open this one', async () => {
  const mine = await enrolledAccount('mine');
  const theirs = await enrolledAccount('theirs');

  const { body } = await signIn(mine.email, mine.password);
  const res = await call('/api/auth/login/mfa', {
    method: 'POST', body: { challenge: body.challenge, code: totpCode(theirs.secret) }
  });
  assert.equal(res.status, 401, "a valid code for a different account is not a valid code here");
});

test('a made-up or tampered challenge is refused', async () => {
  const account = await enrolledAccount('forged');
  const { body } = await signIn(account.email, account.password);

  const tampered = body.challenge.slice(0, -4) + 'AAAA';
  for (const challenge of ['', 'not-a-token', tampered, body.challenge + 'x']) {
    const res = await call('/api/auth/login/mfa', {
      method: 'POST', body: { challenge, code: totpCode(account.secret) }
    });
    assert.ok([400, 401].includes(res.status),
      `a challenge of ${JSON.stringify(challenge.slice(0, 20))} answered ${res.status}`);
  }

  // A session token is not a challenge either: the purposes do not cross in either
  // direction, so a stolen session cannot be replayed through the second-factor step.
  const other = await signIn('faculty@gmail.com', '1122');
  const crossed = await call('/api/auth/login/mfa', {
    method: 'POST', body: { challenge: other.body.token, code: totpCode(account.secret) }
  });
  assert.equal(crossed.status, 401);
});

test('a recovery code works once and is then spent', async () => {
  const account = await enrolledAccount('recovery');
  assert.equal(account.recoveryCodes.length, 8);

  const [spend] = account.recoveryCodes;
  const first = await signIn(account.email, account.password);
  const used = await call('/api/auth/login/mfa', {
    method: 'POST', body: { challenge: first.body.challenge, code: spend }
  });
  const session = await used.json();
  assert.equal(used.status, 200, JSON.stringify(session));
  assert.equal(session.via, 'RECOVERY_CODE');
  assert.equal(session.recoveryCodesRemaining, 7, 'the person is told how many are left');

  // The same code again is no longer a key.
  const second = await signIn(account.email, account.password);
  const reused = await call('/api/auth/login/mfa', {
    method: 'POST', body: { challenge: second.body.challenge, code: spend }
  });
  assert.equal(reused.status, 401, 'a recovery code is single use');

  // A different one still works, and is accepted however it is typed.
  const third = await signIn(account.email, account.password);
  const messy = account.recoveryCodes[1].toLowerCase().replace('-', ' ');
  const ok = await call('/api/auth/login/mfa', {
    method: 'POST', body: { challenge: third.body.challenge, code: messy }
  });
  assert.equal(ok.status, 200, 'case and spacing are presentation, not secret');
});

test('turning it off needs a code, not just a password', async () => {
  // The point of a second factor is that the password no longer controls the account on its
  // own. Accepting a password here would undo that in one request -- and the account is
  // already signed in, so the password adds nothing a session token does not already prove.
  const account = await enrolledAccount('disable');
  const first = await signIn(account.email, account.password);
  const session = await (await call('/api/auth/login/mfa', {
    method: 'POST', body: { challenge: first.body.challenge, code: totpCode(account.secret) }
  })).json();

  const refused = await call('/api/auth/mfa/disable', {
    method: 'POST', token: session.token, body: { password: account.password }
  });
  assert.equal(refused.status, 400, 'a password is not a second factor');
  assert.equal((await (await call('/api/auth/mfa', { token: session.token })).json()).enabled, true);

  const done = await call('/api/auth/mfa/disable', {
    method: 'POST', token: session.token, body: { code: totpCode(account.secret) }
  });
  assert.equal(done.status, 200, await done.text());

  // And the password alone signs in again, because the person chose that.
  const after = await signIn(account.email, account.password);
  assert.ok(after.body.token);
  assert.equal(after.body.mfaRequired, undefined);
});

test('the secret and the recovery hashes never leave in any other response', async () => {
  // A TOTP secret is worse to leak than a password hash: whoever holds it can generate this
  // person's codes forever, with nothing to crack. Enrolment is the one response that may
  // carry it, and publicUser strips it from the record everywhere else.
  const account = await enrolledAccount('leak');
  const first = await signIn(account.email, account.password);
  const session = await (await call('/api/auth/login/mfa', {
    method: 'POST', body: { challenge: first.body.challenge, code: totpCode(account.secret) }
  })).json();

  const paths = [
    '/api/auth/me', '/api/users', '/api/faculty/students',
    '/api/faculty/subjects', '/api/audit-logs'
  ];
  for (const path of paths) {
    for (const token of [session.token, adminToken]) {
      const res = await call(path, { token });
      if (res.status !== 200) continue;
      const text = await res.text();
      assert.equal(text.includes(account.secret), false, `${path} leaked the TOTP secret`);
      assert.equal(text.includes('recoveryHashes'), false, `${path} leaked the recovery hashes`);
      assert.equal(text.includes('mfaPending'), false, `${path} leaked a pending enrolment`);
      for (const code of account.recoveryCodes) {
        assert.equal(text.includes(code), false, `${path} leaked a recovery code`);
      }
    }
  }
});

test('one person turning it on does not affect anybody else', async () => {
  // Opt-in means opt-in. If enabling it for one account changed the sign-in path for
  // everybody, this would be an enforcement policy rather than a personal choice -- and
  // which of those it is was explicitly left to the people running the platform.
  await enrolledAccount('solo');

  for (const who of ['faculty@gmail.com', 'hod@gmail.com', 'student@gmail.com']) {
    const { status, body } = await signIn(who, '1122');
    assert.equal(status, 200, who);
    assert.ok(body.token, `${who} still signs in with a password alone`);
    assert.equal(body.mfaRequired, undefined, who);
  }
});

test('guessing the code is rate limited', async () => {
  // Six digits is a million possibilities and a code stays valid for ninety seconds. With a
  // challenge token and no limit, that is a realistic attack rather than a theoretical one.
  const account = await enrolledAccount('bruteforce');
  const { body } = await signIn(account.email, account.password);

  const statuses = [];
  for (let i = 0; i < 8; i++) {
    const res = await call('/api/auth/login/mfa', {
      method: 'POST', body: { challenge: body.challenge, code: String(100000 + i) }
    });
    statuses.push(res.status);
  }
  assert.ok(statuses.includes(429), `the guessing must be cut off; saw ${statuses}`);

  // And the real code is refused too while the limit is in force, rather than the limit
  // being something an attacker can step around by finally getting it right.
  const blocked = await call('/api/auth/login/mfa', {
    method: 'POST', body: { challenge: body.challenge, code: totpCode(account.secret) }
  });
  assert.equal(blocked.status, 429);
});

// The half of this flow that no request-level test can see.
//
// The server answered a correct password with a challenge and no token. The sign-in screen
// read `result.token` and nothing else, so turning two-step sign-in on locked the person out
// of their own account through the very screen that offered it: the stored token was
// `undefined` and the form came back empty. Every test above passed throughout, because they
// all speak to the routes directly. This one reads the screen's own source.
test('the sign-in screen handles the challenge answer, not just a token', async () => {
  const { readFile } = await import('node:fs/promises');
  const app = await readFile(join(root, 'public', 'app.js'), 'utf8');

  // The submit handler of the sign-in form, from its POST to the end of its catch block.
  const start = app.indexOf("await request('/api/auth/login'");
  assert.ok(start > 0, 'the sign-in screen no longer posts to /api/auth/login');
  const handler = app.slice(start, start + 1200);

  assert.match(handler, /mfaRequired/,
    'the sign-in handler ignores mfaRequired, so an account with a second factor cannot sign in');

  // And the step it hands over to must actually finish the sign-in.
  assert.match(app, /request\('\/api\/auth\/login\/mfa'/,
    'nothing in the interface posts the code to /api/auth/login/mfa');
  assert.match(app, /showMfaStep/,
    'the second-step screen is not reachable from the sign-in handler');

  // The bundle is what the browser runs; a change to app.js that was never built is a change
  // nobody has.
  const bundle = await readFile(join(root, 'public', 'app.bundle.js'), 'utf8');
  assert.ok(bundle.includes('/api/auth/login/mfa'),
    'the built bundle predates the second-step screen -- run npm run build');
});
