// Unit tests for lib/runner.mjs: language naming, backend order, fallback and posture.
// Run: node --test scripts/test-runner.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canonicalLanguage, createRunner, createLimiter, judge0Health, judge0LanguageIds, LANGUAGES } from '../lib/runner.mjs';

const quiet = { error() {} };

// A stand-in for the HTTP call, so these tests need no sandbox and no network.
function fakeHttp(handlers) {
  const calls = [];
  const fetchJson = async (url, body, timeoutMs, headers) => {
    calls.push({ url, body, timeoutMs, headers });
    for (const [match, reply] of handlers) {
      if (url.includes(match)) return typeof reply === 'function' ? reply(body) : reply;
    }
    throw new Error('unexpected call to ' + url);
  };
  return { fetchJson, calls };
}

const pistonOk = body => ({
  status: 200, ok: true,
  json: { run: { stdout: 'hello\n', stderr: '', code: 0 }, compile: { code: 0 },
          echoed: body.files[0].content }
});

test('one name per language, however a question or a submission spells it', () => {
  assert.equal(canonicalLanguage('Python 3'), 'python 3', 'an unknown spelling is passed through, lowercased');
  for (const spelling of ['py', 'Python', 'PYTHON3']) assert.equal(canonicalLanguage(spelling), 'python');
  for (const spelling of ['C++', 'cpp', 'CXX', 'cplusplus']) assert.equal(canonicalLanguage(spelling), 'cpp');
  for (const spelling of ['c', 'C11', 'c17']) assert.equal(canonicalLanguage(spelling), 'c');
  for (const spelling of ['JS', 'node', 'NodeJS']) assert.equal(canonicalLanguage(spelling), 'javascript');
  assert.equal(canonicalLanguage(''), 'python', 'nothing given means Python, as it always has');
  assert.equal(canonicalLanguage(undefined), 'python');
});

test('the languages a self-hosted sandbox covers include the four that are taught', () => {
  for (const language of ['python', 'c', 'cpp', 'java']) assert.ok(LANGUAGES.includes(language));
});

test('a configured sandbox runs the code, and the caller is told which one did', async () => {
  const { fetchJson, calls } = fakeHttp([['/api/v2/execute', pistonOk]]);
  const runner = createRunner({ env: { PISTON_URL: 'http://sandbox:2000' }, fetchJson, log: quiet });

  const result = await runner.run({ language: 'C++', code: 'int main(){}', stdin: '4\n' });
  assert.equal(result.backend, 'piston');
  assert.equal(result.sandboxed, true);
  assert.equal(result.stdout, 'hello\n');
  assert.equal(result.ok, true);
  assert.equal(result.language, 'cpp');

  assert.equal(calls[0].body.language, 'c++', "the sandbox's own name for the language");
  assert.equal(calls[0].body.files[0].name, 'main.cpp');
  assert.equal(calls[0].body.stdin, '4\n');
});

test('a compilation error is reported as one, not as output', async () => {
  const { fetchJson } = fakeHttp([['/api/v2/execute', { status: 200, ok: true, json: {
    compile: { code: 1, stderr: 'main.cpp:1: error: expected ;' }, run: { stdout: '', code: 1 }
  } }]]);
  const runner = createRunner({ env: { PISTON_URL: 'http://sandbox:2000' }, fetchJson, log: quiet });
  const result = await runner.run({ language: 'cpp', code: 'int main(){' });
  assert.equal(result.status, 'Compilation error');
  assert.match(result.compileOutput, /expected ;/);
  assert.equal(result.ok, false);
});

test('a program killed for running too long is reported as a timeout', async () => {
  const { fetchJson } = fakeHttp([['/api/v2/execute', { status: 200, ok: true, json: {
    compile: { code: 0 }, run: { stdout: '', stderr: '', signal: 'SIGKILL', code: null }
  } }]]);
  const runner = createRunner({ env: { PISTON_URL: 'http://sandbox:2000' }, fetchJson, log: quiet });
  const result = await runner.run({ language: 'python', code: 'while True: pass' });
  assert.equal(result.status, 'Timed out');
  assert.equal(result.ok, false);
});

const enc = t => Buffer.from(t).toString('base64');
const dec = t => Buffer.from(t, 'base64').toString();

// A stand-in Judge0: takes a batch, hands out tokens, and answers the poll with `finish`.
function fakeJudge0(finish = (sub, i) => ({ stdout: enc(dec(sub.stdin) + '!'), status: { id: 3, description: 'Accepted' }, time: '0.04', exit_code: 0 })) {
  let batch = [];
  return ['submissions/batch', (body) => {
    if (body) {
      batch = body.submissions;
      return { status: 201, ok: true, json: batch.map((_, i) => ({ token: `t${i}` })) };
    }
    return { status: 200, ok: true, json: { submissions: batch.map((sub, i) => ({ token: `t${i}`, ...finish(sub, i) })) } };
  }];
}

test("the institution's own Judge0 goes first, ahead of Piston", async () => {
  const { fetchJson, calls } = fakeHttp([fakeJudge0(), ['/api/v2/execute', pistonOk]]);
  const runner = createRunner({ env: { PISTON_URL: 'http://sandbox:2000', JUDGE0_URL: 'http://judge0:2358', JUDGE0_AUTH_TOKEN: 'secret-token' }, fetchJson, log: quiet, pollMs: 1 });
  const result = await runner.run({ language: 'java', code: 'class Main{}', stdin: '7' });
  assert.equal(result.backend, 'judge0-self-hosted');
  assert.equal(result.stdout, '7!', 'stdin and stdout go base64 both ways');
  assert.equal(result.timeMs, 40, 'the time the sandbox measured, not the round trip');
  assert.equal(result.ok, true);
  assert.equal(calls[0].body.submissions[0].language_id, 62);
  assert.equal(dec(calls[0].body.submissions[0].source_code), 'class Main{}');
  assert.equal(calls[0].headers['X-Auth-Token'], 'secret-token');
  assert.equal(calls[1].body, null, 'results are fetched with a GET');
  assert.ok(calls.every(c => !c.url.includes('/api/v2/execute')), 'Piston was not needed');
  assert.deepEqual(runner.posture.configured, ['judge0-self-hosted', 'piston']);
});

test('all the test cases of one submission go to Judge0 as one batch, answered in order', async () => {
  const { fetchJson, calls } = fakeHttp([fakeJudge0()]);
  const runner = createRunner({ env: { JUDGE0_URL: 'http://judge0:2358' }, fetchJson, log: quiet, pollMs: 1 });
  const results = await runner.runBatch({ language: 'python', code: 'print(input())', inputs: ['a', 'b', 'c'] });
  assert.deepEqual(results.map(r => r.stdout), ['a!', 'b!', 'c!']);
  assert.equal(calls.filter(c => c.body).length, 1, 'one POST for three cases');
  assert.match(calls[1].url, /tokens=t0,t1,t2/);
});

test('more cases than Judge0 takes in one batch are sent in chunks of 20', async () => {
  const { fetchJson, calls } = fakeHttp([fakeJudge0()]);
  const runner = createRunner({ env: { JUDGE0_URL: 'http://judge0:2358' }, fetchJson, log: quiet, pollMs: 1 });
  const inputs = Array.from({ length: 45 }, (_, i) => String(i));
  const results = await runner.runBatch({ language: 'python', code: 'x', inputs });
  assert.deepEqual(results.map(r => r.stdout), inputs.map(i => i + '!'));
  assert.deepEqual(calls.filter(c => c.body).map(c => c.body.submissions.length), [20, 20, 5]);
});

test('Judge0 keeps being asked until every case has finished', async () => {
  let polls = 0;
  const { fetchJson } = fakeHttp([fakeJudge0(() => (++polls < 3
    ? { status: { id: 2, description: 'Processing' } }
    : { stdout: enc('done'), status: { id: 3, description: 'Accepted' } }))]);
  const runner = createRunner({ env: { JUDGE0_URL: 'http://judge0:2358' }, fetchJson, log: quiet, pollMs: 1 });
  const result = await runner.run({ language: 'c', code: 'int main(){}' });
  assert.equal(result.stdout, 'done');
  assert.equal(polls, 3);
});

test("Judge0's verdicts: a compile error, a crash and a timeout all fail the case, and say why", async () => {
  const verdicts = [
    { status: { id: 6, description: 'Compilation Error' }, compile_output: enc('main.c:1: error') },
    { status: { id: 11, description: 'Runtime Error (NZEC)' }, message: enc('Exited with error status 139') },
    { stdout: enc('partial'), status: { id: 5, description: 'Time Limit Exceeded' } }
  ];
  const { fetchJson } = fakeHttp([fakeJudge0((_, i) => verdicts[i])]);
  const runner = createRunner({ env: { JUDGE0_URL: 'http://judge0:2358' }, fetchJson, log: quiet, pollMs: 1 });
  const [compile, crash, slow] = await runner.runBatch({ language: 'c', code: 'x', inputs: ['1', '2', '3'] });
  assert.equal(compile.status, 'Compilation error');
  assert.match(compile.compileOutput, /error/);
  assert.equal(crash.status, 'Runtime Error (NZEC)');
  assert.match(crash.stderr, /139/, 'a crash with nothing on stderr still fails the case');
  assert.equal(slow.status, 'Timed out');
  assert.ok(slow.stderr, 'a timeout with partial output still fails the case');
  for (const r of [compile, crash, slow]) assert.equal(r.ok, false);
});

test('a Judge0 internal error is the server failing, so the backup runs the whole submission', async () => {
  const { fetchJson } = fakeHttp([
    fakeJudge0((_, i) => i === 1 ? { status: { id: 13, description: 'Internal Error' } } : { stdout: enc('x'), status: { id: 3 } }),
    ['/api/v2/execute', pistonOk]
  ]);
  const runner = createRunner({ env: { JUDGE0_URL: 'http://judge0:2358', PISTON_URL: 'http://sandbox:2000' }, fetchJson, log: quiet, pollMs: 1 });
  const results = await runner.runBatch({ language: 'python', code: 'x', inputs: ['1', '2'] });
  assert.deepEqual(results.map(r => r.backend), ['piston', 'piston'], 'one mark, one runner');
  assert.deepEqual(results[0].tried.map(t => t.backend), ['judge0-self-hosted']);
  assert.match(results[0].tried[0].error, /Internal Error/);
});

test('a Judge0 server that is down is skipped, and the next one runs the code', async () => {
  const { fetchJson } = fakeHttp([
    ['submissions/batch', () => { throw new Error('connection refused'); }],
    ['/api/v2/execute', pistonOk]
  ]);
  const runner = createRunner({ env: { PISTON_URL: 'http://sandbox:2000', JUDGE0_URL: 'http://judge0:2358' }, fetchJson, log: quiet });
  const result = await runner.run({ language: 'java', code: 'class Main{}' });
  assert.equal(result.backend, 'piston');
  assert.deepEqual(result.tried.map(t => t.backend), ['judge0-self-hosted']);
  assert.match(result.tried[0].error, /connection refused/);
});

test('a hosted Judge0 says so, so a report can show where marks were computed', async () => {
  const { fetchJson, calls } = fakeHttp([fakeJudge0()]);
  const runner = createRunner({
    env: { JUDGE0_URL: 'https://ce.judge0.com', JUDGE0_API_KEY: 'k', JUDGE0_API_HOST: 'h' },
    fetchJson, log: quiet, pollMs: 1
  });
  const result = await runner.run({ language: 'python', code: 'print(1)' });
  assert.equal(result.backend, 'judge0-hosted');
  assert.equal(calls[0].headers['X-RapidAPI-Key'], 'k');
  assert.equal(calls[0].headers['X-RapidAPI-Host'], 'h');
});

test('the public Judge0 is the last resort, after OneCompiler', async () => {
  const { fetchJson } = fakeHttp([
    ['onecompiler', () => { throw new Error('quota'); }],
    fakeJudge0()
  ]);
  const runner = createRunner({ env: { ONECOMPILER_API_KEY: 'oc', JUDGE0_PUBLIC_URL: 'https://ce.judge0.com' }, fetchJson, log: quiet, pollMs: 1 });
  const result = await runner.run({ language: 'python', code: 'print(1)' });
  assert.equal(result.backend, 'judge0-hosted');
  assert.deepEqual(runner.posture.configured, ['onecompiler', 'judge0-hosted']);
});

test('OneCompiler runs the code when it is the runner left, and a timeout fails the case', async () => {
  const { fetchJson, calls } = fakeHttp([['onecompiler', body => body.stdin === 'slow'
    ? { status: 200, ok: true, json: { status: 'success', error: 'E001: Timed out', stdout: '' } }
    : { status: 200, ok: true, json: { status: 'success', stdout: '5\n', stderr: null, exception: null, executionTime: 12 } }]]);
  const runner = createRunner({ env: { ONECOMPILER_API_KEY: 'oc-key' }, fetchJson, log: quiet });
  const [fast, slow] = await runner.runBatch({ language: 'cpp', code: 'int main(){}', inputs: ['5', 'slow'] });
  assert.equal(fast.backend, 'onecompiler');
  assert.equal(fast.stdout, '5\n');
  assert.equal(fast.ok, true);
  assert.equal(slow.status, 'Timed out');
  assert.equal(slow.ok, false);
  assert.equal(calls[0].headers['X-API-Key'], 'oc-key');
  assert.equal(calls[0].body.language, 'cpp');
  assert.equal(calls[0].body.files[0].name, 'main.cpp');
});

test('a server with other compilers can map its own Judge0 language ids', () => {
  const ids = judge0LanguageIds({ JUDGE0_LANGUAGE_IDS: 'python=92, C++=76, bad, java=x' });
  assert.equal(ids.python, 92);
  assert.equal(ids.cpp, 76);
  assert.equal(ids.java, 62, 'a malformed entry leaves the default');
});

test('no more than the limit run at once; the rest wait, and a long wait gives up', async () => {
  const limiter = createLimiter(2, 30);
  let release;
  const gate = new Promise(r => { release = r; });
  const a = limiter.use(() => gate);
  const b = limiter.use(() => gate);
  assert.equal(limiter.active, 2);
  const c = limiter.use(async () => 'c ran');
  assert.equal(limiter.waiting, 1);
  await assert.rejects(c, /queue full/);
  const d = limiter.use(async () => 'd ran');
  release();
  await Promise.all([a, b]);
  assert.equal(await d, 'd ran', 'a waiting job runs when a place frees');
  assert.equal(limiter.active, 0);
});

test('a Judge0 queue that is full sends the submission to the backup instead of waiting forever', async () => {
  let release;
  const gate = new Promise(r => { release = r; });
  const { fetchJson } = fakeHttp([
    ['submissions/batch', async body => { await gate; return body ? { status: 201, ok: true, json: [{ token: 't0' }] } : { status: 200, ok: true, json: { submissions: [{ stdout: enc('j'), status: { id: 3 } }] } }; }],
    ['/api/v2/execute', pistonOk]
  ]);
  const runner = createRunner({ env: { JUDGE0_URL: 'http://judge0:2358', PISTON_URL: 'http://sandbox:2000', JUDGE0_MAX_CONCURRENT: '1', JUDGE0_QUEUE_TIMEOUT_MS: '20' }, fetchJson, log: quiet, pollMs: 1 });
  const first = runner.run({ language: 'python', code: 'x' });
  const second = await runner.run({ language: 'python', code: 'y' });
  assert.equal(second.backend, 'piston');
  assert.match(second.tried[0].error, /queue full/);
  release();
  assert.equal((await first).backend, 'judge0-self-hosted');
});

test('the Judge0 health check reports version and workers, and never throws', async () => {
  const { fetchJson } = fakeHttp([
    ['/about', { status: 200, ok: true, json: { version: '1.13.1' } }],
    ['/workers', { status: 200, ok: true, json: [{ queue: 'judge0', size: 3, available: 8, idle: 5 }] }]
  ]);
  assert.deepEqual(await judge0Health({ JUDGE0_URL: 'http://judge0:2358' }, fetchJson),
    { configured: true, reachable: true, version: '1.13.1', queued: 3, workers: 8, idleWorkers: 5 });
  assert.deepEqual(await judge0Health({}, fetchJson), { configured: false });
  const down = await judge0Health({ JUDGE0_URL: 'http://judge0:2358' }, async () => { throw new Error('ECONNREFUSED'); });
  assert.equal(down.reachable, false);
  assert.match(down.error, /ECONNREFUSED/);
});

test('with nothing configured, the failure says what to set rather than running anything', async () => {
  const runner = createRunner({ env: {}, fetchJson: async () => { throw new Error('no'); }, log: quiet });
  const result = await runner.run({ language: 'c', code: 'int main(){}' });
  assert.equal(result.backend, null);
  assert.equal(result.status, 'No runner available');
  assert.match(result.stderr, /JUDGE0_URL or PISTON_URL/);
});

test('when every runner fails, the failure names each one and why', async () => {
  const { fetchJson } = fakeHttp([
    ['/api/v2/execute', () => { throw new Error('refused'); }],
    ['submissions/batch', () => { throw new Error('504 gateway timeout'); }]
  ]);
  const runner = createRunner({
    env: { PISTON_URL: 'http://a:2000', JUDGE0_URL: 'http://b:2358' }, fetchJson, log: quiet
  });
  const result = await runner.run({ language: 'python', code: 'print(1)' });
  assert.equal(result.status, 'No runner available');
  assert.match(result.stderr, /piston \(refused\)/);
  assert.match(result.stderr, /504 gateway timeout/);
});

test('the unsafe host path is off unless it is explicitly switched on, and admits it', async () => {
  const runOnHost = async () => ({ stdout: '3', stderr: '', exception: '', executionTime: 12 });

  const off = createRunner({ env: {}, runOnHost, log: quiet });
  assert.equal((await off.run({ language: 'python', code: 'print(3)' })).backend, null);

  const on = createRunner({ env: { ALLOW_LOCAL_CODE_EXECUTION: 'true' }, runOnHost, log: quiet });
  const result = await on.run({ language: 'python', code: 'print(3)' });
  assert.equal(result.backend, 'host-process');
  assert.equal(result.sandboxed, false, 'a process on the web server is not a sandbox');
  assert.equal(result.stdout, '3');

  const other = await on.run({ language: 'java', code: 'class Main{}' });
  assert.equal(other.backend, null, 'the host path only ever ran Python');
});

test('the posture says plainly whether any sandbox exists', () => {
  const none = createRunner({ env: {}, log: quiet }).posture;
  assert.equal(none.sandboxed, false);
  assert.match(none.warning, /No sandbox is configured/);
  assert.deepEqual(none.configured, []);

  const unsafe = createRunner({
    env: { ALLOW_LOCAL_CODE_EXECUTION: 'true' }, runOnHost: async () => ({}), log: quiet
  }).posture;
  assert.equal(unsafe.sandboxed, false, 'the host path does not count as a sandbox');
  assert.deepEqual(unsafe.configured, ['host-process']);

  const good = createRunner({ env: { PISTON_URL: 'http://sandbox:2000' }, log: quiet }).posture;
  assert.equal(good.sandboxed, true);
  assert.equal(good.warning, null);
});

test('empty code is refused before any sandbox is called', async () => {
  let called = false;
  const runner = createRunner({
    env: { PISTON_URL: 'http://sandbox:2000' },
    fetchJson: async () => { called = true; return pistonOk({ files: [{ content: '' }] }); },
    log: quiet
  });
  const result = await runner.run({ language: 'python', code: '   ' });
  assert.equal(called, false);
  assert.equal(result.status, 'Nothing to run');
});

test('a second Piston server takes over when the first is down', async () => {
  const { fetchJson, calls } = fakeHttp([
    ['http://main:2000', () => { throw new Error('connection refused'); }],
    ['http://backup:2000', pistonOk]
  ]);
  const runner = createRunner({ env: { PISTON_URL: 'http://main:2000', PISTON_BACKUP_URL: 'http://backup:2000' }, fetchJson, log: quiet });
  const result = await runner.run({ language: 'python', code: 'print(1)' });
  assert.equal(result.backend, 'piston-backup');
  assert.deepEqual(result.tried.map(t => t.backend), ['piston']);
  assert.equal(calls.length, 2);
  assert.deepEqual(runner.posture.configured, ['piston', 'piston-backup']);
});

test('a RapidAPI key alone means the hosted Judge0 on RapidAPI, with its host header', async () => {
  const { fetchJson, calls } = fakeHttp([fakeJudge0()]);
  const runner = createRunner({ env: { JUDGE0_API_KEY: 'rk', PISTON_URL: 'http://sandbox:2000' }, fetchJson, log: quiet, pollMs: 1 });
  const result = await runner.run({ language: 'python', code: 'print(1)' });
  assert.equal(result.backend, 'judge0-rapidapi');
  assert.equal(result.sandboxed, true);
  assert.ok(calls[0].url.startsWith('https://judge0-ce.p.rapidapi.com/submissions/batch'));
  assert.equal(calls[0].headers['X-RapidAPI-Key'], 'rk');
  assert.equal(calls[0].headers['X-RapidAPI-Host'], 'judge0-ce.p.rapidapi.com');
  assert.deepEqual(runner.posture.configured, ['judge0-rapidapi', 'piston']);
});

test('the RapidAPI key never goes to the free public Judge0', async () => {
  const { fetchJson, calls } = fakeHttp([fakeJudge0()]);
  const runner = createRunner({ env: { JUDGE0_PUBLIC_URL: 'https://ce.judge0.com', ONECOMPILER_API_KEY: '' }, fetchJson, log: quiet, pollMs: 1 });
  await runner.run({ language: 'python', code: 'print(1)' });
  assert.equal(calls[0].headers['X-RapidAPI-Key'], undefined);
});

test("when RapidAPI says the plan's limit is reached, the backup runs it and Judge0 rests for a while", async () => {
  let judge0Calls = 0;
  const { fetchJson } = fakeHttp([
    ['rapidapi.com', () => { judge0Calls++; return { status: 429, ok: false, text: 'You have exceeded the DAILY quota' }; }],
    ['/api/v2/execute', pistonOk]
  ]);
  const runner = createRunner({ env: { JUDGE0_API_KEY: 'rk', PISTON_URL: 'http://sandbox:2000' }, fetchJson, log: quiet, pollMs: 1 });
  const first = await runner.run({ language: 'python', code: 'print(1)' });
  assert.equal(first.backend, 'piston');
  assert.match(first.tried[0].error, /limit is reached \(429\)/);
  const second = await runner.run({ language: 'python', code: 'print(1)' });
  assert.equal(second.backend, 'piston');
  assert.match(second.tried[0].error, /paused/);
  assert.equal(judge0Calls, 1, 'no second call to RapidAPI while it rests');
});

test('a refused RapidAPI key says to check the key, and the backup runs the code', async () => {
  const { fetchJson } = fakeHttp([
    ['rapidapi.com', { status: 403, ok: false, text: 'You are not subscribed to this API.' }],
    ['/api/v2/execute', pistonOk]
  ]);
  const runner = createRunner({ env: { JUDGE0_API_KEY: 'bad', PISTON_URL: 'http://sandbox:2000' }, fetchJson, log: quiet, pollMs: 1 });
  const result = await runner.run({ language: 'python', code: 'print(1)' });
  assert.equal(result.backend, 'piston');
  assert.match(result.tried[0].error, /check JUDGE0_API_KEY/);
});

test('the RapidAPI health check asks only /about, and at most every 10 minutes', async () => {
  const { fetchJson, calls } = fakeHttp([['/about', { status: 200, ok: true, json: { version: '1.13.1' } }]]);
  const env = { JUDGE0_API_KEY: 'health-key' };
  const first = await judge0Health(env, fetchJson, { now: 1_000_000 });
  assert.deepEqual(first, { configured: true, hosted: 'rapidapi', reachable: true, version: '1.13.1' });
  await judge0Health(env, fetchJson, { now: 1_000_000 + 60_000 });
  assert.equal(calls.length, 1, 'kept answer reused');
  assert.equal(calls[0].headers['X-RapidAPI-Host'], 'judge0-ce.p.rapidapi.com');
  await judge0Health(env, fetchJson, { now: 1_000_000 + 11 * 60_000 });
  assert.equal(calls.length, 2);
});
