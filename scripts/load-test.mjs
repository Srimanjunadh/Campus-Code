// Slot-wise load test: about 500 students, run the way the timetable runs them.
//
//   node scripts/load-test.mjs
//   node scripts/load-test.mjs --students 500 --batches 8 --timetable scripts/load-test/timetable-500.csv
//
// It starts its OWN copy of the app on this computer with the in-memory store (DATABASE_URL is
// forced empty, so no database is touched, production or otherwise), with fake code runner and
// fake AI services in this process, so no paid quota (Judge0, Groq) is used.
//
// What it does:
//   1. As faculty: confirms a two-experiment syllabus, lets the (fake) AI prepare the test
//      cases, and uploads the timetable CSV (dated in the past, so the lab sessions are over).
//   2. Exam day: for each timetable slot in turn, a batch exam opens for the batches in that
//      slot, and every student in them signs in, starts the exam, opens the experiment they
//      drew, types (autosaving), runs code, records a proctoring event and hands in.
//   3. Lab day: for each slot in turn, a lab session opens for that slot's batches, and every
//      student signs in, opens the lab and the experiment, types (autosaving), runs wrong code,
//      types more, then runs correct code.
//   4. Peak: every student at once in the lab flow, as if the whole year shared one slot.
// Students arrive spread over --ramp seconds and pause --think seconds between steps.
//
// Options (defaults in brackets):
//   --students 500  --batches 8  --timetable scripts/load-test/timetable-500.csv
//   --ramp 30  (seconds over which a slot's students arrive)   --think 1  (average pause, s)
//   --runner-ms 200  (time the fake code runner takes per test case)
//   --port 3190  --no-peak  --only-peak  --out load-test-report.md
//
// Several copies behind a load balancer (MULTI_INSTANCE):
//   --instances 2 --database-url postgres://postgres@localhost:5432/campus_load
// starts that many copies sharing a THROWAWAY database on this computer (it refuses any other
// host) and a small load balancer in front of them on --port. By default it sends each request
// to the next copy in turn ("Round Robin" on E2E), the hardest case: a student's next step
// usually lands on a different copy from the last. --balance sticky keeps each signed-in user
// on one copy instead. At the end it checks that every copy shows the same data.
import { spawn } from 'node:child_process';
import http from 'node:http';
import { readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { LOAD_TEST_PASSWORD, loadTestEmail } from '../lib/load-test-seed.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : args[i + 1];
};
const STUDENTS = Number(opt('students', 500));
const BATCHES = Number(opt('batches', 8));
const TIMETABLE = opt('timetable', join(ROOT, 'scripts/load-test/timetable-500.csv'));
const RAMP_S = Number(opt('ramp', 30));
const THINK_S = Number(opt('think', 1));
const RUNNER_MS = Number(opt('runner-ms', 200));
const PORT = Number(opt('port', 3190));
const PEAK = !args.includes('--no-peak');
const ONLY_PEAK = args.includes('--only-peak');
const OUT = opt('out', 'load-test-report.md');
const INSTANCES = Number(opt('instances', 1));
const DATABASE_URL = opt('database-url', '');
const BALANCE = opt('balance', 'round-robin');
if (INSTANCES > 1) {
  const host = DATABASE_URL ? new URL(DATABASE_URL).hostname : '';
  if (!['localhost', '127.0.0.1', '::1'].includes(host)) {
    console.error('--instances needs --database-url pointing at a throwaway database on this computer (localhost).');
    process.exit(1);
  }
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
const think = () => sleep(THINK_S * 1000 * (0.5 + Math.random()));

// ---------------------------------------------------------------- fake services
// The "programs" are names of functions; the fake runner applies the function to stdin.
const IMPL = {
  MAX: s => String(Math.max(...s.trim().split(/\s+/).map(Number))),
  WRONG: () => '0'
};
const INPUTS = Array.from({ length: 12 }, (_, i) => `${i} ${i * 3} ${i + 1}`);
const runner = { calls: 0, inFlight: 0, maxInFlight: 0 };
const fakes = [];

function listen(handler) {
  return new Promise(resolve => {
    const srv = http.createServer(async (req, res) => {
      let body = '';
      for await (const chunk of req) body += chunk;
      const out = await handler(JSON.parse(body || '{}'));
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify(out));
    });
    srv.keepAliveTimeout = 30_000;
    fakes.push(srv);
    srv.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${srv.address().port}`));
  });
}
const fakeGroq = () => listen(body => {
  const prompt = body.messages.at(-1).content;
  const content = /test inputs/.test(prompt)
    ? JSON.stringify({ inputFormat: 'three integers', outputFormat: 'the largest', needsInput: true, multipleCorrectAnswers: false, inputs: INPUTS })
    : JSON.stringify({ code: 'MAX' });
  return { choices: [{ message: { content } }] };
});
const fakeRunner = () => listen(async body => {
  runner.calls++;
  runner.inFlight++;
  runner.maxInFlight = Math.max(runner.maxInFlight, runner.inFlight);
  await sleep(RUNNER_MS);
  runner.inFlight--;
  const fn = IMPL[body.files[0].content.trim().split('\n')[0]];
  return fn ? { run: { stdout: fn(body.stdin) + '\n', stderr: '', code: 0 } } : { run: { stdout: '', stderr: 'NameError', code: 1 } };
});

// ---------------------------------------------------------------- the app under test
const copies = [];
async function startCopy(env, port) {
  const child = spawn(process.execPath, ['server.mjs'], {
    cwd: ROOT,
    env: {
      ...process.env,
      ...env,
      PORT: String(port), HOST: '127.0.0.1', NODE_ENV: 'development',
      ALLOW_DEMO_LOGIN: 'true', ALLOW_LOCAL_CODE_EXECUTION: 'false', JUDGE0_URL: '', JUDGE0_API_KEY: '', OCR_API_KEY: '',
      LOAD_TEST_STUDENTS: String(STUDENTS), LOAD_TEST_BATCHES: String(BATCHES)
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  copies.push(child);
  let log = '';
  child.stdout.on('data', d => { log += d; });
  child.stderr.on('data', d => { log += d; });
  child.log = () => log;
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 300; i++) {
    if (child.exitCode !== null) break;
    try { await fetch(`${base}/api/health`); return base; } catch { await sleep(200); }
  }
  throw new Error(`The app did not start on port ${port}:\n${log.slice(-2000)}`);
}

// The load balancer: each request to the next copy in turn, or with --balance sticky, the
// same signed-in user always to the same copy.
let turn = 0;
function startBalancer(bases) {
  return new Promise(resolve => {
    const srv = http.createServer(async (req, res) => {
      const auth = req.headers.authorization || '';
      let i = turn++ % bases.length;
      if (auth && BALANCE === 'sticky') { let h = 0; for (const c of auth) h = (h * 31 + c.charCodeAt(0)) >>> 0; i = h % bases.length; }
      const target = new URL(req.url, bases[i]);
      const out = http.request(target, { method: req.method, headers: { ...req.headers, host: target.host } }, up => {
        res.writeHead(up.statusCode, up.headers);
        up.pipe(res);
      });
      out.on('error', () => { res.statusCode = 502; res.end('{}'); });
      req.pipe(out);
    });
    srv.keepAliveTimeout = 30_000;
    fakes.push(srv);
    srv.listen(PORT, '127.0.0.1', () => resolve(`http://127.0.0.1:${PORT}`));
  });
}

let copyBases = [];
async function startApp(env) {
  const shared = { ...env, JWT_SECRET: randomBytes(32).toString('hex') };
  if (INSTANCES <= 1) {
    // Never a database: the load-test students exist only in this process's memory.
    copyBases = [await startCopy({ ...shared, DATABASE_URL: '' }, PORT)];
    return copyBases[0];
  }
  const db = { ...shared, DATABASE_URL, DATABASE_SSL: 'false', MULTI_INSTANCE: 'true', LOAD_TEST_LOCAL_DATABASE: 'true', DB_POOL_MAX: '10' };
  // The first copy fills the empty database; the others then load it, as on a real cluster.
  copyBases = [await startCopy({ ...db, INSTANCE_ID: 'copy-1' }, PORT + 1)];
  for (let i = 2; i <= INSTANCES; i++) copyBases.push(await startCopy({ ...db, INSTANCE_ID: `copy-${i}` }, PORT + i));
  return startBalancer(copyBases);
}
function serverMemoryMb() {
  try {
    let total = 0;
    for (const c of copies) {
      const m = /VmRSS:\s+(\d+)/.exec(readFileSync(`/proc/${c.pid}/status`, 'utf8'));
      if (m) total += Number(m[1]);
    }
    return total ? Math.round(total / 1024) : null;
  } catch { return null; }
}

// With several copies: after a short pause every copy must show the same lab, sessions and
// marks. Returns a line for the report.
async function sameOnEveryCopy(fac) {
  if (copyBases.length < 2) return null;
  await sleep(3000);
  const views = [];
  for (const base of copyBases) {
    const sessions = await call(base, 'check', '/api/faculty/labs/lab-1/sessions', { token: fac });
    const sheet = await call(base, 'check', '/api/faculty/labs/lab-1/marks-sheet', { token: fac });
    views.push(JSON.stringify([sessions.data, sheet.data], null, 1));
  }
  const same = views.every(v => v === views[0]);
  if (!same) {
    const [a, b] = [views[0].split('\n'), views.find(v => v !== views[0]).split('\n')];
    const at = a.findIndex((line, i) => line !== b[i]);
    console.log(`First difference, line ${at}:\n  ${a.slice(Math.max(0, at - 3), at + 2).join('\n  ')}\n  ---\n  ${b.slice(Math.max(0, at - 3), at + 2).join('\n  ')}`);
  }
  return `${copyBases.length} copies; after the test every copy showed ${same ? 'the same' : 'DIFFERENT'} sessions and marks sheet.`;
}

// ---------------------------------------------------------------- measuring
let samples = [];
// Each signed-in user's cookies, as their browser would keep them (the copies use one to say
// which saved change the user has seen).
const jars = new Map();
async function call(base, step, path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (token && jars.get(token)) headers.Cookie = jars.get(token);
  const t0 = performance.now();
  let status = 0;
  let data = {};
  try {
    const res = await fetch(base + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
    status = res.status;
    const set = res.headers.getSetCookie?.() || [];
    if (token && set.length) jars.set(token, set.map(c => c.split(';')[0]).join('; '));
    data = await res.json().catch(() => ({}));
  } catch (err) {
    data = { error: err.message };
  }
  samples.push({ step, ms: performance.now() - t0, status, at: Date.now() });
  return { status, data };
}
const q = (sorted, p) => sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))] : 0;
function summarise(list, startedAt, endedAt) {
  const ms = list.map(s => s.ms).sort((a, b) => a - b);
  const errors = list.filter(s => s.status === 0 || s.status >= 400);
  const byStatus = {};
  for (const e of errors) byStatus[e.status || 'network'] = (byStatus[e.status || 'network'] || 0) + 1;
  return {
    requests: list.length,
    seconds: (endedAt - startedAt) / 1000,
    rps: list.length / Math.max(0.001, (endedAt - startedAt) / 1000),
    p50: q(ms, 0.5), p95: q(ms, 0.95), p99: q(ms, 0.99), max: ms.at(-1) || 0,
    errors: errors.length, byStatus
  };
}
function stepTable(list) {
  const steps = [...new Set(list.map(s => s.step))];
  return steps.map(step => ({ step, ...summarise(list.filter(s => s.step === step), 0, 1) }));
}

// ---------------------------------------------------------------- student journeys
const CODE_OK = 'MAX\n# reads three numbers and prints the largest';
const CODE_WRONG = 'WRONG\n# first try';

async function signIn(base, n) {
  const r = await call(base, 'sign in', '/api/auth/login', { method: 'POST', body: { email: loadTestEmail(n), password: LOAD_TEST_PASSWORD } });
  return r.data.token;
}

// Typing: the editor autosaves a few times while the student writes.
async function saveCode(base, token, key, code) {
  for (let i = 1; i <= 3; i++) {
    await think();
    await call(base, 'autosave code', '/api/drafts', { method: 'PUT', token, body: { ...key, code: code.slice(0, Math.ceil(code.length * i / 3)) } });
  }
}

async function labJourney(base, n, expId, outcome) {
  const token = await signIn(base, n);
  if (!token) return outcome.failed++;
  await think();
  await call(base, 'list labs', '/api/student/labs', { token });
  await call(base, 'open lab', '/api/student/labs/lab-1', { token });
  await think();
  const open = await call(base, 'open experiment', `/api/student/labs/lab-1/experiments/${expId}`, { token });
  const qid = open.data.question?.id || `exp:${expId}`;
  await call(base, 'load saved code', `/api/drafts?questionId=${encodeURIComponent(qid)}&language=python`, { token });
  await saveCode(base, token, { questionId: qid, language: 'python' }, CODE_WRONG);
  await call(base, 'run code (wrong)', '/api/compiler/evaluate', { method: 'POST', token, body: { experimentId: expId, code: CODE_WRONG } });
  await saveCode(base, token, { questionId: qid, language: 'python' }, CODE_OK);
  const sub = await call(base, 'run code (correct)', '/api/compiler/evaluate', { method: 'POST', token, body: { experimentId: expId, code: CODE_OK } });
  await call(base, 'lab journey', '/api/student/labs/lab-1/stages', { token });
  if (open.status === 200 && sub.data.scorePct === 100) outcome.passed++; else outcome.failed++;
}

async function examJourney(base, n, examIdOf, outcome) {
  const token = await signIn(base, n);
  if (!token) return outcome.failed++;
  await think();
  const stages = await call(base, 'exam list', '/api/student/labs/lab-1/stages', { token });
  const exam = (stages.data.exams || []).find(x => x.state === 'OPEN');
  if (!exam || exam.id !== examIdOf) return outcome.failed++;
  const started = await call(base, 'start exam', `/api/student/lab-exams/${exam.id}/start`, { method: 'POST', token });
  const expId = started.data.attempt?.experimentId;
  if (!expId) return outcome.failed++;
  const open = await call(base, 'open exam question', `/api/student/labs/lab-1/experiments/${expId}?labExamId=${exam.id}`, { token });
  await saveCode(base, token, { questionId: open.data.question?.id || `exp:${expId}`, labExamId: exam.id, language: 'python' }, CODE_OK);
  const run = await call(base, 'exam run code', '/api/compiler/evaluate', { method: 'POST', token, body: { experimentId: expId, code: CODE_OK, labExamId: exam.id, mode: 'LAB_EXAM' } });
  await call(base, 'proctoring event', '/api/exam/log-activity', { method: 'POST', token, body: { assessmentId: `labexam:${exam.id}`, eventType: 'TAB_SWITCH' } });
  await think();
  const done = await call(base, 'hand in', `/api/student/lab-exams/${exam.id}/hand-in`, { method: 'POST', token });
  if (run.data.scorePct === 100 && done.data.status === 'SUBMITTED') outcome.passed++; else outcome.failed++;
}

// Every student of the slot arrives at a random moment within the ramp.
async function runSlot(students, journey) {
  const outcome = { passed: 0, failed: 0 };
  const before = samples.length;
  const startedAt = Date.now();
  runner.maxInFlight = 0;
  await Promise.all(students.map(async n => {
    await sleep(Math.random() * RAMP_S * 1000);
    try { await journey(n, outcome); } catch { outcome.failed++; }
  }));
  const endedAt = Date.now();
  const list = samples.slice(before);
  return { ...summarise(list, startedAt, endedAt), students: students.length, ...outcome, runnerPeak: runner.maxInFlight, memoryMb: serverMemoryMb(), steps: stepTable(list) };
}

// ---------------------------------------------------------------- main
const fmt = x => (typeof x === 'number' ? (Number.isInteger(x) ? String(x) : x.toFixed(0)) : String(x));

async function main() {
  const groq = await fakeGroq();
  const piston = await fakeRunner();
  console.log(INSTANCES > 1
    ? `Starting ${INSTANCES} copies of the app sharing ${DATABASE_URL}, behind a ${BALANCE} load balancer on port ${PORT}, with ${STUDENTS} test students in ${BATCHES} batches...`
    : `Starting an in-memory copy of the app on port ${PORT} with ${STUDENTS} test students in ${BATCHES} batches...`);
  const base = await startApp({ GROQ_API_KEY: 'load-test-fake', GROQ_API_URL: `${groq}/chat`, PISTON_URL: piston });
  const fac = (await call(base, 'setup', '/api/auth/login', { method: 'POST', body: { email: 'faculty@gmail.com', password: '1122' } })).data.token;
  if (!fac) throw new Error('Faculty could not sign in to the test copy.');

  // 1. Syllabus, answer keys, timetable.
  const pages = ['List of Experiments:\nWeek 1:\nWrite a program to find the largest of three numbers.\nWeek 2:\nWrite a program to find the largest of three integers read from input.\nText Books:\n1. Python, Someone.'];
  const ext = await call(base, 'setup', '/api/faculty/syllabus/extract', { method: 'POST', token: fac, body: { labId: 'lab-1', pageTexts: pages, fileName: 'load-test.pdf' } });
  await call(base, 'setup', `/api/faculty/syllabus/${ext.data.syllabus.id}/confirm`, { method: 'POST', token: fac });
  const exps = (await call(base, 'setup', '/api/faculty/labs/lab-1/answer-keys', { token: fac })).data.experiments;
  for (const e of exps) {
    const k = await call(base, 'setup', `/api/faculty/experiments/${e.id}/answer-key/generate`, { method: 'POST', token: fac });
    if (k.data.key?.status !== 'READY') throw new Error(`Test cases for ${e.title} were not prepared: ${JSON.stringify(k.data)}`);
  }
  const csv = readFileSync(TIMETABLE, 'utf8');
  const threeWeeksAgo = new Date(Date.now() - 21 * 864e5 + 330 * 60_000).toISOString().slice(0, 10);
  const up = await call(base, 'setup', '/api/faculty/labs/lab-1/timetable', { method: 'POST', token: fac, body: { csv, fromDate: threeWeeksAgo } });
  if (up.status !== 201) throw new Error(`Timetable upload failed: ${JSON.stringify(up.data)}`);
  const classes = (await call(base, 'setup', '/api/faculty/labs/lab-1/sessions', { token: fac })).data.students;
  const studentsOf = classId => classes.filter(s => s.classId === classId).map(s => Number(s.id.replace('usr-lt-', ''))).filter(Number.isFinite);
  // A batch with more than one weekly slot is tested once, at its first slot (where its
  // slot-wise exam goes too): a second internal exam or an overlapping session for the same
  // batch would rightly be refused.
  const seen = new Set();
  const slots = up.data.slots
    .map(s => ({ ...s, classIds: s.classIds.filter(c => !seen.has(c) && seen.add(c)) }))
    .filter(s => s.classIds.length)
    .map(s => ({ ...s, label: `${s.day} ${s.start}-${s.end}`, students: s.classIds.flatMap(studentsOf) }));
  console.log(`Timetable: ${up.data.sessions} lab sessions made for ${slots.length} slots: ${slots.map(s => `${s.label} (${s.students.length} students)`).join(', ')}.`);
  samples = [];

  // 2. Exam day, slot by slot: each batch's exam opens in its own slot.
  const results = { exam: [], lab: [], peak: null };
  for (const slot of ONLY_PEAK ? [] : slots) {
    const examOf = {};
    for (const classId of slot.classIds) {
      const r = await call(base, 'setup', '/api/faculty/labs/lab-1/exams', { method: 'POST', token: fac, body: { kind: 'INTERNAL', classId, startsAt: new Date(Date.now() - 30_000).toISOString(), durationMinutes: 180, marks: 20 } });
      if (r.status !== 201) throw new Error(`Could not open the exam for ${classId}: ${JSON.stringify(r.data)}`);
      examOf[classId] = r.data.exam.id;
    }
    const classOf = Object.fromEntries(slot.classIds.flatMap(c => studentsOf(c).map(n => [n, c])));
    process.stdout.write(`Exam day, ${slot.label}: ${slot.students.length} students... `);
    const r = await runSlot(slot.students, (n, o) => examJourney(base, n, examOf[classOf[n]], o));
    console.log(`p95 ${fmt(r.p95)} ms, ${r.errors} errors, ${r.passed}/${r.students} handed in a full-marks answer.`);
    results.exam.push({ slot: slot.label, ...r });
  }

  // 3. Lab day, slot by slot: a session opens experiment 1 for that slot's batches.
  for (const slot of slots) {
    for (const classId of slot.classIds) {
      const r = await call(base, 'setup', '/api/faculty/labs/lab-1/sessions', { method: 'POST', token: fac, body: { mode: 'SINGLE', classId, experimentId: exps[0].id, startsAt: new Date(Date.now() - 30_000).toISOString(), durationMinutes: 180 } });
      if (r.status !== 201) throw new Error(`Could not open the session for ${classId}: ${JSON.stringify(r.data)}`);
    }
    if (ONLY_PEAK) continue;
    process.stdout.write(`Lab day, ${slot.label}: ${slot.students.length} students... `);
    const r = await runSlot(slot.students, (n, o) => labJourney(base, n, exps[0].id, o));
    console.log(`p95 ${fmt(r.p95)} ms, ${r.errors} errors, ${r.passed}/${r.students} passed all test cases.`);
    results.lab.push({ slot: slot.label, ...r });
  }

  // 4. Peak: everyone at once (every batch's session from lab day is still open).
  if (PEAK) {
    const everyone = slots.flatMap(s => s.students);
    process.stdout.write(`Peak, all ${everyone.length} students at once... `);
    const r = await runSlot(everyone, (n, o) => labJourney(base, n, exps[0].id, o));
    console.log(`p95 ${fmt(r.p95)} ms, ${r.errors} errors, ${r.passed}/${r.students} passed.`);
    results.peak = { slot: 'All slots together', ...r };
  }

  results.cluster = await sameOnEveryCopy(fac);
  if (results.cluster) console.log(results.cluster);
  writeFileSync(OUT, report(results, slots));
  writeFileSync(OUT.replace(/\.md$/, '') + '.json', JSON.stringify({ settings: { STUDENTS, BATCHES, RAMP_S, THINK_S, RUNNER_MS }, results }, null, 2));
  console.log(`\nReport written to ${OUT}`);
}

function report(results, slots) {
  const row = r => `| ${r.slot} | ${r.students} | ${r.requests} | ${r.rps.toFixed(1)} | ${fmt(r.p50)} | ${fmt(r.p95)} | ${fmt(r.p99)} | ${fmt(r.max)} | ${r.errors} | ${r.passed}/${r.students} | ${r.runnerPeak} | ${r.memoryMb ?? 'n/a'} |`;
  const head = '| Slot | Students | Requests | Req/s | p50 ms | p95 ms | p99 ms | Max ms | Errors | Completed | Runner peak | Memory MB |\n|---|---|---|---|---|---|---|---|---|---|---|---|';
  const steps = list => {
    const all = list.flatMap(r => r.steps.map(s => ({ ...s })));
    const names = [...new Set(all.map(s => s.step))];
    return '| Step | Requests | p50 ms | p95 ms | Max ms | Errors |\n|---|---|---|---|---|---|\n' + names.map(name => {
      const mine = all.filter(s => s.step === name);
      const worst = k => Math.max(...mine.map(s => s[k]));
      return `| ${name} | ${mine.reduce((a, s) => a + s.requests, 0)} | ${fmt(worst('p50'))} | ${fmt(worst('p95'))} | ${fmt(worst('max'))} | ${mine.reduce((a, s) => a + s.errors, 0)} |`;
    }).join('\n');
  };
  return `# Slot-wise load test

Run ${new Date().toISOString()} on ${INSTANCES > 1 ? `${INSTANCES} copies of the app sharing one PostgreSQL database behind a ${BALANCE} load balancer` : 'an in-memory copy of the app (no database)'}, with fake code runner and AI.${results.cluster ? `\n${results.cluster}` : ''}
${STUDENTS} students in ${BATCHES} batches; timetable slots: ${slots.map(s => `${s.label} (${s.students.length})`).join(', ')}.
Students arrive over ${RAMP_S} s and pause about ${THINK_S} s between steps. The fake runner takes ${RUNNER_MS} ms per test case.
"Runner peak" is the most code runs the runner had to handle at the same moment.

## Exam day (each batch's exam in its own slot)
${head}
${results.exam.map(row).join('\n')}

${steps(results.exam)}

## Lab day (each slot's batches in their lab session)
${head}
${results.lab.map(row).join('\n')}

${steps(results.lab)}
${results.peak ? `
## Peak (all students at once)
${head}
${row(results.peak)}

${steps([results.peak])}
` : ''}`;
}

main()
  .catch(err => { console.error(err.message); process.exitCode = 1; })
  .finally(() => { copies.forEach(c => c.kill()); fakes.forEach(s => s.close()); });
