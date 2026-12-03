// Every route that declares who may call it must actually refuse everybody else.
//
// The declaration is read out of server.mjs: a role list inside an `if (...) return 403`
// guard, or a call to requireSuperAdmin. Then the running server is asked, with a real token,
// by each role that guard excludes. A 200 means the gate is written but does not bite.
//
// What this can and cannot catch is worth stating plainly, because a check whose limits are
// not understood gets trusted for things it never tested. Expectations are derived from the
// same source that is being tested, so a defect that changes both at once -- someone adding
// 'STUDENT' to a role list -- is invisible here by construction. What it does catch is a gate
// that exists in the source and has no effect at runtime: a broken token layer, a route
// registered twice, a guard that checks and forgets to return, an ordering mistake that sends
// the response first. The last test proves it catches that class, by breaking the token layer
// so every gate still reads correctly in source and none of them bites.
//
// Two false positives shaped the extractor. GET /api/practice/path and
// GET /api/placement/tracks both use `['FACULTY','HOD','SUPER_ADMIN'].includes(user.role)` to
// decide whether staff may look at *another* student's record. That is a branch, not a gate,
// and a student reading their own is correct. Only a role list inside a guard that returns
// 401 or 403 counts.
//
// Run: node --test scripts/test-role-gates.mjs
import { test, after } from 'node:test';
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
      JWT_SECRET: 'test-secret-for-role-gates-0123456789'
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  servers.push(proc);
  const base = `http://127.0.0.1:${await boundPort(proc)}`;
  for (let i = 0; i < 60; i++) {
    try { await fetch(`${base}/api/health`); return base; } catch { await new Promise(r => setTimeout(r, 100)); }
  }
  throw new Error(`server at ${base} did not answer`);
}

const ROUTE_KEY = /^\s*'((?:GET|POST|PUT|PATCH|DELETE) \/[^']+)'\s*:/;
const GATE = /if\s*\([^)]*!\[([^\]]*'(?:FACULTY|HOD|SUPER_ADMIN|STUDENT)'[^\]]*)\]\s*\.includes\(\s*(?:user|me|actor)\.role\s*\)[^)]*\)\s*return json\(res,\s*40[13]/;

export function declaredGates(source) {
  const lines = source.split('\n').map(l => l.replace(/\r$/, ''));
  const out = [];
  let start = null, depth = 0, header = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (start === null) { const m = line.match(ROUTE_KEY); if (m) { start = i; header = m[1]; depth = 0; } }
    if (start === null) continue;
    depth += (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length;
    if (i > start && depth <= 0) {
      const body = lines.slice(start, i + 1).filter(l => !/^\s*\/\//.test(l)).join('\n');
      let roles = null;
      if (/requireSuperAdmin/.test(body)) roles = ['SUPER_ADMIN'];
      else { const m = body.match(GATE); if (m) roles = [...m[1].matchAll(/'([A-Z_]+)'/g)].map(x => x[1]); }
      if (roles) out.push({ route: header, roles });
      start = null;
    }
  }
  return out;
}

const signIn = async (base, email) => (await (await fetch(`${base}/api/auth/login`, {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ email, password: '1122' })
})).json())?.token;

async function notRefused(base, tokens) {
  const gates = declaredGates(readFileSync(join(root, 'server.mjs'), 'utf8'));
  const wrong = [];
  let asked = 0;

  for (const { route, roles } of gates) {
    const [method, path] = route.split(' ');
    if (path.includes(':')) continue;   // needs a real id; cross-tenant suite covers those
    for (const [role, token] of Object.entries(tokens)) {
      if (roles.includes(role)) continue;
      asked++;
      let status;
      try {
        const r = await fetch(base + path, {
          method,
          headers: { Authorization: `Bearer ${token}`, 'content-type': 'application/json' },
          body: method === 'GET' ? undefined : '{}'
        });
        status = r.status;
      } catch { continue; }
      if (status !== 401 && status !== 403) {
        wrong.push(`${route} declares [${roles.join(', ')}] but a ${role} got ${status}`);
      }
    }
  }
  return { wrong, asked, gates: gates.length };
}

const PEOPLE = {
  STUDENT: 'student@gmail.com',
  FACULTY: 'faculty@gmail.com',
  HOD: 'hod@gmail.com'
};

async function tokensFor(base) {
  const out = {};
  for (const [role, email] of Object.entries(PEOPLE)) {
    out[role] = await signIn(base, email);
    assert.ok(out[role], `${role} signed in`);
  }
  return out;
}

test('every gated route refuses every role it does not declare', async () => {
  const base = await startServer();
  const { wrong, asked, gates } = await notRefused(base, await tokensFor(base));

  assert.deepEqual(wrong, []);
  assert.ok(gates >= 60, `expected a substantial number of gated routes, found ${gates}`);
  assert.ok(asked >= 100, `the probe must actually ask; it made ${asked} requests`);
});

test('a role list used as a branch is not mistaken for a gate', async () => {
  // GET /api/practice/path lets staff view another student's path and a student view their
  // own. Reading that as a gate reported it as a hole for two runs before I read the route.
  const gates = declaredGates(readFileSync(join(root, 'server.mjs'), 'utf8')).map(g => g.route);
  assert.equal(gates.includes('GET /api/practice/path'), false,
    'a role list assigned to a variable decides a branch, not who may call the route');
});

test('the extractor reads a gate, and ignores a branch', () => {
  const gated = [
    "  'GET /api/faculty/thing': async (req, res) => {",
    "    const user = await profile(req);",
    "    if (!user || !['FACULTY', 'HOD'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });",
    "    return json(res, 200, {});",
    '  },'
  ].join('\n');
  assert.deepEqual(declaredGates(gated), [{ route: 'GET /api/faculty/thing', roles: ['FACULTY', 'HOD'] }]);

  const branched = [
    "  'GET /api/practice/path': async (req, res) => {",
    "    const user = await profile(req);",
    "    const staff = ['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role);",
    "    return json(res, 200, { staff });",
    '  },'
  ].join('\n');
  assert.deepEqual(declaredGates(branched), [], 'a branch is not a gate');

  const superOnly = [
    "  'GET /api/platform/thing': async (req, res) => {",
    '    const user = await requireSuperAdmin(req, res);',
    '    if (!user) return;',
    "    return json(res, 200, {});",
    '  },'
  ].join('\n');
  assert.deepEqual(declaredGates(superOnly), [{ route: 'GET /api/platform/thing', roles: ['SUPER_ADMIN'] }]);
});

test('a gate that is written but does not bite is caught', async () => {
  // The class of defect this probe exists for. Every gate still reads correctly in the
  // source; the token layer no longer reports the caller's real role, so none of them bites.
  // A broken token layer, a route registered twice, a guard that forgets to return and an
  // ordering mistake all look like this from the outside.
  const original = readFileSync(join(root, 'server.mjs'), 'utf8');
  const weakened = original.replace(
    'async function profile(req) {',
    "async function profile(req) {\n  // injected by test-role-gates: pretend everyone is a lecturer\n  const _real = await _profileReal(req);\n  return _real ? { ..._real, role: 'FACULTY' } : null;\n}\nasync function _profileReal(req) {"
  );
  assert.notEqual(weakened, original, 'profile() is still the token layer; update this test if renamed');

  const path = join(root, 'server.role-probe.mjs');
  writeFileSync(path, weakened);
  try {
    const base = await startServer('server.role-probe.mjs');
    const { wrong } = await notRefused(base, await tokensFor(base));
    assert.ok(wrong.length > 0,
      'with the token layer broken, gates excluding students must stop refusing them');
    assert.ok(wrong.some(w => w.includes('a STUDENT got 200')),
      `expected a student to get through; saw ${JSON.stringify(wrong.slice(0, 3))}`);
  } finally {
    try { unlinkSync(path); } catch { /* already gone */ }
  }
});
