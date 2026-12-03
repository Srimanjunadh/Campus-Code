// Unit tests for lib/runner.mjs: language naming, backend order, fallback and posture.
// Run: node --test scripts/test-runner.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canonicalLanguage, createRunner, LANGUAGES } from '../lib/runner.mjs';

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

test('a sandbox that is down is skipped, and the next one runs the code', async () => {
  const { fetchJson } = fakeHttp([
    ['/api/v2/execute', () => { throw new Error('connection refused'); }],
    ['submissions', { status: 200, ok: true, json: {
      stdout: '7\n', status: { description: 'Accepted' }, time: '0.04', exit_code: 0
    } }]
  ]);
  const runner = createRunner({
    env: { PISTON_URL: 'http://sandbox:2000', JUDGE0_URL: 'http://judge0:2358' },
    fetchJson, log: quiet
  });
  const result = await runner.run({ language: 'java', code: 'class Main{}' });
  assert.equal(result.backend, 'judge0-self-hosted');
  assert.equal(result.stdout, '7\n');
  assert.equal(result.timeMs, 40, 'the time the sandbox measured, not the round trip');
  assert.deepEqual(result.tried.map(t => t.backend), ['piston']);
  assert.match(result.tried[0].error, /connection refused/);
});

test('a hosted Judge0 says so, so a report can show where marks were computed', async () => {
  const { fetchJson, calls } = fakeHttp([['submissions', { status: 200, ok: true, json: {
    stdout: 'ok', status: { description: 'Accepted' }
  } }]]);
  const runner = createRunner({
    env: { JUDGE0_URL: 'https://ce.judge0.com', JUDGE0_API_KEY: 'k', JUDGE0_API_HOST: 'h' },
    fetchJson, log: quiet
  });
  const result = await runner.run({ language: 'python', code: 'print(1)' });
  assert.equal(result.backend, 'judge0-hosted');
  assert.equal(calls[0].headers['X-RapidAPI-Key'], 'k');
  assert.equal(calls[0].headers['X-RapidAPI-Host'], 'h');
});

test('with nothing configured, the failure says what to set rather than running anything', async () => {
  const runner = createRunner({ env: {}, fetchJson: async () => { throw new Error('no'); }, log: quiet });
  const result = await runner.run({ language: 'c', code: 'int main(){}' });
  assert.equal(result.backend, null);
  assert.equal(result.status, 'No runner available');
  assert.match(result.stderr, /PISTON_URL or JUDGE0_URL/);
});

test('when every runner fails, the failure names each one and why', async () => {
  const { fetchJson } = fakeHttp([
    ['/api/v2/execute', () => { throw new Error('refused'); }],
    ['submissions', () => { throw new Error('504 gateway timeout'); }]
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
