// The first tests over the rendering layer.
//
// public/app.js is fourteen thousand lines and had one test, for the service worker. Every
// defect found in the last two rounds lived in it, and the suite was green throughout. These
// cover the pure helpers now extracted into public/view-helpers.mjs, and they are written
// around the rule that file keeps: a figure is measured or it is absent, never invented.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  esc, roleLabel, normaliseUser, formatTimeAgo, gradeBand, PASS_MARK,
  scoreCell, passCell, trendPill, trendLine, donutMarkup, activityChartMarkup, trendLineMarkup,
  figure, ratioPct, plural, dateText
} from '../public/view-helpers.mjs';

// --- escaping ---------------------------------------------------------------------------

test('every character that can break out of markup is escaped', () => {
  assert.equal(esc('<script>'), '&lt;script&gt;');
  assert.equal(esc('a & b'), 'a &amp; b');
  assert.equal(esc('say "hi"'), 'say &quot;hi&quot;');
  assert.equal(esc("it's"), 'it&#39;s');
});

test('an attribute cannot be closed from an escaped value', () => {
  // The attack this prevents: a name of `" onmouseover="alert(1)` interpolated into a title.
  const hostile = '" onmouseover="alert(1)';
  assert.ok(!esc(hostile).includes('"'), 'no bare quote survives');
});

test('null and undefined render as nothing, not as the words', () => {
  assert.equal(esc(null), '');
  assert.equal(esc(undefined), '');
  assert.equal(esc(0), '0', 'zero is a value, not an absence');
  assert.equal(esc(false), 'false');
});

// --- names -------------------------------------------------------------------------------

test('a person has one name whichever field the server used', () => {
  assert.equal(normaliseUser({ name: 'A' }).name, 'A');
  assert.equal(normaliseUser({ fullName: 'B' }).name, 'B');
  assert.equal(normaliseUser({ full_name: 'C' }).name, 'C');
  assert.equal(normaliseUser({ email: 'd@e.f' }).name, 'd@e.f');
  assert.equal(normaliseUser({}).name, 'Account');
});

test('normalising a user does not alter the original', () => {
  const user = { fullName: 'B' };
  normaliseUser(user);
  assert.equal(user.name, undefined, 'the caller’s object is left alone');
});

test('an unknown role is shown as given rather than blank', () => {
  assert.equal(roleLabel('HOD'), 'Department Head (HoD)');
  assert.equal(roleLabel('REGISTRAR'), 'REGISTRAR');
});

// --- time ---------------------------------------------------------------------------------

const AT = Date.parse('2026-12-02T12:00:00Z');

test('how long ago, in words', () => {
  const ago = (ms) => formatTimeAgo(new Date(AT - ms).toISOString(), AT);
  assert.equal(ago(5_000), '5s ago');
  assert.equal(ago(60_000), '1 min ago');
  assert.equal(ago(120_000), '2 mins ago');
  assert.equal(ago(3_600_000), '1 hour ago');
  assert.equal(ago(7_200_000), '2 hours ago');
  assert.equal(ago(86_400_000), '1 day ago');
  assert.equal(ago(3 * 86_400_000), '3 days ago');
});

test('the singular is used for one, on every unit', () => {
  // "1 mins ago" and "1 days ago" were both reachable before this was extracted.
  for (const ms of [60_000, 3_600_000, 86_400_000]) {
    const text = formatTimeAgo(new Date(AT - ms).toISOString(), AT);
    assert.ok(!/\b1 \w+s ago/.test(text), `${text} uses a plural for one`);
  }
});

test('a missing or unreadable date does not render as Invalid Date or NaN', () => {
  assert.equal(formatTimeAgo(null, AT), 'Just now');
  assert.equal(formatTimeAgo('', AT), 'Just now');
  assert.equal(formatTimeAgo('not a date', AT), 'Just now');
});

test('a date in the future does not render as a negative age', () => {
  const text = formatTimeAgo(new Date(AT + 60_000).toISOString(), AT);
  assert.ok(!text.includes('-'), `${text} should not be negative`);
});

// --- grades --------------------------------------------------------------------------------

test('the bands match the server, so one student has one grade', () => {
  assert.equal(gradeBand(95), 'Distinction');
  assert.equal(gradeBand(80), 'First class');
  assert.equal(gradeBand(62), 'Second class');
  assert.equal(gradeBand(PASS_MARK), 'Pass');
  assert.equal(gradeBand(PASS_MARK - 1), null);
});

test('the screen does not carry a pass mark of its own', () => {
  // The certificate screen used 70, against a real pass mark of 50, and printed
  // "Ineligible (< 70%)" for students the server would have issued a certificate to.
  assert.equal(PASS_MARK, 50);
  assert.equal(gradeBand(55), 'Pass', '55% is a pass, whatever a screen once claimed');
  assert.equal(gradeBand(72), 'Second class');
});

test('a figure that is not a number is in no band', () => {
  for (const bad of [null, undefined, NaN, '85', Infinity]) {
    assert.equal(gradeBand(bad), null, String(bad));
  }
});

// --- cells ----------------------------------------------------------------------------------

test('an ungraded score is an em dash, not a zero', () => {
  // This is the whole point: a column of percentages must never contain a number that
  // nothing measured, and 0% reads as "they scored nothing".
  for (const nothing of [null, undefined, {}, { hasData: false, averagePct: 0 }]) {
    const cell = scoreCell(nothing);
    assert.ok(cell.includes('—'), `${JSON.stringify(nothing)} should render as an em dash`);
    assert.ok(!cell.includes('0%'), 'and never as 0%');
  }
});

test('a graded score renders the figure', () => {
  assert.equal(scoreCell({ hasData: true, averagePct: 73 }), '<strong>73%</strong>');
});

test('the pill turns on the pass mark, not on an arbitrary threshold', () => {
  assert.match(scoreCell({ hasData: true, averagePct: PASS_MARK }, { pill: true }), /pill green/);
  assert.match(scoreCell({ hasData: true, averagePct: PASS_MARK - 1 }, { pill: true }), /pill orange/);
});

test('a score may carry its own pass mark, and it is honoured', () => {
  assert.match(scoreCell({ hasData: true, averagePct: 60, passMark: 65 }, { pill: true }), /pill orange/);
  assert.match(scoreCell({ hasData: true, averagePct: 60, passMark: 55 }, { pill: true }), /pill green/);
});

test('an absent pass rate is an em dash too', () => {
  assert.ok(passCell(null).includes('—'));
  assert.ok(passCell({ hasData: false }).includes('—'));
  assert.match(passCell({ hasData: true, passRatePct: 80 }), /pill green.*80%/);
  assert.match(passCell({ hasData: true, passRatePct: 20 }), /pill orange/);
});

// --- trends -----------------------------------------------------------------------------------

test('a trend is only ever an arrow when it was divided out of two real counts', () => {
  // lib/trends.mjs sets `comparable`. Anything else gets the plain pill and no arrow, because
  // an arrow is a claim about direction.
  //
  // The fixture carries a real `pct` deliberately. The first version of this test used
  // { comparable: false } with no pct at all, so both halves of the condition were false at
  // once and dropping the `comparable` check still produced the right answer -- a mutation
  // run walked straight through it. A trend that has a percentage but is not comparable is
  // the case that separates them, and it is the real one: lib/trends.mjs reports a figure
  // alongside comparable: false when the earlier window had nothing to divide by.
  const notComparable = trendPill({ comparable: false, pct: 42, text: 'No earlier period', explain: 'why' });
  assert.ok(!notComparable.includes('↑'), 'a percentage without a comparison is not an increase');
  assert.ok(!notComparable.includes('↓'), 'nor a decrease');

  assert.ok(trendPill({ comparable: true, pct: 12, text: '12%' }).includes('↑'));
  assert.ok(trendPill({ comparable: true, pct: -12, text: '12%' }).includes('↓'));
});

test('a trend of exactly zero is neither up nor down', () => {
  const flat = trendPill({ comparable: true, pct: 0, text: 'no change' });
  assert.ok(!flat.includes('↑') && !flat.includes('↓'), 'zero gets no arrow');
});

test('a comparable trend whose pct is not a number falls back to the plain pill', () => {
  const pill = trendPill({ comparable: true, pct: null, text: 'unknown', explain: 'e' });
  assert.ok(!pill.includes('↑') && !pill.includes('↓'));
});

test('no trend at all renders nothing, rather than an empty pill', () => {
  assert.equal(trendPill(null), '');
  assert.equal(trendPill(undefined), '');
  assert.equal(trendLine(null), '');
  assert.equal(trendLine({}), '', 'a trend with no explanation has nothing to say');
});

test('a trend explanation is escaped, including inside the title attribute', () => {
  const pill = trendPill({ comparable: true, pct: 5, text: '5%', explain: '" onload="x' });
  assert.ok(!/title="[^"]*" on/.test(pill.replace('title="', '')), 'the title cannot be closed');
  assert.ok(pill.includes('&quot;'));
});

// --- the donut ---------------------------------------------------------------------------------

test('nothing to divide says so, rather than drawing an empty ring', () => {
  for (const nothing of [null, { hasData: false }, { hasData: true, arcs: [] }]) {
    assert.match(donutMarkup(nothing), /no outcomes to break down/);
  }
});

test('a donut draws one arc per outcome, with its own colour', () => {
  const markup = donutMarkup({
    hasData: true, total: 10,
    arcs: [{ label: 'Passed', count: 7, pct: 70, dash: 'x', offset: '0' },
           { label: 'Failed', count: 3, pct: 30, dash: 'y', offset: '1' }]
  });
  assert.equal((markup.match(/<circle/g) || []).length, 3, 'two arcs plus the track');
  assert.match(markup, /Passed/);
  assert.match(markup, /7 &middot; 70%/);
});

test('an outcome label is escaped', () => {
  const markup = donutMarkup({
    hasData: true, total: 1,
    arcs: [{ label: '<img src=x>', count: 1, pct: 100, dash: 'd', offset: '0' }]
  });
  assert.ok(!markup.includes('<img'), 'the label cannot introduce an element');
});

// --- the activity chart ---------------------------------------------------------------------------

test('an empty window says what fell outside it, rather than drawing a flat line', () => {
  const markup = activityChartMarkup({ series: { hasData: false, days: 30, outside: 4, undated: 2 } });
  assert.match(markup, /no activity to chart/);
  assert.match(markup, /4 fall outside this window/);
  assert.match(markup, /2 records carry no date/);
  assert.ok(!markup.includes('<svg'), 'nothing is drawn');
});

test('one undated record is reported in the singular', () => {
  const markup = activityChartMarkup({ series: { hasData: false, days: 30, undated: 1 } });
  assert.match(markup, /1 record carry no date/);
});

test('a chart with data draws the path the server worked out', () => {
  const markup = activityChartMarkup({
    series: { hasData: true, days: 7, total: 12, peak: { label: 'Tue', count: 5 } },
    path: { width: 100, height: 50, line: 'M0 0', area: 'M0 0Z', coords: [{ label: 'Mon' }, { label: 'Tue' }] }
  });
  assert.match(markup, /<svg/);
  assert.match(markup, /12 submissions over 7 days/);
  assert.match(markup, /Busiest day: Tue, with 5/);
});

test('one submission is reported in the singular', () => {
  const markup = activityChartMarkup({
    series: { hasData: true, days: 7, total: 1, peak: { label: 'Tue', count: 1 } },
    path: { width: 100, height: 50, line: 'M0 0', area: 'M0 0Z', coords: [{ label: 'Tue' }] }
  });
  assert.match(markup, /1 submission over 7 days/);
  assert.ok(!/1 submissions/.test(markup));
});

// --- the rule ------------------------------------------------------------------------------------

test('a figure that is not a number renders as absent, never as a plausible default', () => {
  // The defect: `s.overallAvgScore || 70`, `s.totalLabs || 16`, `summary.mrr || 36000`.
  for (const missing of [null, undefined, NaN, 'seventy']) {
    const out = figure(missing, { suffix: '%' });
    assert.match(out, /—/, String(missing));
    assert.ok(!/\d/.test(out), `${out} contains a digit for a value nothing recorded`);
  }
});

test('zero is a measurement and is rendered as one', () => {
  assert.equal(figure(0, { suffix: '%' }), '0%');
  assert.ok(!figure(0).includes('—'), 'zero is not absence');
});

test('an absent figure can say what is missing instead of an em dash', () => {
  assert.match(figure(null, { absent: 'No quota recorded' }), /No quota recorded/);
});

test('a ratio over no cohort is null, not zero', () => {
  // A progress bar at 0% says "nobody has done it". Null says "there was nobody to do it",
  // and the two are not the same thing: the second is a gap in the records.
  assert.equal(ratioPct(0, 0), null);
  assert.equal(ratioPct(5, null), null);
  assert.equal(ratioPct(5, -1), null);
  assert.equal(ratioPct(null, 10), null);
  assert.equal(ratioPct(0, 10), 0, 'none of ten is a real zero');
  assert.equal(ratioPct(5, 10), 50);
});

test('a ratio is rounded, not truncated', () => {
  assert.equal(ratioPct(2, 3), 67);
});

test('plural agrees', () => {
  assert.equal(plural(1, 'submission'), '1 submission');
  assert.equal(plural(2, 'submission'), '2 submissions');
  assert.equal(plural(0, 'submission'), '0 submissions');
  assert.equal(plural(1, 'class', 'classes'), '1 class');
  assert.equal(plural(3, 'class', 'classes'), '3 classes');
});

test('dateText says there is no date rather than Invalid Date', () => {
  // new Date(undefined).toLocaleDateString() is the string "Invalid Date", which the
  // faculty dashboard would have printed into a sentence. An absent date is absent.
  assert.equal(dateText(null), 'No closing date');
  assert.equal(dateText(undefined), 'No closing date');
  assert.equal(dateText(''), 'No closing date');
  assert.equal(dateText('not a date'), 'No closing date');
  assert.equal(dateText(null, { absent: 'Not scheduled' }), 'Not scheduled');
});

test('dateText renders a real timestamp as a date a person reads', () => {
  // The screen was printing the raw ISO string into a line of prose.
  // Midday, so that no reader's time zone rolls it into the next day. My first version of
  // this used 23:59:59Z and asserted the year, which fails east of UTC -- in India that
  // instant is the 1st of January. The helper was right and the test was wrong.
  const out = dateText('2026-06-15T12:00:00Z');
  assert.ok(!out.includes('T'), 'no ISO T separator in what a person reads');
  assert.ok(/2026/.test(out), 'the year is there');
  assert.ok(out.length < 30, 'short enough for a line of prose');

  const withTime = dateText('2026-06-15T12:00:00Z', { withTime: true });
  assert.ok(withTime.length > out.length, 'withTime adds a clock time');
  assert.ok(withTime.startsWith(out), 'and keeps the date in front of it');
});

// --- line chart -------------------------------------------------------------------------

test("trendLineMarkup draws nothing when there is nothing measured", () => {
  assert.equal(trendLineMarkup([]), "");
  assert.equal(trendLineMarkup(null), "");
  assert.equal(trendLineMarkup([{ label: "Mar 5", value: null }]), "", "a missing count is not drawn as zero");
});

test("trendLineMarkup puts every recorded value and label on the chart, escaped", () => {
  const out = trendLineMarkup([{ label: "Mar 5", value: 3 }, { label: "<b>Mar 6</b>", value: 1 }]);
  assert.match(out, /<polyline /);
  assert.match(out, />3</);
  assert.match(out, />1</);
  assert.ok(out.includes("&lt;b&gt;Mar 6&lt;/b&gt;"), "labels are escaped");
  assert.ok(!out.includes("<b>Mar 6"), "no raw markup from a label");
});

test("trendLineMarkup scales to the tallest point and handles a single point", () => {
  const one = trendLineMarkup([{ label: "Only", value: 4 }]);
  assert.match(one, /left:50.00%/, "a single point sits in the middle");
  const two = trendLineMarkup([{ label: "a", value: 0 }, { label: "b", value: 10 }]);
  assert.ok(!/NaN/.test(two), "no NaN coordinates");
});
