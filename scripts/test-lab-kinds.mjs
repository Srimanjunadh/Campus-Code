// SQL, shell and faculty-checked experiments: the guess, the SQL plumbing, and the routes.
// Run: node --test scripts/test-lab-kinds.mjs
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import http from 'node:http';
import { guessKind, kindOf, sqlSource, sqlOutputMatches, SQL_CODE_MARK } from '../lib/lab-kinds.mjs';
import { parseSpec, matcherFor, answerLanguage } from '../lib/answer-key.mjs';

test('the kind is guessed from the experiment text, and faculty can override it', () => {
  assert.equal(guessKind({ title: 'Write a program to find the largest of three numbers.' }), 'PROGRAM');
  assert.equal(guessKind({ title: 'Implement CRC-12 error detection.' }), 'PROGRAM');
  assert.equal(guessKind({ title: 'Write SQL queries using joins on the EMP and DEPT tables.' }), 'SQL');
  assert.equal(guessKind({ title: 'List the employees who joined after 2020.' }, 'DBMS Lab'), 'SQL');
  assert.equal(guessKind({ title: 'Write a shell script to count the lines in a file.' }), 'SHELL');
  assert.equal(guessKind({ title: 'Implement a chat application using TCP sockets (client and server).' }), 'MANUAL');
  assert.equal(guessKind({ title: 'Configure a network topology using Packet Tracer.' }), 'MANUAL');
  assert.equal(guessKind({ title: 'Write a PL/SQL block with a cursor.' }), 'MANUAL');
  assert.equal(kindOf({ title: 'Write SQL queries.', kind: 'MANUAL' }), 'MANUAL');
  assert.equal(kindOf({ title: 'Write SQL queries.', kind: 'NONSENSE' }), 'SQL');
});

test("the student's SQL goes between the database and the checking queries", () => {
  const input = `CREATE TABLE t(a);\nINSERT INTO t VALUES (1);\n${SQL_CODE_MARK}\nSELECT * FROM t;`;
  const src = sqlSource(input, 'INSERT INTO t VALUES (2)');
  assert.ok(src.indexOf('INSERT INTO t VALUES (1)') < src.indexOf('INSERT INTO t VALUES (2)'));
  assert.ok(src.indexOf('INSERT INTO t VALUES (2)') < src.indexOf('SELECT * FROM t'));
  assert.equal(src.includes(SQL_CODE_MARK), false);
  assert.equal(sqlSource('CREATE TABLE t(a);', 'SELECT 1;'), 'CREATE TABLE t(a);\nSELECT 1;\n');
});

test('SQL rows match in any order unless the task asks for one', () => {
  assert.equal(sqlOutputMatches('b|2\na|1\n', 'a|1\nb|2'), true);
  assert.equal(sqlOutputMatches('b|2\na|1', 'a|1\nb|2', { ordered: true }), false);
  assert.equal(sqlOutputMatches('a|1  \r\n\n', 'a|1'), true);
  assert.equal(sqlOutputMatches('a|1', 'a|1\na|1'), false);
  assert.equal(matcherFor({ kind: 'SQL', spec: { orderMatters: false } })('y\nx', 'x\ny'), true);
  assert.equal(matcherFor({ kind: 'PROGRAM' })('y\nx', 'x\ny'), false);
  assert.equal(answerLanguage('SQL'), 'sql');
  assert.equal(answerLanguage('SHELL'), 'bash');
  assert.equal(answerLanguage('PROGRAM'), 'python');
});

test('a SQL spec becomes one database per data set', () => {
  const { spec } = parseSpec(JSON.stringify({ schema: 'CREATE TABLE emp(name, sal);', datasets: ["INSERT INTO emp VALUES ('a',1);", "INSERT INTO emp VALUES ('a',1);", ''], check: '', orderMatters: true }), 'SQL');
  assert.equal(spec.inputs.length, 2, 'a repeated data set is kept once');
  assert.ok(spec.inputs[0].includes(SQL_CODE_MARK));
  assert.equal(spec.orderMatters, true);
  assert.match(spec.inputFormat, /CREATE TABLE emp/);
});

// ---- Through the real server, with a fake AI and a fake sandbox ----

const servers = [];
const fakes = [];
after(() => { servers.forEach(p => p.kill()); fakes.forEach(s => s.close()); });

function listen(handler) {
  return new Promise(resolve => {
    const srv = http.createServer(async (req, res) => {
      let body = '';
      for await (const chunk of req) body += chunk;
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify(handler(JSON.parse(body || '{}'))));
    });
    fakes.push(srv);
    srv.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${srv.address().port}`));
  });
}

// "SQL" and "scripts" are names; the fake sandbox acts them out.
const DATASETS = Array.from({ length: 10 }, (_, i) => Array.from({ length: i % 4 + 1 }, (_, j) => `INSERT INTO emp VALUES ('e${i}${j}', ${(i + j) * 100});`).join('\n'));
const NUMS = Array.from({ length: 12 }, (_, i) => `${i} ${i * 3} ${i + 1}\n`);
const languagesRun = new Set();
const fakeGroq = () => listen(body => {
  const sys = body.messages[0].content;
  const user = body.messages.at(-1).content;
  if (/test databases/.test(sys)) return reply({ schema: 'CREATE TABLE emp(name TEXT, sal INT);', datasets: DATASETS, check: '', orderMatters: false, outputFormat: 'names' });
  if (/test data/.test(sys)) return reply({ inputFormat: 'three integers', outputFormat: 'the largest', needsInput: true, multipleCorrectAnswers: false, inputs: NUMS });
  if (/SQLite SQL/.test(sys)) return reply({ code: 'NAMES_ASC' });
  if (/bash scripts/.test(sys)) return reply({ code: 'MAX' });
  return reply({ code: /largest/.test(user) ? 'MAX' : 'MAX' });
});
const reply = data => ({ choices: [{ message: { content: JSON.stringify(data) } }] });
const fakePiston = () => listen(body => {
  languagesRun.add(body.language);
  const src = body.files[0].content;
  if (body.language === 'sqlite3') {
    const names = [...src.matchAll(/\('(\w+)', \d+\)/g)].map(m => m[1]);
    if (src.includes('NAMES_ASC')) return ok(names.join('\n'));
    if (src.includes('NAMES_DESC')) return ok([...names].reverse().join('\n'));
    return ok(names[0] || '');
  }
  const nums = String(body.stdin || '').trim().split(/\s+/).map(Number);
  if (src.trim() === 'MAX') return ok(String(Math.max(...nums)));
  return ok('0');
});
const ok = stdout => ({ run: { stdout: stdout + '\n', stderr: '', code: 0 } });

async function startServer(port, env) {
  const proc = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATABASE_URL: '', NODE_ENV: 'development', JWT_SECRET: 'test-secret-for-lab-kinds-suite-0123456789', ALLOW_DEMO_LOGIN: 'true', ALLOW_LOCAL_CODE_EXECUTION: 'false', OCR_API_KEY: '', JUDGE0_URL: '', ...env },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  servers.push(proc);
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 50; i++) {
    try { await fetch(`${base}/api/health`); return base; } catch { await new Promise(r => setTimeout(r, 200)); }
  }
  throw new Error(`server on ${port} did not start`);
}

async function call(base, path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(base + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}
const token = async (base, email) => (await call(base, '/api/auth/login', { method: 'POST', body: { email, password: '1122' } })).data.token;
const PAGES = ['List of Experiments:\nWeek 1:\nWrite SQL queries to list the names of all employees in the EMP table.\nWeek 2:\nWrite a shell script to find the largest of three numbers.\nWeek 3:\nImplement a chat application using TCP sockets with a client and a server.\nWeek 4:\nWrite a program to find the largest of three numbers.\nText Books:\n1. Networks, Someone.'];

test('SQL and shell labs are checked by running them; socket labs wait for faculty', async () => {
  const groq = await fakeGroq();
  const piston = await fakePiston();
  const base = await startServer(3258, { GROQ_API_KEY: 'test-key', GROQ_API_URL: `${groq}/chat`, PISTON_URL: piston });
  const fac = await token(base, 'faculty@gmail.com');
  const student = await token(base, 'student@gmail.com');

  const ext = await call(base, '/api/faculty/syllabus/extract', { method: 'POST', token: fac, body: { labId: 'lab-1', pageTexts: PAGES, fileName: 'p.pdf' } });
  await call(base, `/api/faculty/syllabus/${ext.data.syllabus.id}/confirm`, { method: 'POST', token: fac });
  const keys = (await call(base, '/api/faculty/labs/lab-1/answer-keys', { token: fac })).data;
  assert.deepEqual(keys.kinds.map(k => k.id), ['PROGRAM', 'SQL', 'SHELL', 'MANUAL']);
  const [sql, shell, chat, prog] = keys.experiments;
  assert.deepEqual([sql.kind, shell.kind, chat.kind, prog.kind], ['SQL', 'SHELL', 'MANUAL', 'PROGRAM']);

  // A faculty-checked experiment has nothing to prepare.
  const none = await call(base, `/api/faculty/experiments/${chat.id}/answer-key/generate`, { method: 'POST', token: fac });
  assert.equal(none.status, 409);

  const s = await call(base, `/api/faculty/experiments/${sql.id}/answer-key/generate`, { method: 'POST', token: fac });
  assert.equal(s.data.key.status, 'READY', JSON.stringify(s.data));
  const b = await call(base, `/api/faculty/experiments/${shell.id}/answer-key/generate`, { method: 'POST', token: fac });
  assert.equal(b.data.key.status, 'READY', JSON.stringify(b.data));
  assert.ok(languagesRun.has("sqlite3") && languagesRun.has("bash"), [...languagesRun].join());

  // The SQL experiment is open for the class now; faculty can try the others without a session.
  const r = await call(base, '/api/faculty/labs/lab-1/sessions', { method: 'POST', token: fac, body: { mode: 'SINGLE', classId: 'cls-1', experimentId: sql.id, startsAt: new Date(Date.now() - 60_000).toISOString(), durationMinutes: 120 } });
  assert.ok(r.status < 300, JSON.stringify(r.data));

  const sqlDetail = (await call(base, `/api/student/labs/lab-1/experiments/${sql.id}`, { token: student })).data.question;
  assert.equal(sqlDetail.language, 'sql');
  assert.match(sqlDetail.inputFormat, /CREATE TABLE emp/);

  // The editor may say Python; a SQL experiment runs as SQL. Row order does not matter.
  const right = await call(base, '/api/compiler/evaluate', { method: 'POST', token: student, body: { experimentId: sql.id, language: 'Python', code: 'NAMES_DESC' } });
  assert.equal(right.status, 200, JSON.stringify(right.data));
  assert.equal(right.data.scorePct, 100);
  const wrong = await call(base, '/api/compiler/evaluate', { method: 'POST', token: student, body: { experimentId: sql.id, language: 'SQL', code: 'FIRST_ONLY' } });
  assert.ok(wrong.data.scorePct < 100);

  const sh = await call(base, '/api/compiler/evaluate', { method: 'POST', token: fac, body: { experimentId: shell.id, language: 'Python', code: 'MAX' } });
  assert.equal(sh.data.scorePct, 100, JSON.stringify(sh.data));

  const manual = await call(base, '/api/compiler/evaluate', { method: 'POST', token: fac, body: { experimentId: chat.id, language: 'Java', code: 'class Server {}' } });
  assert.equal(manual.status, 200, JSON.stringify(manual.data));
  assert.equal(manual.data.manual, true);
  assert.equal(manual.data.scorePct, null);

  // Faculty can change how an experiment is checked until students have test cases.
  assert.equal((await call(base, `/api/faculty/experiments/${sql.id}/kind`, { method: 'PUT', token: fac, body: { kind: 'MANUAL' } })).status, 409);
  const changed = await call(base, `/api/faculty/experiments/${prog.id}/kind`, { method: 'PUT', token: fac, body: { kind: 'MANUAL' } });
  assert.equal(changed.status, 200);
  assert.equal((await call(base, `/api/faculty/experiments/${prog.id}/kind`, { method: 'PUT', token: fac, body: { kind: 'WHATEVER' } })).status, 400);
  assert.equal((await call(base, `/api/faculty/experiments/${prog.id}/kind`, { method: 'PUT', token: student, body: { kind: 'SQL' } })).status, 403);
  const after2 = (await call(base, '/api/faculty/labs/lab-1/answer-keys', { token: fac })).data.experiments;
  assert.equal(after2.find(e => e.id === prog.id).kind, 'MANUAL');
});
