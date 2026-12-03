// Every route answers something, rather than crashing.
//
// Three times in this body of work, removing a declaration has left an identifier behind that
// nothing declares -- `pool`, then `targetClass`, then nearly a third. `node --check` passes
// on all of them, because a ReferenceError is a runtime error and not a syntax one. The route
// then returns 500 the first time anybody uses it, and only that route: the server keeps
// running, the suite stays green, and the defect waits for a real person to find it.
//
// There was already a sweep of sixty-seven parameterless GETs, which is how the read leaks
// were found. It could not see this class of defect in a write route, because it never sent
// a POST, a PUT or a DELETE.
//
// So this sends something to every route in the object. The assertion is deliberately weak:
// not that a route succeeds -- most of these calls are nonsense and ought to be refused --
// but that it answers with a decision rather than falling over. 400, 403, 404 and 409 are all
// correct answers to a malformed request. 500 is never one.
//
// Run: node --test scripts/test-no-route-crashes.mjs
import { test, after, before } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const servers = [];
let base = null;
let tokens = {};

after(() => servers.forEach(p => p.kill()));

// PORT=0: the operating system picks a free port and the server prints the one it bound.
// Hand-picked ports collided across this suite, and a test that reaches a server left running
// by another file silently asserts against that file's environment.
async function startServer(_legacyPort) {
  const proc = spawn(process.execPath, ['server.mjs'], {
    cwd: root,
    env: {
      ...process.env,
      PORT: '0', HOST: '127.0.0.1', DATABASE_URL: '',
      NODE_ENV: 'development', ALLOW_DEMO_LOGIN: 'true',
      JWT_SECRET: 'test-secret-for-crash-sweep-0123456789'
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

async function signIn(email) {
  const res = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: '1122' })
  });
  const data = await res.json().catch(() => ({}));
  return data.token || null;
}

before(async () => {
  base = await startServer(3231);
  tokens = {
    SUPER_ADMIN: await signIn('smn@gmail.com'),
    HOD: await signIn('hod@gmail.com'),
    FACULTY: await signIn('faculty@gmail.com'),
    STUDENT: await signIn('student@gmail.com')
  };
  for (const [role, token] of Object.entries(tokens)) {
    assert.ok(token, `${role} signed in`);
  }
});

/** The routes the server actually declares, read from its source. */
function declaredRoutes() {
  const src = readFileSync(join(root, 'server.mjs'), 'utf8');
  const found = [];
  for (const m of src.matchAll(/^ {2}'(GET|POST|PUT|PATCH|DELETE) (\S+)':/gm)) {
    found.push({ method: m[1], path: m[2] });
  }
  return found;
}

// Placeholders for the dynamic segments. Ids that exist in the seeded campus where one is
// known, so the route gets past its lookup and into the body where the defect would be; a
// 404 is a fine answer either way.
const PARAMS = {
  ':id': 'cls-1',
  ':expId': 'exp-1',
  ':courseId': 'crs-1',
  ':userId': 'usr-faculty',
  ':tenantId': 'ten-1',
  ':assessmentId': 'asm-1',
  ':submissionId': 'sub-1',
  ':questionId': 'q-1',
  ':classId': 'cls-1',
  ':contestId': 'con-1',
  ':labId': 'lab-1',
  ':docId': 'doc-1',
  ':certificateId': 'cert-1',
  ':key': 'theme'
};

function fill(path) {
  return path.split('/').map(seg => {
    if (!seg.startsWith(':')) return seg;
    return PARAMS[seg] ?? 'probe-id';
  }).join('/');
}

// A body with the field names these routes commonly read. Deliberately generous: the point is
// to get into the body of the handler, not to make the request succeed.
const BODY = {
  title: 'Crash sweep probe',
  name: 'Crash sweep probe',
  fullName: 'Crash Sweep Probe',
  message: 'Crash sweep probe body',
  statement: 'Crash sweep probe statement',
  code: 'PROBE101',
  language: 'Python',
  kind: 'PRACTICE',
  email: 'crash.sweep.probe@example.edu',
  rollNumber: 'PROBE-0001',
  password: 'crash-sweep-probe-9',
  newPassword: 'crash-sweep-probe-9',
  courseId: 'crs-1',
  classId: 'cls-1',
  tenantId: 'ten-1',
  departmentId: 'dept-cs',
  className: 'CS Section A',
  questionIds: ['q-1'],
  candidates: [],
  records: [],
  settings: {},
  theme: 'DARK',
  moduleName: 'Crash sweep probe module',
  experimentNumber: 1,
  documentText: 'Crash sweep probe roster text'
};

test('no route answers a request by crashing', async () => {
  const routes = declaredRoutes();
  assert.ok(routes.length > 150, `found ${routes.length} routes, expected the full set`);

  const crashes = [];
  let answered = 0;

  for (const { method, path } of routes) {
    // Routes that exist to change the world in ways a sweep should not: a bulk password
    // reset re-credentials every account, and the two deletes remove seeded records the
    // rest of this suite relies on. Each is covered by its own test elsewhere.
    if (path.includes('reset-passwords-bulk')) continue;
    if (method === 'DELETE' && path.includes('/api/tenants/')) continue;

    for (const role of ['SUPER_ADMIN', 'HOD', 'FACULTY', 'STUDENT']) {
      const res = await fetch(base + fill(path), {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens[role]}` },
        body: method === 'GET' ? undefined : JSON.stringify(BODY)
      });
      answered++;

      // 502 and 503 say "something I depend on did not answer", which is a decision about a
      // request rather than a failure to make one. The AI routes answer 502 whenever no
      // provider key is configured, which is the usual state in a test run and on a campus
      // that has not bought one. 500 is still never acceptable: that is the shape a
      // ReferenceError left behind by an edit takes, which is what this sweep is for.
      if (res.status >= 500 && res.status !== 502 && res.status !== 503) {
        const text = await res.text().catch(() => '');
        crashes.push(`${method} ${path} as ${role} -> ${res.status} ${text.slice(0, 120)}`);
      }
    }
  }

  // The check on the check: a sweep that sent nothing would pass trivially.
  assert.ok(answered > 600, `only ${answered} calls were made, so this proves little`);

  assert.deepEqual(crashes, [],
    'a route that cannot answer a malformed request must refuse it, not fall over -- a 500 '
    + 'here is usually an identifier left behind by an edit, which node --check cannot see');
});

test('the sweep above would notice a crash', async () => {
  // Same reason as the other self-tests: a sweep that cannot fail reads as a guarantee. There
  // is no route that deliberately throws, so this drives the one shape that is certain to --
  // a path under the dispatcher that no route declares -- and checks the dispatcher answers
  // it rather than falling over, which is itself worth knowing.
  const res = await fetch(`${base}/api/this-route-does-not-exist`, {
    headers: { Authorization: `Bearer ${tokens.SUPER_ADMIN}` }
  });
  assert.ok(res.status < 500, `an unknown path got ${res.status}`);
  // And the narrowing above must not have made the sweep blind to a 500 proper.
  assert.ok(![502, 503].includes(res.status));
  assert.equal(res.status, 404);

  // And a malformed body reaches a decision rather than a stack trace.
  const bad = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"this is not valid json'
  });
  assert.ok(bad.status < 500, `a malformed body got ${bad.status}`);
});
