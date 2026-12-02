// What happens to an answer written while the network is gone.
//
// Code cannot be run offline. The sandbox is on the server, and pretending otherwise would
// mean telling a student their answer passed when nothing had checked it. So offline the
// app keeps what they wrote and queues it, and the moment the network is back it is sent
// and marked for real. Everything here is about that queue, and it is kept honest in two
// directions: a queued answer is never described as a result, and nothing is ever silently
// thrown away — an answer that cannot be sent says why and stays readable.
//
// Pure functions over a plain array, so the browser and the tests run the same code.

export const MAX_QUEUED = 50;
export const MAX_ATTEMPTS = 5;

/** A short stable name for one queued answer, so the same answer is never queued twice. */
export function keyOf(item) {
  return `${item.questionId}::${item.language || ''}::${item.code || ''}`;
}

/**
 * Adds an answer to the queue.
 *
 * Submitting the same code for the same question twice while offline is one answer, not
 * two: the student pressed the button again because nothing happened, which is exactly what
 * being offline looks like. The newer attempt replaces the older one so the queue holds
 * what they last meant.
 *
 * When the queue is full the oldest is dropped, and the result says so: a queue that
 * silently stops accepting work is worse than one that tells you it is full.
 */
export function enqueue(queue, answer, { now = Date.now(), max = MAX_QUEUED } = {}) {
  const item = {
    id: `q-${now}-${Math.random().toString(36).slice(2, 8)}`,
    questionId: answer.questionId,
    language: answer.language || 'python',
    code: answer.code || '',
    mode: answer.mode || 'PRACTICE',
    assessmentId: answer.assessmentId ?? null,
    contestId: answer.contestId ?? null,
    queuedAt: new Date(now).toISOString(),
    attempts: 0,
    lastError: null
  };

  if (!item.questionId) return { queue, added: null, error: 'That answer has no question.' };
  if (!item.code.trim()) return { queue, added: null, error: 'There is nothing to send.' };

  const key = keyOf(item);
  const without = queue.filter(q => keyOf(q) !== key);
  const replaced = without.length !== queue.length;

  let next = [...without, item];
  let dropped = [];
  if (next.length > max) {
    dropped = next.slice(0, next.length - max);
    next = next.slice(next.length - max);
  }

  return {
    queue: next,
    added: item,
    replaced,
    dropped,
    error: dropped.length
      ? `The offline queue was full, so ${dropped.length} older answer${dropped.length === 1 ? '' : 's'} had to go.`
      : null
  };
}

/** The answers to try sending next, oldest first: a queue is a queue. */
export function nextBatch(queue, { limit = 5 } = {}) {
  return queue
    .filter(q => q.attempts < MAX_ATTEMPTS)
    .sort((a, b) => Date.parse(a.queuedAt) - Date.parse(b.queuedAt))
    .slice(0, limit);
}

/**
 * Records what happened to one queued answer.
 *
 * Sent: it leaves the queue. Refused by the server (a 4xx — a closed exam, a question that
 * no longer exists): it leaves too, because trying again will not help, and the reason is
 * handed back for the student to be told. Anything else — no network, a 5xx — is left to
 * try again, until it has been tried enough times to be worth saying so.
 */
export function applyResult(queue, id, result, { now = Date.now() } = {}) {
  const item = queue.find(q => q.id === id);
  if (!item) return { queue, done: null, giveUp: null };

  if (result.ok) {
    return { queue: queue.filter(q => q.id !== id), done: { ...item, result: result.data }, giveUp: null };
  }

  const permanent = Number.isFinite(result.status) && result.status >= 400 && result.status < 500;
  if (permanent) {
    return {
      queue: queue.filter(q => q.id !== id),
      done: null,
      giveUp: { ...item, reason: result.error || 'The server would not take it.' }
    };
  }

  const attempts = item.attempts + 1;
  const updated = {
    ...item,
    attempts,
    lastTriedAt: new Date(now).toISOString(),
    lastError: result.error || 'Could not reach the server.'
  };

  return {
    queue: queue.map(q => (q.id === id ? updated : q)),
    done: null,
    // Still in the queue and still readable, but no longer tried on its own.
    giveUp: attempts >= MAX_ATTEMPTS ? { ...updated, reason: 'Tried several times and could not send it.' } : null
  };
}

/**
 * Sends everything queued, oldest first, through whatever does the sending.
 *
 * `send` is given one answer and returns {ok, status, data, error}. It is awaited one at a
 * time on purpose: these are submissions, each one runs code in the sandbox, and firing
 * fifty at a sandbox the moment a student walks back into wifi is how you take it down.
 */
export async function flush(queue, send, { now = () => Date.now(), limit = MAX_QUEUED } = {}) {
  let working = [...queue];
  const sent = [];
  const abandoned = [];

  for (const item of nextBatch(working, { limit })) {
    let result;
    try {
      result = await send(item);
    } catch (err) {
      result = { ok: false, error: err?.message || 'Could not reach the server.' };
    }
    const applied = applyResult(working, item.id, result, { now: now() });
    working = applied.queue;
    if (applied.done) sent.push(applied.done);
    if (applied.giveUp) abandoned.push(applied.giveUp);

    // The network went away again: stop rather than burning through the rest of the queue
    // failing, which would push everything towards being given up on.
    if (!result.ok && !(Number.isFinite(result.status) && result.status >= 400 && result.status < 500)) break;
  }

  return { queue: working, sent, abandoned };
}

/** One sentence for the student about what is waiting, or null when nothing is. */
export function summarise(queue, { online = true } = {}) {
  if (!queue.length) return null;
  const stuck = queue.filter(q => q.attempts >= MAX_ATTEMPTS);
  const n = queue.length;
  const answers = `${n} answer${n === 1 ? '' : 's'}`;

  if (stuck.length === n) {
    return `${answers} could not be sent. ${n === 1 ? 'It is' : 'They are'} still here, and you can try sending ${n === 1 ? 'it' : 'them'} again.`;
  }
  if (!online) {
    return `${answers} saved. ${n === 1 ? 'It will run' : 'They will run'} as soon as you are back online — nothing has been marked yet.`;
  }
  return `${answers} waiting to be sent.`;
}
