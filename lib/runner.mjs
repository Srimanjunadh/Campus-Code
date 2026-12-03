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
// A self-hosted sandbox goes first, the public service is the last resort and says in the
// result that it was used, and the unsafe host path only exists when it is explicitly
// switched on. Add a backend by adding it to BACKENDS; nothing else changes.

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
  typescript: { language: 'typescript', version: '5.0.3', file: 'main' }
};

// Judge0 identifies a language by a number. These are Community Edition's ids.
const JUDGE0 = { c: 50, cpp: 54, java: 62, python: 71, javascript: 63, typescript: 74 };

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

async function postJson(url, body, timeoutMs, headers = {}) {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), timeoutMs + 2_000);
  try {
    const res = await fetch(url, {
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
export function judge0Backend(env = process.env, fetchJson = postJson) {
  const base = String(env.JUDGE0_URL || '').replace(/\/+$/, '');
  const key = env.JUDGE0_API_KEY || '';
  const host = env.JUDGE0_API_HOST || '';
  return {
    name: base.includes('judge0.com') ? 'judge0-hosted' : 'judge0-self-hosted',
    sandboxed: true,
    available: () => Boolean(base),
    supports: language => Boolean(JUDGE0[language]),
    async run({ language, code, stdin, timeoutMs }) {
      const startedAt = Date.now();
      const headers = {};
      if (key) headers['X-RapidAPI-Key'] = key;
      if (host) headers['X-RapidAPI-Host'] = host;

      const res = await fetchJson(`${base}/submissions?base64_encoded=false&wait=true`, {
        source_code: code,
        language_id: JUDGE0[language],
        stdin: stdin || '',
        cpu_time_limit: Math.ceil(timeoutMs / 1000)
      }, timeoutMs, headers);

      if (!res.ok || !res.json) {
        throw new Error(`Judge0 answered ${res.status}: ${String(res.text || '').slice(0, 200)}`);
      }
      const d = res.json;
      const described = d.status ? d.status.description : 'Accepted';
      return normalise({
        stdout: d.stdout,
        stderr: d.stderr,
        compileOutput: d.compile_output || d.message || '',
        status: /time limit/i.test(described) ? 'Timed out' : described,
        exitCode: d.exit_code ?? null,
        timeMs: d.time ? Math.round(parseFloat(d.time) * 1000) : 0
      }, base.includes('judge0.com') ? 'judge0-hosted' : 'judge0-self-hosted', startedAt);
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

// The order matters: a sandbox an institution runs itself, then one it pays for, then the
// free shared service, then, only if switched on, the unsafe path.
export function createRunner({ env = process.env, runOnHost, log = console, fetchJson } = {}) {
  const backends = [
    pistonBackend(env, fetchJson),
    pistonBackend(env, fetchJson, { urlKey: 'PISTON_BACKUP_URL', name: 'piston-backup' }),
    judge0Backend(env, fetchJson),
    hostBackend(env, runOnHost)
  ];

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
            + 'not at all. Set PISTON_URL or JUDGE0_URL.'
      };
    },

    async run({ language, code, stdin = '', timeoutMs = DEFAULT_TIMEOUT }) {
      const wanted = canonicalLanguage(language);
      const source = String(code ?? '');
      if (!source.trim()) {
        return { ...blank, status: 'Nothing to run', stderr: 'There is no code to run.' };
      }

      const tried = [];
      for (const backend of backends) {
        if (!backend.available() || !backend.supports(wanted)) continue;
        try {
          const result = await backend.run({ language: wanted, code: source, stdin, timeoutMs });
          return { ...result, language: wanted, tried };
        } catch (err) {
          // A backend that is down is recorded and the next one is tried, so one service
          // failing does not stop an exam.
          tried.push({ backend: backend.name, error: err.message });
          log.error?.(`Runner ${backend.name} failed: ${err.message}`);
        }
      }

      return {
        ...blank,
        language: wanted,
        status: 'No runner available',
        stderr: tried.length
          ? `Every configured runner failed: ${tried.map(t => `${t.backend} (${t.error})`).join('; ')}`
          : `No runner is configured that can run ${wanted}. Set PISTON_URL or JUDGE0_URL.`,
        tried
      };
    }
  };
}

export const LANGUAGES = Object.keys(PISTON);
