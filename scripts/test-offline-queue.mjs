// Unit tests for lib/offline-queue.mjs: what happens to an answer written with no network.
// Run: node --test scripts/test-offline-queue.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  enqueue, nextBatch, applyResult, flush, summarise, keyOf, MAX_QUEUED, MAX_ATTEMPTS
} from '../lib/offline-queue.mjs';

const NOW = Date.parse('2026-12-02T09:00:00.000Z');
const answer = (questionId, code, language = 'python') => ({ questionId, code, language });

const add = (queue, a, at = NOW) => enqueue(queue, a, { now: at }).queue;

test('an answer is kept with everything needed to send it later', () => {
  const { queue, added } = enqueue([], answer('q-1', 'print(1)'), { now: NOW });
  assert.equal(queue.length, 1);
  assert.equal(added.questionId, 'q-1');
  assert.equal(added.code, 'print(1)');
  assert.equal(added.mode, 'PRACTICE');
  assert.equal(added.attempts, 0);
  assert.equal(added.queuedAt, '2026-12-02T09:00:00.000Z');
});

test('nothing to send is refused, and said so, rather than queued as an empty answer', () => {
  assert.match(enqueue([], answer('q-1', '   '), { now: NOW }).error, /nothing to send/i);
  assert.match(enqueue([], answer('', 'print(1)'), { now: NOW }).error, /no question/i);
  assert.equal(enqueue([], answer('q-1', ''), { now: NOW }).queue.length, 0);
});

test('pressing submit again offline is one answer, not two', () => {
  const once = add([], answer('q-1', 'print(1)'));
  const twice = enqueue(once, answer('q-1', 'print(1)'), { now: NOW + 5000 });
  assert.equal(twice.queue.length, 1);
  assert.equal(twice.replaced, true);
  assert.equal(twice.queue[0].queuedAt, '2026-12-02T09:00:05.000Z', 'and it is the later one that is kept');

  // Changing the code is a different answer, and replaces nothing.
  const changed = enqueue(twice.queue, answer('q-1', 'print(2)'), { now: NOW + 9000 });
  assert.equal(changed.queue.length, 2);
  assert.notEqual(keyOf(changed.queue[0]), keyOf(changed.queue[1]));
});

test('a full queue drops the oldest and says it did, rather than quietly refusing', () => {
  let queue = [];
  for (let i = 0; i < MAX_QUEUED; i++) queue = add(queue, answer(`q-${i}`, `print(${i})`), NOW + i);
  assert.equal(queue.length, MAX_QUEUED);

  const over = enqueue(queue, answer('q-new', 'print("new")'), { now: NOW + 9999 });
  assert.equal(over.queue.length, MAX_QUEUED);
  assert.equal(over.dropped.length, 1);
  assert.equal(over.dropped[0].questionId, 'q-0', 'the oldest goes');
  assert.match(over.error, /queue was full/i);
  assert.ok(over.queue.some(q => q.questionId === 'q-new'));
});

test('they go out oldest first, because a queue is a queue', () => {
  let queue = add([], answer('q-a', 'a'), NOW + 3000);
  queue = add(queue, answer('q-b', 'b'), NOW + 1000);
  queue = add(queue, answer('q-c', 'c'), NOW + 2000);
  assert.deepEqual(nextBatch(queue).map(q => q.questionId), ['q-b', 'q-c', 'q-a']);
});

test('a sent answer leaves the queue, carrying its result', () => {
  const queue = add([], answer('q-1', 'print(1)'));
  const out = applyResult(queue, queue[0].id, { ok: true, data: { status: 'Accepted', scorePct: 100 } });
  assert.equal(out.queue.length, 0);
  assert.equal(out.done.result.status, 'Accepted');
  assert.equal(out.giveUp, null);
});

test('no network leaves it to try again; it is never lost', () => {
  let queue = add([], answer('q-1', 'print(1)'));
  const out = applyResult(queue, queue[0].id, { ok: false, error: 'Failed to fetch' }, { now: NOW + 1000 });
  assert.equal(out.queue.length, 1);
  assert.equal(out.queue[0].attempts, 1);
  assert.match(out.queue[0].lastError, /Failed to fetch/);
  assert.equal(out.done, null);
});

test('a server that refuses it outright stops it being retried for ever', () => {
  const queue = add([], answer('q-gone', 'print(1)'));
  const out = applyResult(queue, queue[0].id, { ok: false, status: 404, error: 'Question not found.' });
  assert.equal(out.queue.length, 0, 'trying again will not help');
  assert.equal(out.done, null, 'and it is not a result either');
  assert.match(out.giveUp.reason, /Question not found/);
});

test('after enough failed tries it stops being retried, but stays readable', () => {
  let queue = add([], answer('q-1', 'print(1)'));
  const id = queue[0].id;
  let last;
  for (let i = 0; i < MAX_ATTEMPTS; i++) {
    last = applyResult(queue, id, { ok: false, error: 'offline' }, { now: NOW + i * 1000 });
    queue = last.queue;
  }
  assert.equal(queue.length, 1, 'the work the student did is still there');
  assert.equal(queue[0].attempts, MAX_ATTEMPTS);
  assert.match(last.giveUp.reason, /could not send/i);
  assert.equal(nextBatch(queue).length, 0, 'but it is no longer tried on its own');
});

test('coming back online sends everything, one at a time', async () => {
  let queue = [];
  for (let i = 0; i < 3; i++) queue = add(queue, answer(`q-${i}`, `print(${i})`), NOW + i);

  const order = [];
  let running = 0, most = 0;
  const send = async item => {
    running++; most = Math.max(most, running);
    order.push(item.questionId);
    await new Promise(r => setTimeout(r, 5));
    running--;
    return { ok: true, data: { status: 'Accepted' } };
  };

  const out = await flush(queue, send);
  assert.equal(out.queue.length, 0);
  assert.equal(out.sent.length, 3);
  assert.deepEqual(order, ['q-0', 'q-1', 'q-2']);
  assert.equal(most, 1, 'never two at once: each one runs code in the sandbox');
});

test('if the network goes again mid-flush it stops rather than burning the whole queue', async () => {
  let queue = [];
  for (let i = 0; i < 5; i++) queue = add(queue, answer(`q-${i}`, `print(${i})`), NOW + i);

  let calls = 0;
  const send = async () => {
    calls++;
    if (calls === 1) return { ok: true, data: {} };
    return { ok: false, error: 'Failed to fetch' };
  };

  const out = await flush(queue, send);
  assert.equal(calls, 2, 'one sent, one failed, then it stopped');
  assert.equal(out.sent.length, 1);
  assert.equal(out.queue.length, 4, 'the rest are untouched and still at zero attempts');
  assert.equal(out.queue.filter(q => q.attempts === 0).length, 3);
});

test('a refusal does not stop the rest going out', async () => {
  let queue = [];
  for (let i = 0; i < 3; i++) queue = add(queue, answer(`q-${i}`, `print(${i})`), NOW + i);
  const send = async item =>
    item.questionId === 'q-0'
      ? { ok: false, status: 410, error: 'That exam has closed.' }
      : { ok: true, data: { status: 'Accepted' } };

  const out = await flush(queue, send);
  assert.equal(out.abandoned.length, 1);
  assert.match(out.abandoned[0].reason, /exam has closed/);
  assert.equal(out.sent.length, 2, 'the other two still went');
  assert.equal(out.queue.length, 0);
});

test('a sender that throws is handled like any other failure', async () => {
  const queue = add([], answer('q-1', 'print(1)'));
  const out = await flush(queue, async () => { throw new Error('NetworkError'); });
  assert.equal(out.queue.length, 1);
  assert.equal(out.queue[0].attempts, 1);
  assert.match(out.queue[0].lastError, /NetworkError/);
});

test('what the student is told never calls a queued answer a result', () => {
  assert.equal(summarise([]), null, 'nothing waiting, nothing said');

  const one = add([], answer('q-1', 'print(1)'));
  const offline = summarise(one, { online: false });
  assert.match(offline, /nothing has been marked yet/);
  assert.ok(!/passed|accepted|correct|scored/i.test(offline),
    'an answer that has not run is never described as having passed');

  const many = add(one, answer('q-2', 'print(2)'), NOW + 10);
  assert.match(summarise(many, { online: false }), /2 answers/);
  assert.match(summarise(many, { online: true }), /waiting to be sent/);
});

test('answers that could not be sent say so, and say they are still there', () => {
  let queue = add([], answer('q-1', 'print(1)'));
  for (let i = 0; i < MAX_ATTEMPTS; i++) queue = applyResult(queue, queue[0].id, { ok: false, error: 'x' }).queue;
  const said = summarise(queue, { online: true });
  assert.match(said, /could not be sent/);
  assert.match(said, /still here/);
  assert.match(said, /try sending it again/, 'and what it offers is something the strip can actually do');
});
