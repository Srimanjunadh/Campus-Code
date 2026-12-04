// Where student code actually runs.
//
// Until now this had one real path and one unsafe one: Python ran as a child process on the
// web server with no isolation at all, and everything else went to the public
// ce.judge0.com, a free shared service with no agreement behind it. When it is slow, rate
// limited or down, a C or Java exam simply stops, and an institution's marks depend on a
// third party nobody is paying.
//
// This makes the runner a list of backends, tried in order, each with the same contract:
//
//   run({ language, code, stdin, timeoutMs }) -> { ok, stdout, stderr, compileOutput,
//                                                  status, exitCode, timeMs, backend }
//
// The institution's own Judge0 goes first, then its own Piston servers, then OneCompiler (paid
// per run), then the public service as the last resort, which says in the result that it was
// used. The unsafe host path only exists when it is explicitly switched on.
//
// Judge0 (GPL-3.0) is called over HTTP as a separate service and none of its code is in this
// repository, so its licence does not reach Campus Code. See sandbox/JUDGE0.md.

import { sqlSource } from './lab-kinds.mjs';

const DEFAULT_TIMEOUT = 10_000;

// One name per language, so a question written as "C++" and a submission saying "cpp" reach
// the same compiler.
export function canonicalLanguage(language) {
  const name = String(language || '').trim().toLowerCase();
  if (!name) return 'python';
  if (/^(py|python|python3)$/.test(name)) return 'python';
  if (/^(c\+\+|cpp|cxx|cplusplus)$/.test(name)) return 'cpp';
  if (/^c(99|11|17)?$/.test(name)) return 'c';
  if (/^java$/.test(name)) return 'java';
  if (/^(js|javascript|node|nodejs)$/.test(name)) return 'javascript';
  if (/^(ts|typescript)$/.test(name)) return 'typescript';
  if (/^(sql|sqlite|sqlite3)$/.test(name)) return 'sql';
  if (/^(bash|sh|shell)$/.test(name)) return 'bash';
  return name;
}

// Piston names a language and a version. These are the versions the bundled
// docker-compose installs; `piston.versions` on the runner reports what a server really has.
const PISTON = {
  python: { language: 'python', version: '3.12.0', file: 'main.py' },
  c: { language: 'c', version: '10.2.0', file: 'main.c' },
  cpp: { language: 'c++', version: '10.2.0', file: 'main.cpp' },
  java: { language: 'java', version: '15.0.2', file: 'Main.java' },
  javascript: { language: 'javascript', version: '20.11.1', file: 'main.js' },
  // No extension here: Piston's TypeScript runtime adds `.ts` itself, and with one already
  // on the name every compile error a student reads is headed `main.ts.ts(1,7)`.
  typescript: { language: 'typescript', version: '5.0.3', file: 'main' },
  // For SQL and shell lab experiments (lib/lab-kinds.mjs).
  sql: { language: 'sqlite3', version: '3.36.0', file: 'main.sql' },
  bash: { language: 'bash', version: '5.2.0', file: 'main.sh' }
};

// Judge0 identifies a language by a number. These are Community Edition 1.13.1's ids. A server
// with other compilers installed can map its own with JUDGE0_LANGUAGE_IDS="python=92,cpp=76".
const JUDGE0 = { c: 50, cpp: 54, java: 62, python: 71, javascript: 63, typescript: 74, sql: 82, bash: 46 };

export function judge0LanguageIds(env = process.env) {
  const ids = { ...JUDGE0 };
  for (const pair of String(env.JUDGE0_LANGUAGE_IDS || '').split(',')) {
    const [name, id] = pair.split('=').map(x => x && x.trim());
    if (name && Number.isInteger(Number(id)) && Number(id) > 0) ids[canonicalLanguage(name)] = Number(id);
  }
  return ids;
}

// OneCompiler names a language by a string.
const ONECOMPILER = {
  python: { language: 'python', file: 'main.py' },
  c: { language: 'c', file: 'main.c' },
  cpp: { language: 'cpp', file: 'main.cpp' },
  java: { language: 'java', file: 'Main.java' },
  javascript: { language: 'javascript', file: 'main.js' },
  typescript: { language: 'typescript', file: 'main.ts' },
  sql: { language: 'sqlite', file: 'main.sql' },
  bash: { language: 'bash', file: 'main.sh' }
};

const blank = {
  ok: false, stdout: '', stderr: '', compileOutput: '', status: 'Unknown',
  exitCode: null, timeMs: 0, backend: null, sandboxed: false
};

// Every backend answers in this shape, so the callers never learn which one ran the code.
function normalise(partial, backend, startedAt, { sandboxed = true } = {}) {
  const out = { ...blank, ...partial, backend, sandboxed };
  out.stdout = String(out.stdout ?? '');
  out.stderr = String(out.stderr ?? '');
  out.compileOutput = String(out.compileOutput ?? '');
  out.timeMs = out.timeMs || (Date.now() - startedAt);
  out.ok = !out.compileOutput && !out.stderr && out.status !== 'Timed out';
  return out;
}

// A POST with a JSON body, or a GET when the body is null.
async function postJson(url, body, timeoutMs, headers = {}) {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), timeoutMs + 2_000);
  try {
    const res = await fetch(url, body === null ? { headers, signal: abort.signal } : {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: abort.signal
    });
    const text = await res.text();
    let json = null;
    try { json = text ? JSON.parse(text) : null; } catch { /* a proxy's HTML error page */ }
    return { status: res.status, ok: res.ok, json, text };
  } finally {
    clearTimeout(timer);
  }
}

// ----------------------------------------------------------------- self-hosted Piston
// Piston runs each submission in its own container with its own process, memory and time
// limits. It is the backend an institution should be using.
// `PISTON_BACKUP_URL` is a second Piston server (another machine in the college, or a
// hosted one), tried when the first is down, so an exam does not depend on one server.
export function pistonBackend(env = process.env, fetchJson = postJson, { urlKey = 'PISTON_URL', name = 'piston' } = {}) {
  const base = String(env[urlKey] || '').replace(/\/+$/, '');
  return {
    name,
    sandboxed: true,
    available: () => Boolean(base),
    supports: language => Boolean(PISTON[language]),
    async run({ language, code, stdin, timeoutMs }) {
      const startedAt = Date.now();
      const spec = PISTON[language];
      const res = await fetchJson(`${base}/api/v2/execute`, {
        language: spec.language,
        version: spec.version,
        files: [{ name: spec.file, content: code }],
        stdin: stdin || '',
        run_timeout: timeoutMs,
        compile_timeout: Math.max(timeoutMs, 10_000)
      }, timeoutMs);

      if (!res.ok || !res.json) {
        throw new Error(`Piston answered ${res.status}: ${String(res.text || '').slice(0, 200)}`);
      }
      const { run = {}, compile = {} } = res.json;
      const timedOut = run.signal === 'SIGKILL' && !run.stdout;
      return normalise({
        stdout: run.stdout,
        stderr: run.stderr,
        compileOutput: compile.code ? (compile.stderr || compile.output || '') : '',
        status: timedOut ? 'Timed out' : (compile.code ? 'Compilation error' : (run.code === 0 ? 'Accepted' : 'Runtime error')),
        exitCode: run.code ?? null
      }, name, startedAt);
    }
  };
}

// ------------------------------------------------------------ self-hosted or hosted Judge0
// Judge0 is the main runner: an institution runs it on its own Linux server (sandbox/JUDGE0.md).
// The cases of one submission go in one batch, and the runner asks for the results until all
// are finished, so 60 students submitting at once is 60 requests, not 60 times every case.
//
//   JUDGE0_URL             the server, e.g. http://10.0.0.5:2358
//   JUDGE0_AUTH_TOKEN      the AUTHN_TOKEN set in that server's judge0.conf (sent as X-Auth-Token)
//   JUDGE0_LANGUAGE_IDS    optional, e.g. "python=92" when the server has other compilers
//   JUDGE0_MAX_CONCURRENT  submissions this app keeps in flight at once (default 40); the rest wait
//   JUDGE0_QUEUE_TIMEOUT_MS  how long one may wait for a place (default 20 s) before the next
//                          runner is tried instead
//   JUDGE0_API_KEY, JUDGE0_API_HOST  only for a hosted Judge0 on RapidAPI
const JUDGE0_BATCH_SIZE = 20; // Judge0's own default MAX_SUBMISSION_BATCH_SIZE
const JUDGE0_FIELDS = 'token,stdout,stderr,compile_output,message,status,time,memory,exit_code';
const b64 = text => Buffer.from(String(text ?? ''), 'utf8').toString('base64');
const unb64 = text => (text ? Buffer.from(String(text), 'base64').toString('utf8') : '');
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

// At most `limit` at once; the rest wait their turn, and give up after `waitMs` so a backlog
// sends work to the next runner rather than making students wait without end.
export function createLimiter(limit, waitMs) {
  let active = 0;
  const queue = [];
  const next = () => {
    while (active < limit && queue.length) {
      const job = queue.shift();
      clearTimeout(job.timer);
      active++;
      job.resolve();
    }
  };
  return {
    get active() { return active; },
    get waiting() { return queue.length; },
    async use(fn) {
      if (active >= limit) {
        await new Promise((resolve, reject) => {
          const job = { resolve };
          job.timer = setTimeout(() => {
            queue.splice(queue.indexOf(job), 1);
            reject(new Error(`queue full: ${active} running and ${queue.length} more waiting for ${waitMs} ms`));
          }, waitMs);
          queue.push(job);
        });
      } else {
        active++;
      }
      try { return await fn(); } finally { active--; next(); }
    }
  };
}

function judge0Headers(env) {
  const headers = {};
  if (env.JUDGE0_AUTH_TOKEN) headers['X-Auth-Token'] = env.JUDGE0_AUTH_TOKEN;
  if (env.JUDGE0_API_KEY) headers['X-RapidAPI-Key'] = env.JUDGE0_API_KEY;
  if (env.JUDGE0_API_HOST) headers['X-RapidAPI-Host'] = env.JUDGE0_API_HOST;
  return headers;
}

// One finished Judge0 submission in the shape every backend answers in. Judge0's own failures
// (13 Internal Error, 14 Exec Format Error) are the server's fault, not the student's, so they
// throw and the next runner is tried.
function judge0Result(d, name, startedAt) {
  const id = d.status?.id;
  const described = d.status?.description || 'Unknown';
  if (id === 13 || id === 14) throw new Error(`Judge0 ${described}: ${unb64(d.message).slice(0, 200)}`);
  const status = id === 3 || id === 4 ? 'Accepted' : id === 5 ? 'Timed out' : id === 6 ? 'Compilation error' : described;
  let stderr = unb64(d.stderr);
  // A crash or a timeout with nothing on stderr must still fail the test case.
  if (!stderr && (id === 5 || (id >= 7 && id <= 12))) stderr = unb64(d.message) || described;
  return normalise({
    stdout: unb64(d.stdout),
    stderr,
    compileOutput: id === 6 ? (unb64(d.compile_output) || described) : '',
    status,
    exitCode: d.exit_code ?? null,
    timeMs: d.time ? Math.round(parseFloat(d.time) * 1000) : 0
  }, name, startedAt);
}

export function judge0Backend(env = process.env, fetchJson = postJson, { urlKey = 'JUDGE0_URL', name = 'judge0-self-hosted', pollMs = 300 } = {}) {
  const base = String(env[urlKey] || '').replace(/\/+$/, '');
  const label = base.includes('judge0.com') ? 'judge0-hosted' : name;
  const ids = judge0LanguageIds(env);
  const headers = judge0Headers(env);
  const limiter = createLimiter(
    Number(env.JUDGE0_MAX_CONCURRENT) > 0 ? Number(env.JUDGE0_MAX_CONCURRENT) : 40,
    Number(env.JUDGE0_QUEUE_TIMEOUT_MS) > 0 ? Number(env.JUDGE0_QUEUE_TIMEOUT_MS) : 20_000
  );

  async function runChunk({ language, code, inputs, timeoutMs }) {
    const startedAt = Date.now();
    // Judge0's defaults cap a run at 15 s of CPU and 20 s of wall time; asking for more is refused.
    const cpu = Math.min(Math.max(Math.ceil(timeoutMs / 1000), 1), 15);
    const wall = Math.min(cpu + 5, 20);
    const created = await fetchJson(`${base}/submissions/batch?base64_encoded=true`, {
      submissions: inputs.map(stdin => ({
        source_code: b64(code), language_id: ids[language], stdin: b64(stdin),
        cpu_time_limit: cpu, wall_time_limit: wall
      }))
    }, timeoutMs, headers);
    if (!created.ok || !Array.isArray(created.json)) {
      throw new Error(`Judge0 answered ${created.status}: ${String(created.text || '').slice(0, 200)}`);
    }
    const tokens = created.json.map(x => x.token);
    if (tokens.some(t => !t)) throw new Error(`Judge0 refused a submission: ${JSON.stringify(created.json).slice(0, 200)}`);

    // Every case is queued on the server; ask until all have finished, more slowly as time passes.
    const deadline = Date.now() + Math.max(timeoutMs, wall * 1000) * 3 + 30_000;
    let wait = pollMs;
    while (true) {
      await pause(wait);
      const res = await fetchJson(`${base}/submissions/batch?tokens=${tokens.join(',')}&base64_encoded=true&fields=${JUDGE0_FIELDS}`, null, 10_000, headers);
      if (!res.ok || !Array.isArray(res.json?.submissions)) {
        throw new Error(`Judge0 answered ${res.status}: ${String(res.text || '').slice(0, 200)}`);
      }
      const subs = res.json.submissions;
      if (subs.every(d => d && d.status && d.status.id > 2)) return subs.map(d => judge0Result(d, label, startedAt));
      if (Date.now() > deadline) throw new Error('Judge0 did not finish in time; its queue may be backed up');
      wait = Math.min(wait * 1.5, 2_000);
    }
  }

  const backend = {
    name: label,
    sandboxed: true,
    available: () => Boolean(base),
    supports: language => Boolean(ids[language]),
    get load() { return { running: limiter.active, waiting: limiter.waiting }; },
    // Every case of one submission, in order.
    async runBatch({ language, code, inputs, timeoutMs }) {
      return limiter.use(async () => {
        const out = [];
        for (let i = 0; i < inputs.length; i += JUDGE0_BATCH_SIZE) {
          out.push(...await runChunk({ language, code, inputs: inputs.slice(i, i + JUDGE0_BATCH_SIZE), timeoutMs }));
        }
        return out;
      });
    },
    async run({ language, code, stdin, timeoutMs }) {
      return (await backend.runBatch({ language, code, inputs: [stdin || ''], timeoutMs }))[0];
    }
  };
  return backend;
}

// Is the institution's Judge0 up, and how busy is it? For /api/sandbox/status and the lab-day
// check. Never throws; never returns the token.
export async function judge0Health(env = process.env, fetchJson = postJson) {
  const base = String(env.JUDGE0_URL || '').replace(/\/+$/, '');
  if (!base) return { configured: false };
  const headers = judge0Headers(env);
  try {
    const about = await fetchJson(`${base}/about`, null, 5_000, headers);
    if (!about.ok) return { configured: true, reachable: false, error: `Judge0 answered ${about.status}` };
    const out = { configured: true, reachable: true, version: about.json?.version || null };
    try {
      const workers = await fetchJson(`${base}/workers`, null, 5_000, headers);
      if (workers.ok && Array.isArray(workers.json)) {
        out.queued = workers.json.reduce((n, q) => n + (q.size || 0), 0);
        out.workers = workers.json.reduce((n, q) => n + (q.available || 0), 0);
        out.idleWorkers = workers.json.reduce((n, q) => n + (q.idle || 0), 0);
      }
    } catch { /* the queue figures are a nicety */ }
    return out;
  } catch (err) {
    return { configured: true, reachable: false, error: err.message };
  }
}

// ------------------------------------------------------------------------------ OneCompiler
// A paid service, charged per run: the fallback when the institution's own runners are down.
export function oneCompilerBackend(env = process.env, fetchJson = postJson) {
  const key = env.ONECOMPILER_API_KEY || '';
  const url = String(env.ONECOMPILER_URL || 'https://api.onecompiler.com/v1/run');
  return {
    name: 'onecompiler',
    sandboxed: true,
    available: () => Boolean(key),
    supports: language => Boolean(ONECOMPILER[language]),
    async run({ language, code, stdin }) {
      const startedAt = Date.now();
      const spec = ONECOMPILER[language];
      const res = await fetchJson(url, {
        language: spec.language, stdin: stdin || '', files: [{ name: spec.file, content: code }]
      }, DEFAULT_TIMEOUT * 3, { 'X-API-Key': key });
      const d = res.json;
      if (!res.ok || !d) throw new Error(`OneCompiler answered ${res.status}: ${String(res.text || '').slice(0, 200)}`);
      // E001 is the student's program running too long; every other error is the service's.
      const timedOut = /E001|timed? ?out/i.test(String(d.error || ''));
      if (d.error && !timedOut) throw new Error(`OneCompiler: ${String(d.error).slice(0, 200)}`);
      return normalise({
        stdout: d.stdout,
        stderr: d.stderr || d.exception || (timedOut ? 'Time limit exceeded' : ''),
        status: timedOut ? 'Timed out' : (d.exception || d.stderr) ? 'Runtime error' : 'Accepted',
        timeMs: d.executionTime || 0
      }, 'onecompiler', startedAt);
    }
  };
}

// --------------------------------------------------------------------- the unsafe local one
// Running a student's program on the web server is not a sandbox: it can read the server's
// files, reach the database and open sockets. It exists so a developer with no Docker can
// still work, and the result says `sandboxed: false` so nothing can pretend otherwise.
export function hostBackend(env = process.env, runOnHost) {
  return {
    name: 'host-process',
    sandboxed: false,
    available: () => env.ALLOW_LOCAL_CODE_EXECUTION === 'true' && typeof runOnHost === 'function',
    supports: language => language === 'python',
    async run({ code, stdin }) {
      const startedAt = Date.now();
      const res = await runOnHost(code, stdin);
      return normalise({
        stdout: res.stdout,
        stderr: res.stderr,
        compileOutput: res.exception || '',
        status: res.exception ? 'Runtime error' : 'Accepted',
        timeMs: res.executionTime
      }, 'host-process', startedAt, { sandboxed: false });
    }
  };
}

// The order matters: the institution's own Judge0, then its own Piston servers, then the one
// it pays for per run, then the free shared service, then, only if switched on, the unsafe path.
export function createRunner({ env = process.env, runOnHost, log = console, fetchJson, pollMs } = {}) {
  const backends = [
    judge0Backend(env, fetchJson, { pollMs }),
    pistonBackend(env, fetchJson),
    pistonBackend(env, fetchJson, { urlKey: 'PISTON_BACKUP_URL', name: 'piston-backup' }),
    oneCompilerBackend(env, fetchJson),
    judge0Backend(env, fetchJson, { urlKey: 'JUDGE0_PUBLIC_URL', name: 'judge0-hosted', pollMs }),
    hostBackend(env, runOnHost)
  ];

  // Tries each usable backend in turn with `attempt`, recording the ones that fail.
  async function firstThatWorks(wanted, attempt) {
    const tried = [];
    for (const backend of backends) {
      if (!backend.available() || !backend.supports(wanted)) continue;
      try {
        return { value: await attempt(backend), tried };
      } catch (err) {
        // A backend that is down is recorded and the next one is tried, so one service
        // failing does not stop an exam.
        tried.push({ backend: backend.name, error: err.message });
        log.error?.(`Runner ${backend.name} failed: ${err.message}`);
      }
    }
    return { value: null, tried };
  }

  function noRunner(wanted, tried) {
    return {
      ...blank,
      language: wanted,
      status: 'No runner available',
      stderr: tried.length
        ? `Every configured runner failed: ${tried.map(t => `${t.backend} (${t.error})`).join('; ')}`
        : `No runner is configured that can run ${wanted}. Set JUDGE0_URL or PISTON_URL.`,
      tried
    };
  }

  return {
    get backends() {
      return backends.map(b => ({ name: b.name, available: b.available(), sandboxed: b.sandboxed }));
    },

    // What a health check should say: whether any sandbox is configured at all.
    get posture() {
      const usable = backends.filter(b => b.available());
      const sandboxed = usable.filter(b => b.sandboxed);
      return {
        configured: usable.map(b => b.name),
        sandboxed: sandboxed.length > 0,
        warning: sandboxed.length ? null
          : 'No sandbox is configured. Student code will run unisolated on this server, or '
            + 'not at all. Set JUDGE0_URL or PISTON_URL.'
      };
    },

    // How busy the institution's Judge0 is from this app's side.
    get load() { return backends[0].load; },

    async run({ language, code, stdin = '', timeoutMs = DEFAULT_TIMEOUT }) {
      const wanted = canonicalLanguage(language);
      let source = String(code ?? '');
      if (!source.trim()) {
        return { ...blank, status: 'Nothing to run', stderr: 'There is no code to run.' };
      }
      // SQL has no stdin: a SQL test case is the database script the student's SQL runs in.
      if (wanted === 'sql') { source = sqlSource(stdin, source); stdin = ''; }
      const { value, tried } = await firstThatWorks(wanted,
        backend => backend.run({ language: wanted, code: source, stdin, timeoutMs }));
      return value ? { ...value, language: wanted, tried } : noRunner(wanted, tried);
    },

    // Every test case of one submission, on one backend, so a mark is never computed half on
    // one runner and half on another. Judge0 takes them as one batch; the others one by one.
    async runBatch({ language, code, inputs = [], timeoutMs = DEFAULT_TIMEOUT }) {
      const wanted = canonicalLanguage(language);
      const source = String(code ?? '');
      if (!source.trim()) {
        return inputs.map(() => ({ ...blank, status: 'Nothing to run', stderr: 'There is no code to run.' }));
      }
      if (!inputs.length) return [];
      const { value, tried } = await firstThatWorks(wanted, async backend => {
        if (wanted === 'sql') {
          const out = [];
          for (const input of inputs) out.push(await backend.run({ language: wanted, code: sqlSource(input, source), stdin: '', timeoutMs }));
          return out;
        }
        if (backend.runBatch) return backend.runBatch({ language: wanted, code: source, inputs, timeoutMs });
        const out = [];
        for (const stdin of inputs) out.push(await backend.run({ language: wanted, code: source, stdin, timeoutMs }));
        return out;
      });
      return value ? value.map(r => ({ ...r, language: wanted, tried })) : inputs.map(() => noRunner(wanted, tried));
    }
  };
}

export const LANGUAGES = Object.keys(PISTON);
