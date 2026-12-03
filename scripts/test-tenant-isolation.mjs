// One university must not be able to read another's records.
//
// This is a live test rather than a source sweep, because a source sweep for this is almost
// all false positives. Scanning for routes that read a shared collection without calling a
// scoping helper flags 58 of them, and nearly every one is scoped some other legitimate way --
// by the caller's own id, or through a parent record that was already checked. Reading the
// list tells you nothing. Asking the running server does.
//
// Two shapes are covered, and they fail differently:
//
//   A list route that forgets to narrow by university returns everyone's records at once.
//   A route that takes an id can be handed another university's id directly.
//
// Both halves are proved to work in the last two tests, which weaken the server on purpose and
// assert that the probe notices. Without those, a probe that quietly matched nothing -- a
// wrong route pattern, a token that never logged in, an id list that came back empty -- would
// report perfect isolation, which is exactly what a broken check looks like.
//
// Run: node --test scripts/test-tenant-isolation.mjs
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { seedData as S } from '../lib/seed-data.mjs';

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

async function startServer({ source } = {}) {
  const proc = spawn(process.execPath, [source ?? 'server.mjs'], {
    cwd: root,
    env: {
      ...process.env,
      PORT: '0', HOST: '127.0.0.1', DATABASE_URL: '',
      NODE_ENV: 'development', ALLOW_DEMO_LOGIN: 'true',
      JWT_SECRET: 'test-secret-for-tenant-isolation-0123456789'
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

const signIn = async (base, email) => (await (await fetch(`${base}/api/auth/login`, {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ email, password: '1122' })
})).json())?.token;

// Record ids belonging unambiguously to one university.
const OWNED = ['users', 'courses', 'classes', 'departments', 'assessments', 'labs', 'certificates', 'contests'];
const idsOf = (tenantId) => new Set(
  OWNED.flatMap(k => (S[k] || []).filter(r => r.tenantId === tenantId).map(r => r.id))
);

const parameterlessGets = () => [...new Set(
  readFileSync(join(root, 'server.mjs'), 'utf8').split('\n')
    .map(l => l.match(/^\s*'GET (\/api\/[^']+)'\s*:/))
    .filter(Boolean).map(m => m[1]).filter(p => !p.includes(':'))
)];

/** Every parameterless GET, asked as one university, checked for another's record ids. */
async function listLeaks(base, token, foreignIds) {
  const leaks = [];
  for (const path of parameterlessGets()) {
    let body;
    try {
      const r = await fetch(base + path, { headers: { Authorization: `Bearer ${token}` } });
      if (r.status !== 200) continue;
      body = await r.text();
    } catch { continue; }
    const seen = [...foreignIds].filter(id => body.includes(`"${id}"`));
    if (seen.length) leaks.push(`${path} returned ${seen.length}: ${seen.slice(0, 3).join(', ')}`);
  }
  return leaks;
}

/** Routes that take an id, handed another university's id directly. */
const ID_ROUTES = [
  ['/api/departments/{id}/details', 'departments'],
  ['/api/faculty/subjects/{id}/workspace', 'courses'],
  ['/api/faculty/syllabus/{id}', 'courses'],
  ['/api/courses/{id}/enrolments', 'courses'],
  ['/api/assessments/{id}/submissions', 'assessments'],
  ['/api/faculty/lab-assignments/{id}/variant-matrix', 'assessments'],
  ['/api/labs/{id}/live', 'labs'],
  ['/api/labs/{id}/live/me', 'labs'],
  ['/api/student/labs/{id}', 'labs'],
  ['/api/contests/{id}', 'contests'],
  ['/api/contests/{id}/standings', 'contests']
];

/** How many requests idLeaks should make for a given university, from the seed alone. */
function expectedTries(tenantId) {
  return ID_ROUTES.reduce((n, [, collection]) =>
    n + (S[collection] || []).filter(r => r.tenantId === tenantId).slice(0, 2).length, 0);
}

async function idLeaks(base, token, foreignTenant) {
  const leaks = [];
  let tried = 0;
  for (const [tpl, collection] of ID_ROUTES) {
    const ids = (S[collection] || []).filter(r => r.tenantId === foreignTenant).slice(0, 2).map(r => r.id);
    for (const id of ids) {
      const path = tpl.replace('{id}', id);
      tried++;
      try {
        const r = await fetch(base + path, { headers: { Authorization: `Bearer ${token}` } });
        if (r.status !== 200) continue;
        const body = await r.text();
        if (body.includes(`"${id}"`)) leaks.push(path);
      } catch { /* a route that errors is not a leak */ }
    }
  }
  return { leaks, tried };
}

test('neither university can read the other in any list route', async () => {
  const base = await startServer();
  const apex = await signIn(base, 'hod@apex.edu');
  const campus = await signIn(base, 'hod@gmail.com');
  assert.ok(apex && campus, 'both heads of department signed in');

  assert.deepEqual(await listLeaks(base, apex, idsOf('ten-1')), [],
    "Apex sees none of CampusCode's records");
  assert.deepEqual(await listLeaks(base, campus, idsOf('ten-2')), [],
    "CampusCode sees none of Apex's records");
});

test('neither university can fetch the other by id', async () => {
  const base = await startServer();
  const apex = await signIn(base, 'hod@apex.edu');
  const campus = await signIn(base, 'hod@gmail.com');

  const a = await idLeaks(base, apex, 'ten-1');
  const c = await idLeaks(base, campus, 'ten-2');

  assert.deepEqual(a.leaks, [], "Apex cannot fetch CampusCode's records by id");
  assert.deepEqual(c.leaks, [], "CampusCode cannot fetch Apex's records by id");
  // The two directions differ because Apex is a smaller campus in the seed and simply has
  // fewer records to ask for. What matters is that each direction asked for every foreign id
  // there was, and that there was more than a token number of them -- otherwise "no leak"
  // would just mean "nothing was requested".
  assert.equal(a.tried, expectedTries('ten-1'), 'every CampusCode id was asked for');
  assert.equal(c.tried, expectedTries('ten-2'), 'every Apex id was asked for');
  assert.ok(a.tried >= 8 && c.tried >= 4,
    `too few foreign ids to be meaningful: ${a.tried} and ${c.tried}`);
});

test('the probe itself has something to look for', async () => {
  // If the seed ever stops having two universities with records, both tests above pass by
  // asking nothing. This fails first and says why.
  assert.ok(idsOf('ten-1').size > 10, 'CampusCode has records to leak');
  assert.ok(idsOf('ten-2').size > 5, 'Apex has records to leak');
  assert.ok(parameterlessGets().length > 30, 'there are list routes to ask');
});

test('a list route that forgets to narrow by university is caught', async () => {
  // Weaken the server on purpose: GET /api/faculty/students drops its tenant filter.
  const weakened = readFileSync(join(root, 'server.mjs'), 'utf8').replace(
    "let studentUsers = dbStore.users.filter(u => u.role === 'STUDENT' && (user.role === 'SUPER_ADMIN' || u.tenantId === tenantId));",
    "let studentUsers = dbStore.users.filter(u => u.role === 'STUDENT');"
  );
  assert.notEqual(weakened, readFileSync(join(root, 'server.mjs'), 'utf8'),
    'the line this test weakens still exists; update it if the route was rewritten');

  const path = join(root, 'server.leak-probe.mjs');
  const { writeFileSync, unlinkSync } = await import('node:fs');
  writeFileSync(path, weakened);
  try {
    const base = await startServer({ source: 'server.leak-probe.mjs' });
    const apex = await signIn(base, 'hod@apex.edu');
    const found = await listLeaks(base, apex, idsOf('ten-1'));
    assert.ok(found.some(f => f.startsWith('/api/faculty/students')),
      `the probe must notice a missing tenant filter; it found ${JSON.stringify(found)}`);
  } finally {
    try { unlinkSync(path); } catch { /* already gone */ }
  }
});

test('a route that stops checking who is asking is caught', async () => {
  // GET /api/departments/:id/details drops from super-admin-only to any signed-in user.
  const original = readFileSync(join(root, 'server.mjs'), 'utf8');
  const weakened = original.replace(
    `  'GET /api/departments/:id/details': async (req, res, { params }) => {\r\n    const user = await requireSuperAdmin(req, res);\r\n    if (!user) return;`,
    `  'GET /api/departments/:id/details': async (req, res, { params }) => {\r\n    const user = await profile(req);\r\n    if (!user) return json(res, 401, { error: 'x' });`
  ).replace(
    `  'GET /api/departments/:id/details': async (req, res, { params }) => {\n    const user = await requireSuperAdmin(req, res);\n    if (!user) return;`,
    `  'GET /api/departments/:id/details': async (req, res, { params }) => {\n    const user = await profile(req);\n    if (!user) return json(res, 401, { error: 'x' });`
  );
  assert.notEqual(weakened, original,
    'the guard this test weakens still exists; update it if the route was rewritten');

  const path = join(root, 'server.auth-probe.mjs');
  const { writeFileSync, unlinkSync } = await import('node:fs');
  writeFileSync(path, weakened);
  try {
    const base = await startServer({ source: 'server.auth-probe.mjs' });
    const apex = await signIn(base, 'hod@apex.edu');
    const { leaks } = await idLeaks(base, apex, 'ten-1');
    assert.ok(leaks.some(p => p.startsWith('/api/departments/')),
      `the probe must notice a dropped authorisation check; it found ${JSON.stringify(leaks)}`);
  } finally {
    try { unlinkSync(path); } catch { /* already gone */ }
  }
});

// An assessment belongs to the class and the questions that were chosen for it.
//
// POST /api/assessments wrote `classId: 'cls-1'` and, where no questions were named,
// `questionIds: ['q-1']`. Neither was read from the request. Both name records at CampusCode,
// so an assessment set by a lecturer at Apex was filed against a class section and a question
// that university cannot see -- and the interface had a cohort picker the whole time whose
// value had nowhere to go.
//
// This is a live test rather than a source check because the literal was indistinguishable
// from a correct value for the one university whose records it named. Only asking as somebody
// else shows it.
test('an assessment is filed against the class and questions it was given', async () => {
  const base = await startServer();

  const token = await signIn(base, 'hod@apex.edu');
  assert.ok(token, 'the Apex head of department signed in');

  const own = await (await fetch(`${base}/api/classes`, {
    headers: { Authorization: `Bearer ${token}` }
  })).json();
  const apexClass = own.classes.find(c => c.tenantId === 'ten-2');
  assert.ok(apexClass, 'Apex has a class to set work for');

  const subjects = await (await fetch(`${base}/api/faculty/subjects`, {
    headers: { Authorization: `Bearer ${token}` }
  })).json();
  const apexSubject = subjects.subjects[0];
  assert.ok(apexSubject, 'Apex has a subject to set work on');

  const created = await fetch(`${base}/api/assessments`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      title: 'Apex coursework',
      kind: 'ASSIGNMENT',
      courseId: apexSubject.id,
      classId: apexClass.id,
      durationMinutes: 90
    })
  });
  const { assessment } = await created.json();
  assert.equal(created.status, 201);

  assert.equal(assessment.classId, apexClass.id,
    "the class that was chosen, not CampusCode's cls-1");
  assert.equal(assessment.tenantId, 'ten-2');
  assert.deepEqual(assessment.questionIds, [],
    "no questions chosen means no questions, not CampusCode's q-1");

  // And a class at another university is refused rather than accepted and filed.
  const foreign = await fetch(`${base}/api/assessments`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      title: 'Cross-campus coursework',
      kind: 'ASSIGNMENT',
      courseId: apexSubject.id,
      classId: 'cls-1',
      durationMinutes: 90
    })
  });
  assert.equal(foreign.status, 404, "CampusCode's class is not one Apex may set work for");
});
