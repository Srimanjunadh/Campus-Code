// A fixed-window rate limiter that cannot be made to exhaust memory.
//
// The original was eight lines and a Map that nothing ever removed from:
//
//   const rateBuckets = new Map();
//   function rateLimited(key, limit, windowMs) {
//     const bucket = rateBuckets.get(key);
//     if (!bucket || Date.now() - bucket.start > windowMs) { ...set...; return false; }
//     bucket.count += 1;
//     return bucket.count > limit;
//   }
//
// An expired bucket was overwritten when that same key came back, and otherwise stayed for
// the life of the process. One of the keys is `login-id:<whatever was typed in the email
// box>`, so the size of that Map was controlled by whoever was posting to the sign-in route.
// A few million distinct addresses and the server runs out of memory -- using the component
// whose job is to make exactly that attack ineffective.
//
// So: expired buckets are swept, and the number of live ones is capped. Over the cap, the
// buckets whose windows started longest ago go first, which is why a window reset deletes
// the key before setting it again -- a Map keeps a re-set key in its original position, so
// without the delete the insertion order would stop tracking recency and the eviction would
// discard the wrong entries.
//
// Shedding the oldest is a real trade: somebody flooding unique keys will push out entries
// that belong to other people, and those callers get a fresh allowance. It is the right way
// round, because the alternatives are worse -- refusing new keys at the cap would let one
// attacker lock everybody else out, and keeping everything is the exhaustion above. The
// flooder is still caught by the per-address bucket, which stays hot and so stays live.

const DEFAULT_MAX_KEYS = 20_000;

// Sweeping on every call is O(n) per request; every N keeps it amortised to roughly O(1).
const SWEEP_EVERY = 500;

export function createRateLimiter({ maxKeys = DEFAULT_MAX_KEYS, now = Date.now } = {}) {
  const buckets = new Map();
  let sinceSweep = 0;

  function expired(bucket, at) {
    return at - bucket.start > bucket.windowMs;
  }

  function sweep(at = now()) {
    let removed = 0;
    for (const [key, bucket] of buckets) {
      if (expired(bucket, at)) { buckets.delete(key); removed += 1; }
    }
    return removed;
  }

  function evictOldest(count) {
    // Map iterates in insertion order, and a window reset re-inserts, so the front is the
    // least recently started window.
    let dropped = 0;
    for (const key of buckets.keys()) {
      if (dropped >= count) break;
      buckets.delete(key);
      dropped += 1;
    }
    return dropped;
  }

  /**
   * Record one hit against `key`. Returns true when this hit is over the allowance.
   *
   * `limit` is the number of hits permitted in a window, so the (limit + 1)th is refused.
   */
  function limited(key, limit, windowMs) {
    const at = now();

    if (++sinceSweep >= SWEEP_EVERY) { sinceSweep = 0; sweep(at); }

    const bucket = buckets.get(key);
    if (bucket && !expired(bucket, at)) {
      bucket.count += 1;
      return bucket.count > limit;
    }

    // A new window. Delete first so the insertion order keeps tracking recency.
    if (bucket) buckets.delete(key);

    if (buckets.size >= maxKeys) {
      // Try the cheap thing first: everything expired is free to go.
      if (!sweep(at)) evictOldest(Math.max(1, Math.floor(maxKeys / 100)));
      sinceSweep = 0;
    }

    buckets.set(key, { start: at, count: 1, windowMs });
    return limit < 1;
  }

  /**
   * Whether `key` has already used up its allowance, without recording a hit.
   *
   * A lockout counts failures, so the check and the recording have to be separate: asking
   * `limited` whether somebody is locked out is itself an attempt, which turns a lockout
   * after five failures into a limit of five sign-ins however many of them succeed.
   */
  function exceeded(key, limit) {
    const bucket = buckets.get(key);
    if (!bucket || expired(bucket, now())) return limit < 1;
    return bucket.count >= limit;
  }

  /** Forget a key, so a correct password resets the count against that account. */
  function clear(key) {
    return buckets.delete(key);
  }

  return {
    limited,
    exceeded,
    clear,
    sweep,
    size: () => buckets.size,
    maxKeys
  };
}
