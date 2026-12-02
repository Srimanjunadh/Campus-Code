// Tests for lib/admin-metrics.mjs.
//
// The super admin overview drew a fixed curve, a fixed donut around 16,204, four written-in
// performance figures, and a participation score from Math.random(). So the tests that matter
// are the ones that pin a drawn shape to the numbers behind it, and the ones that check the
// module refuses to produce a figure it cannot measure.
//
// Run: node --test scripts/test-admin-metrics.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  dailySeries, seriesPath, breakdown, donutArcs,
  participation, responseTimes, uptimeSince
} from '../lib/admin-metrics.mjs';

const NOW = Date.parse('2026-12-02T12:00:00Z');
const daysAgo = n => new Date(NOW - n * 86400_000).toISOString();
const at = (...offsets) => offsets.map((d, i) => ({ id: 's' + i, createdAt: daysAgo(d) }));

// ---------------------------------------------------------------------------
// The daily series
// ---------------------------------------------------------------------------

test('every day in the window is present, empty ones included', () => {
  const s = dailySeries(at(0, 5), { now: NOW, days: 30 });
  assert.equal(s.points.length, 30);
  assert.equal(s.total, 2);
  assert.equal(s.points.filter(p => p.count === 0).length, 28);
});

test('the series runs oldest first and ends on today', () => {
  const s = dailySeries(at(0), { now: NOW, days: 7 });
  assert.equal(s.points.length, 7);
  assert.equal(s.points[6].iso, '2026-12-02');
  assert.equal(s.points[0].iso, '2026-11-26');
  assert.equal(s.points[6].count, 1, 'todays record lands on the last day');
});

test('two on the same day are counted on that day, not spread out', () => {
  const s = dailySeries([{ createdAt: daysAgo(3) }, { createdAt: daysAgo(3) }], { now: NOW, days: 10 });
  assert.equal(s.max, 2);
  assert.equal(s.points.filter(p => p.count > 0).length, 1);
});

test('records older than the window are reported as outside, not folded into day one', () => {
  const s = dailySeries(at(2, 200, 400), { now: NOW, days: 30 });
  assert.equal(s.total, 1);
  assert.equal(s.outside, 2);
  assert.equal(s.points[0].count, 0, 'the oldest day is not a dumping ground');
});

test('records with no date are counted as undated rather than dropped', () => {
  const s = dailySeries([{ id: 'a' }, { createdAt: 'nonsense' }, ...at(1)], { now: NOW });
  assert.equal(s.undated, 2);
  assert.equal(s.total, 1);
});

test('a future date is not a measurement', () => {
  const s = dailySeries([{ createdAt: new Date(NOW + 86400_000).toISOString() }], { now: NOW });
  assert.equal(s.total, 0);
  assert.equal(s.outside, 1);
  assert.equal(s.hasData, false);
});

test('nothing in the window says so, instead of thirty measured zeroes', () => {
  const s = dailySeries(at(90, 120), { now: NOW });
  assert.equal(s.hasData, false);
  assert.equal(s.max, 0);
  assert.equal(s.peak, null);
});

test('the peak is the real busiest day, with its own label', () => {
  const s = dailySeries([...at(4, 4, 4), ...at(9)], { now: NOW, days: 30 });
  assert.equal(s.peak.count, 3);
  assert.equal(s.peak.iso, '2026-11-28');
  assert.equal(s.peak.label, 'Nov 28');
});

test('a named date field is honoured', () => {
  const s = dailySeries([{ submittedAt: daysAgo(1) }], { now: NOW, dateField: 'submittedAt' });
  assert.equal(s.total, 1);
});

// ---------------------------------------------------------------------------
// The drawn path
// ---------------------------------------------------------------------------

test('the path is null when there is nothing to draw, not a flat line', () => {
  // The old chart drew the same confident upward curve whatever the data was. A caller that
  // gets null has to decide what to say, which is the point.
  assert.equal(seriesPath(dailySeries([], { now: NOW })), null);
  assert.equal(seriesPath(dailySeries(at(400), { now: NOW })), null);
  assert.equal(seriesPath(null), null);
});

test('the busiest day is drawn at the top and an empty day at the bottom', () => {
  const s = dailySeries([...at(0, 0, 0), ...at(6)], { now: NOW, days: 7 });
  const p = seriesPath(s, { width: 600, height: 160, top: 10 });
  const top = p.coords.find(c => c.count === 3);
  const bottom = p.coords.find(c => c.count === 0);
  assert.equal(top.y, 10, 'the peak sits at the top of the band');
  assert.equal(bottom.y, 160, 'an empty day sits on the floor');
  assert.ok(top.y < bottom.y, 'more is higher up the screen');
});

test('a day with twice the count is drawn twice as far up the band', () => {
  const s = dailySeries([...at(0, 0, 0, 0), ...at(1, 1)], { now: NOW, days: 3 });
  const p = seriesPath(s, { width: 300, height: 100, top: 0 });
  const four = p.coords.find(c => c.count === 4);
  const two = p.coords.find(c => c.count === 2);
  assert.equal(four.y, 0);
  assert.equal(two.y, 50, 'half the peak is halfway up');
});

test('the x positions are evenly spread across the full width', () => {
  const s = dailySeries(at(0), { now: NOW, days: 5 });
  const p = seriesPath(s, { width: 400, height: 100 });
  assert.deepEqual(p.coords.map(c => c.x), [0, 100, 200, 300, 400]);
});

test('the area closes back along the floor so a fill cannot float', () => {
  const s = dailySeries(at(0), { now: NOW, days: 4 });
  const p = seriesPath(s, { width: 120, height: 90 });
  assert.match(p.area, /L 120 90 L 0 90 Z$/);
});

// ---------------------------------------------------------------------------
// The breakdown and the donut
// ---------------------------------------------------------------------------

test('counts and percentages come from the records', () => {
  const b = breakdown([
    { status: 'EVALUATED' }, { status: 'EVALUATED' }, { status: 'EVALUATED' }, { status: 'PENDING_REVIEW' }
  ]);
  assert.equal(b.total, 4);
  assert.deepEqual(b.segments.map(s => [s.key, s.count, s.pct]), [['EVALUATED', 3, 75], ['PENDING_REVIEW', 1, 25]]);
  assert.equal(b.segments[1].label, 'Pending review');
});

test('a missing status is called not recorded, rather than guessed at', () => {
  const b = breakdown([{ status: 'EVALUATED' }, {}, { status: null }, { status: '' }]);
  const unrecorded = b.segments.find(s => s.key === 'UNRECORDED');
  assert.equal(unrecorded.count, 3);
  assert.equal(unrecorded.label, 'Not recorded');
});

test('percentages add up to a hundred, or say why not', () => {
  const b = breakdown([{ status: 'A' }, { status: 'B' }, { status: 'C' }]);
  const sum = b.segments.reduce((t, s) => t + s.pct, 0);
  assert.ok(Math.abs(sum - 100) < 0.2, 'got ' + sum);
});

test('nothing to break down says so', () => {
  const b = breakdown([]);
  assert.equal(b.hasData, false);
  assert.equal(b.total, 0);
  assert.deepEqual(b.segments, []);
  assert.deepEqual(donutArcs(b), []);
});

test('the donut arcs are the real proportions of the real circumference', () => {
  // Deliberately lopsided: three of one and one of the other. Equal counts would pass even
  // if the ring were simply divided by the number of segments, which is what the old fixed
  // dasharrays amounted to.
  const b = breakdown([{ status: 'A' }, { status: 'A' }, { status: 'A' }, { status: 'B' }]);
  const arcs = donutArcs(b, { radius: 10 });
  const circumference = 2 * Math.PI * 10;
  const drawn = arcs.map(a => Number(a.dash.split(' ')[0]));
  assert.equal(arcs.length, 2);
  assert.ok(Math.abs(drawn[0] - circumference * 0.75) < 0.05, 'three quarters of the records is three quarters of the ring, got ' + drawn[0]);
  assert.ok(Math.abs(drawn[1] - circumference * 0.25) < 0.05, 'one quarter is one quarter, got ' + drawn[1]);
  assert.ok(Math.abs(drawn[0] + drawn[1] - circumference) < 0.05, 'the arcs fill the ring exactly');
  assert.ok(drawn[0] > drawn[1] * 2, 'the bigger share is visibly the bigger arc');
});

test('each arc starts where the one before it ended', () => {
  const b = breakdown([{ status: 'A' }, { status: 'A' }, { status: 'A' }, { status: 'B' }]);
  const arcs = donutArcs(b, { radius: 38 });
  assert.equal(arcs[0].offset, 0);
  const firstLength = Number(arcs[0].dash.split(' ')[0]);
  assert.ok(Math.abs(arcs[1].offset + firstLength) < 0.05, 'the second arc begins after the first');
});

// ---------------------------------------------------------------------------
// Participation, which used to be a dice roll
// ---------------------------------------------------------------------------

test('participation is the share who took part, and says what of', () => {
  const p = participation({ eligible: 40, tookPart: 10 });
  assert.equal(p.pct, 25);
  assert.equal(p.text, '10 of 40 students');
  assert.equal(p.comparable, true);
});

test('a college with no students has no participation rate, not 0% and not 80%', () => {
  // The old code returned Math.floor(75 + Math.random() * 20) here, so a college that had
  // enrolled nobody scored somewhere in the high seventies, differently on every reload.
  const p = participation({ eligible: 0, tookPart: 0 });
  assert.equal(p.pct, null);
  assert.equal(p.comparable, false);
  assert.match(p.text, /No students enrolled/);
});

test('participation is the same every time it is worked out', () => {
  const runs = new Set(Array.from({ length: 50 }, () => participation({ eligible: 7, tookPart: 3 }).pct));
  assert.equal(runs.size, 1, 'a measurement does not change between reloads');
  assert.equal([...runs][0], 42.9);
});

test('participation cannot exceed everyone', () => {
  const p = participation({ eligible: 5, tookPart: 9 });
  assert.equal(p.pct, 100);
  assert.equal(p.tookPart, 5);
});

// ---------------------------------------------------------------------------
// Performance, which used to be four written-in figures
// ---------------------------------------------------------------------------

test('with no timings recorded it says it has not measured, not 245 ms', () => {
  const r = responseTimes([]);
  assert.equal(r.hasData, false);
  assert.equal(r.medianMs, null);
  assert.equal(r.p95Ms, null);
  assert.match(r.text, /Not measured yet/);
});

test('the median and p95 come from the samples given', () => {
  const r = responseTimes([10, 20, 30, 40, 1000]);
  assert.equal(r.count, 5);
  assert.equal(r.medianMs, 30);
  assert.equal(r.p95Ms, 1000);
  assert.match(r.text, /over the last 5 requests/);
});

test('one slow request moves the p95 but does not swallow the median', () => {
  const quick = Array.from({ length: 99 }, () => 12);
  const r = responseTimes([...quick, 9000]);
  assert.equal(r.medianMs, 12, 'the typical request is still reported as typical');
  assert.equal(r.p95Ms, 12);
  assert.ok(r.count === 100);
});

test('rubbish samples are ignored rather than turned into a number', () => {
  const r = responseTimes([null, undefined, 'x', -5, NaN, 50]);
  assert.equal(r.count, 1);
  assert.equal(r.medianMs, 50);
});

test('uptime is how long this process has run, not a percentage it cannot know', () => {
  const started = NOW - (2 * 3600_000 + 15 * 60_000);
  const u = uptimeSince(started, NOW);
  assert.equal(u.text, '2h 15m');
  assert.equal(u.hasData, true);
  assert.ok(!('pct' in u), 'there is no uptime percentage to report');
});

test('uptime reads sensibly across minutes, hours and days', () => {
  assert.equal(uptimeSince(NOW - 20_000, NOW).text, 'Under a minute');
  assert.equal(uptimeSince(NOW - 60_000, NOW).text, '1 minute');
  assert.equal(uptimeSince(NOW - 5 * 60_000, NOW).text, '5 minutes');
  assert.equal(uptimeSince(NOW - 3 * 86400_000 - 3600_000, NOW).text, '3d 1h');
});

test('an unknown or impossible start time is unknown', () => {
  assert.equal(uptimeSince(null, NOW).hasData, false);
  assert.equal(uptimeSince('nonsense', NOW).hasData, false);
  assert.equal(uptimeSince(NOW + 60_000, NOW).hasData, false);
});

// ---------------------------------------------------------------------------
// The whole point, stated once
// ---------------------------------------------------------------------------

test('no figure is produced from an empty platform', () => {
  // A brand new deployment with nothing in it. Every number the old overview showed was
  // non-zero and impressive on exactly this input.
  const series = dailySeries([], { now: NOW });
  const outcomes = breakdown([]);

  assert.equal(series.hasData, false);
  assert.equal(seriesPath(series), null);
  assert.equal(outcomes.hasData, false);
  assert.deepEqual(donutArcs(outcomes), []);
  assert.equal(participation({ eligible: 0 }).pct, null);
  assert.equal(responseTimes([]).medianMs, null);
});

// ---------------------------------------------------------------------------
// Response times that are about the application, not about the health check
// ---------------------------------------------------------------------------

test('health polling is left out of the headline figure', () => {
  // Sixty health checks at 1ms and four real requests at 100ms. Counting the health checks
  // gives a 1ms median, which is a measurement of how fast this process can answer a
  // question about itself.
  const samples = [
    ...Array.from({ length: 60 }, () => ({ ms: 1, route: '/api/health' })),
    ...Array.from({ length: 4 }, () => ({ ms: 100, route: '/api/courses' }))
  ];
  const r = responseTimes(samples);
  assert.equal(r.medianMs, 100);
  assert.equal(r.count, 4);
  assert.equal(r.excluded, 60);
  assert.match(r.text, /not counting 60 health checks/);
});

test('one excluded health check is reported in the singular', () => {
  const r = responseTimes([{ ms: 1, route: '/api/health' }, { ms: 40, route: '/api/users' }]);
  assert.match(r.text, /not counting 1 health check$/);
});

test('the live health probe is excluded too, since it is polled the same way', () => {
  const r = responseTimes([
    { ms: 1, route: '/api/platform/health-live' },
    { ms: 50, route: '/api/users' }
  ]);
  assert.equal(r.medianMs, 50);
  assert.equal(r.excluded, 1);
});

test('a route that merely starts with health is not excluded', () => {
  const r = responseTimes([{ ms: 80, route: '/api/health-report' }]);
  assert.equal(r.excluded, 0);
  assert.equal(r.medianMs, 80);
});

test('with nothing but health checks, they are reported rather than nothing being', () => {
  // Better to say "1 ms over 3 health checks" than to claim no measurement exists.
  const r = responseTimes([
    { ms: 1, route: '/api/health' }, { ms: 2, route: '/api/health' }, { ms: 3, route: '/api/health' }
  ]);
  assert.equal(r.hasData, true);
  assert.equal(r.count, 3);
  assert.equal(r.medianMs, 2);
});

test('plain numbers still work, for a caller that records no route', () => {
  const r = responseTimes([10, 20, 30]);
  assert.equal(r.medianMs, 20);
  assert.equal(r.excluded, 0);
});

test('an unreadable timing is not a request that took no time', () => {
  const r = responseTimes([{ ms: null, route: '/api/a' }, { ms: '5', route: '/api/a' }, { ms: 100, route: '/api/a' }]);
  assert.equal(r.count, 1);
  assert.equal(r.medianMs, 100, 'a null and a string must not drag the median to zero');
});

test('the slowest routes are named, so a slow platform can be acted on', () => {
  const r = responseTimes([
    { ms: 500, route: '/api/reports/platform' }, { ms: 700, route: '/api/reports/platform' },
    { ms: 20, route: '/api/courses' }, { ms: 30, route: '/api/courses' },
    { ms: 5, route: '/api/health' }
  ]);
  assert.equal(r.slowest[0].route, '/api/reports/platform');
  assert.equal(r.slowest[0].requests, 2);
  assert.equal(r.slowest[0].worstMs, 700);
  assert.ok(!r.slowest.some(x => x.route === '/api/health'), 'health is not ranked');
});

test('no samples at all is stated, not shown as nought milliseconds', () => {
  const r = responseTimes([]);
  assert.equal(r.hasData, false);
  assert.equal(r.medianMs, null);
  assert.deepEqual(r.slowest, []);
});

// ---------------------------------------------------------------------------
// Uptime that distinguishes a fresh deploy from a crash loop
// ---------------------------------------------------------------------------

const AT = Date.parse('2026-12-02T12:00:00Z');
const ago = mins => new Date(AT - mins * 60_000).toISOString();

test('uptime counts the restarts behind it', () => {
  const u = uptimeSince(AT - 6 * 60_000, AT, { starts: [ago(600), ago(300), ago(6)] });
  assert.equal(u.restarts, 2, 'three starts is two restarts');
  assert.match(u.text, /6 minutes, after 2 restarts in 30 days/);
});

test('a long-running server says so rather than listing restarts it has not had', () => {
  const u = uptimeSince(AT - 3 * 86400_000, AT, { starts: [new Date(AT - 3 * 86400_000).toISOString()] });
  assert.equal(u.restarts, 0);
  assert.match(u.text, /no restarts in 30 days/);
});

test('a crash loop is visible in the figure', () => {
  const starts = Array.from({ length: 20 }, (_, i) => ago(20 - i));
  const u = uptimeSince(AT - 60_000, AT, { starts });
  assert.equal(u.restarts, 19);
  assert.match(u.text, /after 19 restarts/);
});

test('restarts outside the window are not counted', () => {
  const u = uptimeSince(AT - 60_000, AT, {
    starts: [new Date(AT - 90 * 86400_000).toISOString(), ago(1)]
  });
  assert.equal(u.restarts, 0);
});

test('a start recorded in the future is not a restart', () => {
  const u = uptimeSince(AT - 60_000, AT, { starts: [ago(1), new Date(AT + 86400_000).toISOString()] });
  assert.equal(u.restarts, 0);
});

test('with no record of starts, no restart figure is claimed', () => {
  const u = uptimeSince(AT - 60_000, AT);
  assert.equal(u.restarts, null);
  assert.equal(u.text, '1 minute', 'the duration alone, with nothing claimed about restarts');
  assert.doesNotMatch(u.text, /restart/);
});

test('uptime still reports the duration it always did', () => {
  assert.equal(uptimeSince(AT - 90 * 60_000, AT).for, '1h 30m');
  assert.equal(uptimeSince(AT - 2 * 86400_000, AT).for, '2d 0h');
  assert.equal(uptimeSince(AT, AT).for, 'Under a minute');
});

test('an unreadable start time is unknown rather than nought', () => {
  const u = uptimeSince('not a date', AT);
  assert.equal(u.hasData, false);
  assert.equal(u.text, 'Unknown');
  assert.equal(u.restarts, null);
});
