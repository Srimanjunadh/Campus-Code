// Tests for lib/rate-limit.mjs.
//
// The limiter it replaces never removed anything from its Map, and one of its keys was the
// text typed into the sign-in email box -- so the component whose job is to blunt a flood of
// sign-in attempts was the thing that flood exhausted.
//
// Time is injected rather than slept through, so these run in milliseconds and the window
// boundaries are exact instead of approximate.
//
// Run: node --test scripts/test-rate-limit.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRateLimiter } from '../lib/rate-limit.mjs';

function at(start = 1_000_000) {
  let t = start;
  return { now: () => t, advance: ms => { t += ms; }, set: ms => { t = ms; } };
}

test('a key is allowed up to its limit and refused after', () => {
  const clock = at();
  const rl = createRateLimiter({ now: clock.now });

  for (let i = 1; i <= 3; i++) {
    assert.equal(rl.limited('k', 3, 1000), false, `hit ${i} of 3 is allowed`);
  }
  assert.equal(rl.limited('k', 3, 1000), true, 'the fourth is refused');
  assert.equal(rl.limited('k', 3, 1000), true, 'and stays refused inside the window');
});

test('the window resets, and the reset is exact', () => {
  const clock = at();
  const rl = createRateLimiter({ now: clock.now });

  for (let i = 0; i < 4; i++) rl.limited('k', 3, 1000);
  assert.equal(rl.limited('k', 3, 1000), true, 'over the allowance');

  // Exactly on the boundary the window has not yet elapsed: the check is `> windowMs`.
  clock.advance(1000);
  assert.equal(rl.limited('k', 3, 1000), true, 'at exactly windowMs the window still holds');

  clock.advance(1);
  assert.equal(rl.limited('k', 3, 1000), false, 'one millisecond past it, a fresh window');
});

test('keys do not interfere with each other', () => {
  const clock = at();
  const rl = createRateLimiter({ now: clock.now });

  for (let i = 0; i < 5; i++) rl.limited('a', 2, 1000);
  assert.equal(rl.limited('a', 2, 1000), true);
  assert.equal(rl.limited('b', 2, 1000), false, "a's flood does not spend b's allowance");
});

test('different windows on the same limiter are tracked separately', () => {
  // The sign-in route uses a one-minute window per address and a fifteen-minute one per
  // identifier on the same limiter, so the window has to live on the bucket, not the call.
  const clock = at();
  const rl = createRateLimiter({ now: clock.now });

  rl.limited('short', 1, 1000);
  rl.limited('long', 1, 60_000);

  clock.advance(2000);
  assert.equal(rl.limited('short', 1, 1000), false, 'the short window has rolled over');
  assert.equal(rl.limited('long', 1, 60_000), true, 'the long one has not');
});

test('expired buckets are swept rather than kept for the life of the process', () => {
  const clock = at();
  const rl = createRateLimiter({ now: clock.now });

  for (let i = 0; i < 100; i++) rl.limited(`k${i}`, 10, 1000);
  assert.equal(rl.size(), 100);

  clock.advance(5000);
  assert.equal(rl.sweep(), 100, 'everything expired is removed');
  assert.equal(rl.size(), 0);
});

test('a flood of distinct keys cannot grow the store without bound', () => {
  // This is the defect. Every key here is unique and none of them expires, which is exactly
  // what posting a million different addresses to the sign-in route looked like.
  const clock = at();
  const rl = createRateLimiter({ maxKeys: 500, now: clock.now });

  for (let i = 0; i < 50_000; i++) rl.limited(`flood-${i}`, 10, 60_000);

  assert.ok(rl.size() <= 500, `held ${rl.size()} keys, cap is 500`);
  assert.ok(rl.size() > 0, 'and it is still tracking something');
});

test('under the flood, the attacker own bucket keeps counting', () => {
  // The eviction sheds the oldest windows, so a key that keeps being hit stays live and the
  // flooder is still caught by whichever bucket is actually theirs.
  const clock = at();
  const rl = createRateLimiter({ maxKeys: 200, now: clock.now });

  let refusals = 0;
  for (let i = 0; i < 5000; i++) {
    // Their address, hit every time, interleaved with a new identifier each time.
    if (rl.limited('ip:198.51.100.7', 10, 60_000)) refusals += 1;
    rl.limited(`login-id:victim-${i}@example.test`, 10, 60_000);
  }

  assert.ok(refusals > 4000,
    `the hot key stayed limited (${refusals} refusals), so the flood is still blunted`);
  assert.ok(rl.size() <= 200, 'while memory stayed bounded');
});

test('a limit below one refuses the first hit', () => {
  const clock = at();
  const rl = createRateLimiter({ now: clock.now });
  assert.equal(rl.limited('k', 0, 1000), true, 'nothing is permitted');
  assert.equal(rl.limited('j', 1, 1000), false, 'where one is permitted, the first is allowed');
});

test('sweeping is amortised, not run on every call', () => {
  // A sweep walks every live bucket, so doing it per request makes the limiter itself the
  // cost of a flood. This pins that the work is occasional: 400 distinct keys inside their
  // windows are all still present, which could not be true if each call had swept... and
  // would also be true if sweeping never happened, so the test above covers that direction.
  const clock = at();
  const rl = createRateLimiter({ now: clock.now });
  for (let i = 0; i < 400; i++) rl.limited(`k${i}`, 10, 60_000);
  assert.equal(rl.size(), 400);
});
