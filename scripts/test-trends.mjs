// Tests for lib/trends.mjs.
//
// Almost all of these are about refusing to produce a number. The module exists because four
// growth figures on the super admin overview were written into the source rather than
// measured, so the thing worth testing is that every percentage it returns was divided out of
// two real counts, and that every case which cannot produce one says so instead.
//
// Run: node --test scripts/test-trends.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { changeOver, trendsFor, showsAsPercentage, DEFAULT_WINDOW_DAYS } from '../lib/trends.mjs';

const NOW = Date.parse('2026-12-02T12:00:00Z');
const daysAgo = n => new Date(NOW - n * 86400_000).toISOString();
const made = (...offsets) => offsets.map((d, i) => ({ id: 'x' + i, createdAt: daysAgo(d) }));

// ---------------------------------------------------------------------------
// Refusing to invent
// ---------------------------------------------------------------------------

test('an empty list says there are none, not 0%', () => {
  const out = changeOver([], { now: NOW });
  assert.equal(out.pct, null);
  assert.equal(out.comparable, false);
  assert.equal(out.text, 'Nothing yet');
});

test('a quiet period says no change, rather than showing a percentage of nothing', () => {
  const out = changeOver(made(400, 500), { now: NOW });
  assert.equal(out.current, 0);
  assert.equal(out.previous, 0);
  assert.equal(out.pct, null);
  assert.equal(out.text, 'No change');
  assert.match(out.explain, /Nothing new in the last 30 days/);
});

test('a rise from nothing gives a count, because it has no percentage', () => {
  // Four new against a previous period of zero is not "+400%" and is not "+100%". Any
  // percentage here would be invented, so it reports the four.
  const out = changeOver(made(3, 7, 12, 25), { now: NOW });
  assert.equal(out.current, 4);
  assert.equal(out.previous, 0);
  assert.equal(out.pct, null);
  assert.equal(out.comparable, false);
  assert.equal(out.text, '4 new');
  assert.match(out.explain, /no percentage to give/);
});

test('records with no date are counted and reported, not quietly dropped', () => {
  const out = changeOver([{ id: 'a' }, { id: 'b', createdAt: null }, { id: 'c', createdAt: 'nonsense' }], { now: NOW });
  assert.equal(out.undated, 3);
  assert.equal(out.comparable, false);
  assert.match(out.text, /No dates recorded/);
  assert.match(out.explain, /none of these 3 records carry a createdAt/i);
});

test('some dated and some not still works, and still says how many were undated', () => {
  const out = changeOver([...made(5, 40), { id: 'z' }], { now: NOW });
  assert.equal(out.current, 1);
  assert.equal(out.previous, 1);
  assert.equal(out.undated, 1);
  assert.equal(out.pct, 0);
  assert.equal(out.comparable, true);
});

test('a date in the future is not a measurement and is left out', () => {
  const out = changeOver([{ createdAt: new Date(NOW + 86400_000).toISOString() }, ...made(5, 40)], { now: NOW });
  assert.equal(out.current, 1, 'the future one is not counted as recent');
  assert.equal(out.previous, 1);
});

// ---------------------------------------------------------------------------
// Producing a real one
// ---------------------------------------------------------------------------

test('a real percentage is the two counts divided, and says which they were', () => {
  // 3 in the last 30 days, 2 in the 30 before: +50%.
  const out = changeOver(made(2, 10, 28, 35, 50), { now: NOW });
  assert.equal(out.current, 3);
  assert.equal(out.previous, 2);
  assert.equal(out.pct, 50);
  assert.equal(out.text, '+50%');
  assert.equal(out.direction, 'up');
  assert.equal(out.comparable, true);
  assert.match(out.explain, /3 in the last 30 days against 2 in the 30 before/);
});

test('a fall is reported as a fall, not hidden', () => {
  const out = changeOver(made(5, 35, 40, 45, 50), { now: NOW });
  assert.equal(out.current, 1);
  assert.equal(out.previous, 4);
  assert.equal(out.pct, -75);
  assert.equal(out.text, '-75%');
  assert.equal(out.direction, 'down');
});

test('equal periods are flat, with a real zero rather than a blank', () => {
  const out = changeOver(made(5, 10, 35, 40), { now: NOW });
  assert.equal(out.pct, 0);
  assert.equal(out.direction, 'flat');
  assert.equal(out.comparable, true);
});

test('anything older than both periods is counted separately, not as "previous"', () => {
  const out = changeOver(made(5, 40, 300, 400), { now: NOW });
  assert.equal(out.current, 1);
  assert.equal(out.previous, 1);
  assert.equal(out.older, 2);
  assert.equal(out.total, 4);
});

test('the window is adjustable, and the explanation follows it', () => {
  const out = changeOver(made(2, 9), { now: NOW, days: 7 });
  assert.equal(out.days, 7);
  assert.equal(out.current, 1);
  assert.equal(out.previous, 1);
  assert.match(out.explain, /last 7 days against 1 in the 7 before/);
});

test('a different date field can be named', () => {
  const out = changeOver([{ joinedAt: daysAgo(3) }, { joinedAt: daysAgo(40) }],
    { now: NOW, dateField: 'joinedAt' });
  assert.equal(out.current, 1);
  assert.equal(out.previous, 1);
});

test('the window it measured is stated, so a screen can show what it covers', () => {
  const out = changeOver(made(5), { now: NOW });
  assert.equal(out.windowFrom, new Date(NOW - 30 * 86400_000).toISOString());
  assert.equal(DEFAULT_WINDOW_DAYS, 30);
});

// ---------------------------------------------------------------------------
// Several at once, and the guard
// ---------------------------------------------------------------------------

test('several lists at once, each measured on its own', () => {
  const out = trendsFor({
    universities: made(5, 40),
    users: made(1, 2, 3),
    courses: []
  }, { now: NOW });

  assert.equal(out.universities.pct, 0);
  assert.equal(out.users.text, '3 new');
  assert.equal(out.courses.text, 'Nothing yet');
});

test('a list can carry its own date field', () => {
  const out = trendsFor({
    signIns: { items: [{ at: daysAgo(2) }, { at: daysAgo(40) }], dateField: 'at' }
  }, { now: NOW });
  assert.equal(out.signIns.current, 1);
  assert.equal(out.signIns.previous, 1);
});

test('only a real percentage may be drawn as an arrow and a percentage', () => {
  // The guard that stops a screen rendering "↑ No change".
  assert.equal(showsAsPercentage(changeOver(made(2, 10, 35), { now: NOW })), true);
  assert.equal(showsAsPercentage(changeOver(made(2, 3), { now: NOW })), false, 'a rise from nothing');
  assert.equal(showsAsPercentage(changeOver([], { now: NOW })), false, 'nothing at all');
  assert.equal(showsAsPercentage(changeOver(made(400), { now: NOW })), false, 'a quiet period');
  assert.equal(showsAsPercentage(null), false);
  assert.equal(showsAsPercentage(undefined), false);
});

test('no returned text is ever a percentage that was not divided out', () => {
  // The whole point of the module, stated once over every shape of input it has.
  const cases = [
    [], made(400), made(1, 2, 3), made(2, 10, 35), [{ id: 'no date' }],
    made(5, 35, 40, 45), [{ createdAt: new Date(NOW + 1e9).toISOString() }]
  ];
  for (const items of cases) {
    const out = changeOver(items, { now: NOW });
    if (/%/.test(out.text)) {
      assert.equal(out.comparable, true, `"${out.text}" was shown without two real counts`);
      assert.ok(out.previous > 0, `"${out.text}" had nothing to divide by`);
      assert.equal(out.pct, Math.round(((out.current - out.previous) / out.previous) * 100),
        `"${out.text}" is not what its own counts work out to`);
    }
  }
});

test('the seeded demo data honestly reports no recent change', () => {
  // Every seeded record in this codebase is dated January 2026 and the clock says December,
  // so the true answer is "no change". The old hardcoded "+12%" claimed growth that the
  // data cannot support, which is exactly the failure this module is here to prevent.
  const seeded = made(300, 310, 320, 330);
  const out = changeOver(seeded, { now: NOW });
  assert.equal(out.text, 'No change');
  assert.equal(out.older, 4);
  assert.equal(showsAsPercentage(out), false);
});
