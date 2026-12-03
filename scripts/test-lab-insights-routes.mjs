// Lab dashboards and AI insights through the real server.
// Run: node --test scripts/test-lab-insights-routes.mjs
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import http from 'node:http';

const servers = [];
const fakes = [];
after(() => { servers.forEach(p => p.kill()); fakes.forEach(s => s.close()); });

// "Programs" are names of functions; the fake sandbox runs the function on stdin.
const IMPL = {
  MAX: s => String(Math.max(...s.trim().split(/\s+/).map(Number))),
  FIRST: s => String(Number(s.trim().split(/\s+/)[0])),
  WRONG: () => '0'
};
const INPUTS = Array.from({ length: 12 }, (_, i) => `${i} ${i * 3} ${i + 1}`);
let programsToReturn = [];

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

const fakeGroq = () => listen(body => {
  const prompt = body.messages.at(-1).content;
  const content = /lab report/.test(prompt)
    ? JSON.stringify({ summary: 'Your labs are moving well. One student may need support.', recommendations: ['Recap loops on Monday', 'Confirm the waiting viva marks'] })
    : /test inputs/.test(prompt)
    ? JSON.stringify({ inputFormat: 'three integers', outputFormat: 'the largest', needsInput: true, multipleCorrectAnswers: false, inputs: INPUTS })
    : /viva questions/.test(prompt)
      ? JSON.stringify({ questions: Array.from({ length: 6 }, (_, i) => ({ text: `Viva question ${i + 1}?` })) })
      : /Viva transcript/.test(prompt)
        ? JSON.stringify({ scores: [1, 1, 1, 0.5, 0.5, 0].map(score => ({ score, feedback: 'Good thinking.' })), overall: 'You explained your approach clearly.' })
        : JSON.stringify({ code: 'MAX' });
  return { choices: [{ message: { content } }] };
});
const fakePiston = () => listen(body => {
  const code = body.files[0].content.trim().split('\n')[0];
  const fn = IMPL[code];
  return fn ? { run: { stdout: fn(body.stdin) + '\n', stderr: '', code: 0 } } : { run: { stdout: '', stderr: 'NameError', code: 1 } };
});

async function startServer(port, env) {
  const proc = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATABASE_URL: '', NODE_ENV: 'development', JWT_SECRET: 'test-secret-for-lab-insights-suite-0123456', ALLOW_DEMO_LOGIN: 'true', ALLOW_LOCAL_CODE_EXECUTION: 'false', OCR_API_KEY: '', JUDGE0_URL: '', ...env },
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
const PAGES = ['List of Experiments:\nWeek 1:\nWrite a program to find the largest of three numbers.\nWeek 2:\nWrite a program to print the Fibonacci series up to n terms.\nText Books:\n1. Python, Someone.'];



const CODE_OK = 'MAX\n# reads three numbers and prints the largest';

test('faculty, HOD and management each see their own lab dashboard; reports are written weekly', async () => {
  const groq = await fakeGroq();
  const piston = await fakePiston();
  const base = await startServer(3250, { GROQ_API_KEY: 'test-key', GROQ_API_URL: `${groq}/chat`, PISTON_URL: piston });
  const fac = await token(base, 'faculty@gmail.com');
  const hod = await token(base, 'hod@gmail.com');
  const mgmt = await token(base, 'management@gmail.com');
  const admin = await token(base, 'smn@gmail.com');
  const student = await token(base, 'student@gmail.com');
  assert.ok(mgmt, 'management can sign in');

  const ext = await call(base, '/api/faculty/syllabus/extract', { method: 'POST', token: fac, body: { labId: 'lab-1', pageTexts: PAGES, fileName: 'p.pdf' } });
  await call(base, `/api/faculty/syllabus/${ext.data.syllabus.id}/confirm`, { method: 'POST', token: fac });
  const exps = (await call(base, '/api/faculty/labs/lab-1/answer-keys', { token: fac })).data.experiments;
  for (const e of exps) await call(base, `/api/faculty/experiments/${e.id}/answer-key/generate`, { method: 'POST', token: fac });
  // Two Re-practice decisions for one student.
  for (const e of exps) await call(base, '/api/faculty/labs/lab-1/approvals', { method: 'POST', token: fac, body: { experimentId: e.id, studentIds: ['usr-student-02'], decision: 'REPRACTICE' } });

  const mine = await call(base, '/api/lab-dashboard', { token: fac });
  assert.equal(mine.status, 200, JSON.stringify(mine.data));
  assert.equal(mine.data.audience, 'FACULTY');
  assert.ok(mine.data.labs.every(l => l.facultyId === 'usr-faculty'));
  const lab1 = mine.data.labs.find(l => l.labId === 'lab-1');
  assert.equal(lab1.repractice, 2);
  assert.deepEqual(lab1.support.map(s => s.id), ['usr-student-02']);
  assert.ok(mine.data.insights.some(n => /may need extra support/.test(n.text)));
  assert.equal(mine.data.aiReport, null);

  const dept = await call(base, '/api/lab-dashboard', { token: hod });
  assert.equal(dept.data.audience, 'HOD');
  assert.ok(dept.data.labs.length > mine.data.labs.length, 'the HOD sees every lab in the department');
  assert.ok(dept.data.byFaculty.some(f => f.id === 'usr-faculty'));

  const college = await call(base, '/api/lab-dashboard', { token: mgmt });
  assert.equal(college.data.audience, 'MANAGEMENT');
  assert.ok(college.data.byDepartment.length >= 1);
  const lab1m = college.data.labs.find(l => l.labId === 'lab-1');
  assert.deepEqual([lab1m.support.length, lab1m.supportCount], [0, 1], 'management sees how many, not who');

  assert.equal((await call(base, '/api/lab-dashboard', { token: student })).status, 403);

  // The AI report, on demand and weekly.
  const ai = await call(base, '/api/lab-dashboard/ai-report', { method: 'POST', token: fac });
  assert.equal(ai.status, 200, JSON.stringify(ai.data));
  assert.match(ai.data.aiReport.summary, /moving well/);
  assert.equal((await call(base, '/api/lab-dashboard', { token: fac })).data.aiReport.recommendations.length, 2);

  assert.equal((await call(base, '/api/automation/lab-insights/weekly', { method: 'POST', token: fac })).status, 403);
  const weekly = await call(base, '/api/automation/lab-insights/weekly', { method: 'POST', token: admin });
  assert.equal(weekly.status, 200, JSON.stringify(weekly.data));
  const byEmail = Object.fromEntries(weekly.data.reports.map(r => [r.email, r]));
  for (const email of ['faculty@gmail.com', 'hod@gmail.com', 'management@gmail.com']) assert.ok(byEmail[email], `${email} gets a report`);
  assert.match(byEmail['hod@gmail.com'].summary, /moving well/);
  assert.ok(!weekly.data.reports.some(r => r.email === 'student@gmail.com'));

  // Only a super admin creates management accounts.
  const made = await call(base, '/api/users', { method: 'POST', token: hod, body: { email: 'principal2@x.edu', fullName: 'P', role: 'MANAGEMENT' } });
  assert.equal(made.status, 403);
});
