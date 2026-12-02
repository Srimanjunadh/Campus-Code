// Measurements for the administration overview.
//
// The super admin overview was drawn, not measured. The activity chart was one fixed SVG
// path with a tooltip reading "Mar 20 - 3,842 Events" written into the markup. The outcomes
// donut was four fixed dasharrays around the number 16,204. Platform performance was
// "99.9% / 245 ms / 4.8 / 5 / 92.3%", all four written in the source. Each university's
// participation was `Math.floor(75 + Math.random() * 20)`, so a college's figure changed on
// every reload and two colleges could be compared on numbers that were dice rolls.
//
// Everything here is worked out from records. Where the records cannot answer, the function
// returns a shape that says so, and the screen says so too. A chart with no data draws
// nothing rather than a confident upward curve.

const asTime = value => {
  if (value instanceof Date) return Number.isFinite(value.getTime()) ? value.getTime() : null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string' || !value.trim()) return null;
  const at = Date.parse(value);
  return Number.isFinite(at) ? at : null;
};

const dayKey = at => new Date(at).toISOString().slice(0, 10);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const shortDate = iso => {
  const d = new Date(iso + 'T00:00:00Z');
  return MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate();
};

/**
 * One count per day across a window, oldest first.
 *
 * Every day in the window is present, including the empty ones - a gap in the data is a fact
 * about the data, and a chart that silently closes the gap tells you the opposite.
 *
 * `hasData` is false when nothing at all landed in the window. A screen must check it before
 * drawing a line, because a line through thirty zeroes still looks like a measurement.
 */
export function dailySeries(items = [], { now = Date.now(), days = 30, dateField = 'createdAt' } = {}) {
  const at = asTime(now) ?? Date.now();
  const counts = new Map();
  let dated = 0, undated = 0, outside = 0;

  const from = at - (days - 1) * 86400_000;
  const fromDay = dayKey(from);

  for (const item of items) {
    const when = asTime(item?.[dateField]);
    if (when === null) { undated++; continue; }
    if (when > at) { outside++; continue; }
    const key = dayKey(when);
    if (key < fromDay) { outside++; continue; }
    counts.set(key, (counts.get(key) || 0) + 1);
    dated++;
  }

  const points = [];
  for (let i = 0; i < days; i++) {
    const iso = dayKey(from + i * 86400_000);
    points.push({ iso, label: shortDate(iso), count: counts.get(iso) || 0 });
  }

  const peak = points.reduce((best, p) => (p.count > best.count ? p : best), points[0] || { count: 0 });

  return {
    points, days, total: dated, undated, outside,
    max: points.reduce((m, p) => Math.max(m, p.count), 0),
    hasData: dated > 0,
    peak: dated > 0 ? { ...peak } : null
  };
}

/**
 * An SVG polyline for a series, so the drawn shape comes from the numbers.
 *
 * Returns null when there is nothing to draw rather than a flat line at the bottom, which
 * reads as "measured zero every day" even when the truth is "no records carry a date".
 */
export function seriesPath(series, { width = 540, height = 160, top = 8 } = {}) {
  const points = series?.points || [];
  if (!series?.hasData || points.length < 2) return null;

  const max = Math.max(series.max, 1);
  const step = width / (points.length - 1);
  const y = count => top + (height - top) * (1 - count / max);
  const round = n => Math.round(n * 100) / 100;

  const coords = points.map((p, i) => ({ ...p, x: round(i * step), y: round(y(p.count)) }));
  const line = coords.map((c, i) => (i === 0 ? 'M' : 'L') + ' ' + c.x + ' ' + c.y).join(' ');
  const last = coords[coords.length - 1];

  return {
    line,
    area: line + ' L ' + last.x + ' ' + height + ' L ' + coords[0].x + ' ' + height + ' Z',
    coords, width, height, max
  };
}

/**
 * How many of each value of `field`, with percentages that add up to what is there.
 *
 * Nothing is invented for a missing value: records without one are grouped as 'UNRECORDED'
 * and labelled as such, because "we do not know the status of 40 of these" is the finding.
 */
export function breakdown(items = [], { field = 'status', labels = {} } = {}) {
  const counts = new Map();
  for (const item of items) {
    const raw = item?.[field];
    const key = raw === undefined || raw === null || raw === '' ? 'UNRECORDED' : String(raw);
    counts.set(key, (counts.get(key) || 0) + 1);
  }

  const total = items.length;
  const pretty = key => key === 'UNRECORDED'
    ? 'Not recorded'
    : key.replace(/_/g, ' ').toLowerCase().replace(/^./, c => c.toUpperCase());

  const segments = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([key, count]) => ({
      key,
      label: labels[key] || pretty(key),
      count,
      pct: total > 0 ? Math.round((count / total) * 1000) / 10 : null
    }));

  return { total, segments, hasData: total > 0 };
}

/**
 * Dasharray segments for a donut, worked out from a breakdown.
 *
 * The circumference is the real one for the radius given, so the arcs are the proportions
 * and not four numbers chosen to look like them.
 */
export function donutArcs(result, { radius = 38 } = {}) {
  if (!result?.hasData || !result.total) return [];
  const circumference = 2 * Math.PI * radius;
  // `|| 0` because Math.round(-0) is -0, and "-0" in a dash-offset attribute is noise.
  const round = n => Math.round(n * 100) / 100 || 0;
  let offset = 0;
  return result.segments.map(seg => {
    const length = (seg.count / result.total) * circumference;
    const arc = {
      ...seg,
      dash: round(length) + ' ' + round(circumference - length),
      offset: round(-offset)
    };
    offset += length;
    return arc;
  });
}

/**
 * What share of a group took part, and what that share is of.
 *
 * `null` where there is nobody - a college with no students enrolled has no participation
 * rate, and 0% would read as "they are all refusing to use it".
 */
export function participation({ eligible = 0, tookPart = 0 } = {}) {
  if (!eligible) {
    return { pct: null, eligible: 0, tookPart: 0, text: 'No students enrolled', comparable: false };
  }
  const part = Math.max(0, Math.min(tookPart, eligible));
  return {
    pct: Math.round((part / eligible) * 1000) / 10,
    eligible, tookPart: part, comparable: true,
    text: part + ' of ' + eligible + ' students'
  };
}

/**
 * Response times, from timings the server actually recorded.
 *
 * A median and a 95th percentile rather than a mean, because one slow cold start drags a
 * mean badly and an administrator reading "245 ms" would not know that had happened.
 */
// Requests that say nothing about how the application performs. The health endpoint is polled
// every few seconds by whatever is watching the process, returns a fixed object and touches
// no data, so it dominates the sample and drags the median towards zero: a "2 ms median" that
// is really a measurement of how fast this process can answer a question about itself.
const UNINFORMATIVE = /^\/api\/(health|platform\/health-live)$/;

/**
 * Median and 95th percentile response time, and where the slow requests are.
 *
 * `samples` may be plain numbers or `{ ms, route, method }`. The headline figures leave out
 * health polling, because a figure dominated by it is not about the application; the raw
 * count is still reported so the exclusion is visible rather than silent.
 */
export function responseTimes(samples = []) {
  // Not `Number(sample)`: Number(null) and Number('') are both 0, so a missing timing would
  // have been recorded as a request that took no time at all and would have pulled the median
  // down. Only something that was already a number counts as a measurement.
  const readable = [];
  for (const sample of samples) {
    if (typeof sample === 'number') {
      if (Number.isFinite(sample) && sample >= 0) readable.push({ ms: sample, route: null, method: null });
      continue;
    }
    const ms = sample?.ms;
    if (typeof ms === 'number' && Number.isFinite(ms) && ms >= 0) {
      readable.push({ ms, route: sample.route ?? null, method: sample.method ?? null });
    }
  }

  const informative = readable.filter(s => !(s.route && UNINFORMATIVE.test(s.route)));
  const excluded = readable.length - informative.length;
  const counted = informative.length ? informative : readable;

  if (!counted.length) {
    return {
      count: 0, excluded, medianMs: null, p95Ms: null, slowest: [], hasData: false,
      text: 'Not measured yet'
    };
  }

  const values = counted.map(s => s.ms).sort((a, b) => a - b);
  const pick = q => values[Math.min(values.length - 1, Math.floor(q * values.length))];

  // Grouped by route, so "the platform is slow" can be answered with which part of it.
  const byRoute = new Map();
  for (const sample of counted) {
    const key = sample.route || 'unknown';
    if (!byRoute.has(key)) byRoute.set(key, []);
    byRoute.get(key).push(sample.ms);
  }
  const slowest = [...byRoute.entries()]
    .map(([route, list]) => {
      const sorted = [...list].sort((a, b) => a - b);
      return {
        route,
        requests: sorted.length,
        medianMs: Math.round(sorted[Math.floor(0.5 * sorted.length)] ?? 0),
        worstMs: Math.round(sorted[sorted.length - 1])
      };
    })
    .sort((a, b) => b.medianMs - a.medianMs || b.worstMs - a.worstMs)
    .slice(0, 5);

  const median = Math.round(pick(0.5));
  return {
    count: counted.length,
    excluded,
    medianMs: median,
    p95Ms: Math.round(pick(0.95)),
    slowest,
    hasData: true,
    text: median + ' ms median over the last ' + counted.length + ' requests'
      + (excluded ? ', not counting ' + excluded + ' health check' + (excluded === 1 ? '' : 's') : '')
  };
}

/**
 * How long this process has been up, said plainly.
 *
 * Deliberately not called uptime as a percentage. This process cannot know how often it was
 * restarted or unreachable, so "99.9%" was never something it could have measured.
 */
export function uptimeSince(startedAt, now = Date.now(), { starts = [], days = 30 } = {}) {
  const from = asTime(startedAt);
  const at = asTime(now) ?? Date.now();
  if (from === null || at < from) {
    return { ms: null, text: 'Unknown', hasData: false, restarts: null, restartsOver: days };
  }
  const ms = at - from;
  const mins = Math.floor(ms / 60_000);
  const forText = mins < 1 ? 'Under a minute'
    : mins < 60 ? mins + ' minute' + (mins === 1 ? '' : 's')
    : mins < 1440 ? Math.floor(mins / 60) + 'h ' + (mins % 60) + 'm'
    : Math.floor(mins / 1440) + 'd ' + Math.floor((mins % 1440) / 60) + 'h';

  // "6 minutes" on its own tells a reader nothing: every restart resets it, and they cannot
  // tell a server that has just been deployed from one that is crash-looping. The count of
  // restarts over the window is the figure that distinguishes those, and unlike an uptime
  // percentage it is something this system genuinely records.
  const cutoff = at - days * 86400_000;
  const recent = starts
    .map(asTime)
    .filter(t => t !== null && t >= cutoff && t <= at);
  const restarts = recent.length ? Math.max(recent.length - 1, 0) : null;

  const text = restarts === null ? forText
    : restarts === 0 ? forText + ', with no restarts in ' + days + ' days'
    : forText + ', after ' + restarts + ' restart' + (restarts === 1 ? '' : 's') + ' in ' + days + ' days';

  return {
    ms, text, for: forText, restarts, restartsOver: days,
    since: new Date(from).toISOString(), hasData: true
  };
}
