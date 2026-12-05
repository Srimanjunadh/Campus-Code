// The pure part of the rendering layer: given data, produce markup or a string.
//
// These lived inside public/app.js, which is fourteen thousand lines and had exactly one
// test. Every defect found in the last two rounds of this work was in that file, and none of
// them were visible from a passing suite -- a certificate minted in the browser, a cohort's
// passwords sent to it, three copies of one normalising rule each inventing its own numbers.
// A green test run told us nothing about any of it.
//
// Nothing here touches the DOM, the network or the clock-as-global. Everything takes its
// inputs as arguments and returns a value, so scripts/test-view-helpers.mjs can hold them to
// the rule this codebase keeps breaking: a figure is measured, or it is shown as absent, and
// it is never invented to fill a gap.

import { PASS_MARK, gradeFor } from '../lib/grading-scale.mjs';

export { PASS_MARK };

// One pass mark and one ladder, shared with the server rather than restated here. The
// certificate screen used to carry its own -- a distinction at 85, a pass at 70, and
// "Ineligible (< 70%)" against a pass mark that is actually 50 -- so the same student was a
// pass on one screen and a second class on another.
export const gradeBand = pct => gradeFor(pct);

// The lavender palette every role's screens use (public/styles.css, --lv-*).
export const SEGMENT_COLOURS = ['#5b3fc4', '#c9bcf5', '#16a085', '#e8842f', '#7c5ce0', '#e2dafc', '#9a97ad'];

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape a value for interpolation into HTML. Null and undefined become the empty string. */
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ENTITIES[c]);

export const roleLabel = r =>
  ({ SUPER_ADMIN: 'Super Admin', HOD: 'Department Head (HoD)', FACULTY: 'Faculty', STUDENT: 'Student', EXTERNAL_EXAMINER: 'External Examiner', MANAGEMENT: 'Management' })[r] || r;

/**
 * Whatever the server called it, a person has one name in this app. The sign-in response
 * says `name` and /api/auth/me says `fullName`, so a page refresh used to lose it.
 */
export function normaliseUser(user) {
  if (!user) return user;
  return { ...user, name: user.name || user.fullName || user.full_name || user.email || 'Account' };
}

/**
 * How long ago, in words. `now` is a parameter rather than a call to Date.now() so this can
 * be tested at a fixed instant instead of against whenever the suite happens to run.
 */
export function formatTimeAgo(iso, now = Date.now()) {
  if (!iso) return 'Just now';
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return 'Just now';
  const diffSec = Math.max(1, Math.round((now - then) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffSec < 3600) {
    const mins = Math.round(diffSec / 60);
    return `${mins} min${mins === 1 ? '' : 's'} ago`;
  }
  if (diffSec < 86400) {
    const hours = Math.round(diffSec / 3600);
    return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  }
  const days = Math.round(diffSec / 86400);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}

/**
 * A score summary as a table cell. An em dash where nothing was graded, so a column of
 * figures never contains a number nobody measured.
 */
export function scoreCell(score, { pill = false } = {}) {
  if (!score || !score.hasData) return '<span style="color:var(--muted)">—</span>';
  const value = score.averagePct + '%';
  if (!pill) return `<strong>${value}</strong>`;
  const passed = score.averagePct >= (score.passMark || PASS_MARK);
  return `<span class="pill ${passed ? 'green' : 'orange'}">${value}</span>`;
}

export function passCell(score) {
  if (!score || !score.hasData) return '<span style="color:var(--muted)">—</span>';
  return `<span class="pill ${score.passRatePct >= PASS_MARK ? 'green' : 'orange'}">${score.passRatePct}%</span>`;
}

/**
 * A trend is drawn as an arrow and a percentage only where it was divided out of two real
 * counts. lib/trends.mjs decides that; this refuses to dress up anything else.
 */
export function trendPill(trend) {
  if (!trend) return '';
  if (trend.comparable && typeof trend.pct === 'number') {
    const up = trend.pct > 0, down = trend.pct < 0;
    return `<span class="trend-pill" title="${esc(trend.explain)}" style="${
      down ? 'background:#fef2f2;color:#b91c1c' : up ? '' : 'background:#f1f5f9;color:#475569'}">${
      up ? '↑ ' : down ? '↓ ' : ''}${esc(trend.text)}</span>`;
  }
  return `<span class="trend-pill" title="${esc(trend.explain || '')}"
    style="background:#f1f5f9;color:#475569;font-weight:600">${esc(trend.text)}</span>`;
}

/**
 * The sparklines here were fixed SVG paths -- the same rising curve on every card whatever
 * the data did. A line nobody measured is worse than no line, so there is a sentence instead.
 */
export function trendLine(trend) {
  if (!trend || !trend.explain) return '';
  return `<div style="font-size:11px;color:var(--muted);margin-top:8px;line-height:1.45">${esc(trend.explain)}</div>`;
}

/**
 * A donut whose arcs the server worked out from the counts. Shows a note where there is
 * nothing to divide, rather than an empty ring that reads as a measurement of zero.
 */
export function donutMarkup(outcomes) {
  if (!outcomes || !outcomes.hasData || !outcomes.arcs || !outcomes.arcs.length) {
    return '<div class="empty" style="margin:0">No submissions yet, so there are no outcomes to break down.</div>';
  }

  return `
    <div class="donut-wrap">
      <div style="width:140px;height:140px;position:relative;flex:0 0 auto">
        <svg viewBox="0 0 100 100" style="width:100%;height:100%;transform:rotate(-90deg)">
          <circle cx="50" cy="50" r="38" fill="none" stroke="#f3f1fa" stroke-width="12"/>
          ${outcomes.arcs.map((a, i) => `<circle cx="50" cy="50" r="38" fill="none" stroke="${SEGMENT_COLOURS[i % SEGMENT_COLOURS.length]}" stroke-width="12" stroke-dasharray="${a.dash}" stroke-dashoffset="${a.offset}"/>`).join('')}
        </svg>
        <div class="donut-center-text">
          <strong>${outcomes.total.toLocaleString()}</strong>
          <small>Total</small>
        </div>
      </div>
      <div class="donut-legend">
        ${outcomes.arcs.map((a, i) => `
          <div class="legend-item">
            <span class="legend-label"><i class="legend-dot" style="background:${SEGMENT_COLOURS[i % SEGMENT_COLOURS.length]}"></i> ${esc(a.label)}</span>
            <span class="legend-val">${a.count} &middot; ${a.pct}%</span>
          </div>
        `).join('')}
      </div>
    </div>`;
}

/**
 * A line through counts by label (days, weeks), for screens that already show a bar chart:
 * one kind of chart per screen. Points are the recorded values only; the tallest sets the
 * scale and every point carries its value, so nothing is read off an axis.
 */
export function trendLineMarkup(points) {
  const pts = (points || []).filter(p => p && Number.isFinite(p.value));
  if (!pts.length) return '';
  const W = 600, H = 150, PAD = 22;
  const peak = Math.max(...pts.map(p => p.value), 1);
  const x = i => (pts.length === 1 ? W / 2 : PAD + (i * (W - 2 * PAD)) / (pts.length - 1));
  const y = v => H - PAD - (v / peak) * (H - 2 * PAD);
  const line = pts.map((p, i) => `${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ');
  const area = `${x(0).toFixed(1)},${H - PAD} ${line} ${x(pts.length - 1).toFixed(1)},${H - PAD}`;
  return `
    <div class="trend-line">
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(pts.map(p => `${p.label}: ${p.value}`).join(', '))}">
        <line x1="${PAD}" x2="${W - PAD}" y1="${H - PAD}" y2="${H - PAD}" stroke="#e6e4ef"/>
        <polygon points="${area}" fill="rgba(124, 92, 224, 0.10)"/>
        <polyline points="${line}" fill="none" stroke="#7c5ce0" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
      </svg>
      <div class="trend-line-points">
        ${pts.map((p, i) => `<span style="left:${((x(i) / W) * 100).toFixed(2)}%;bottom:${(((H - y(p.value)) / H) * 100).toFixed(2)}%">${esc(String(p.value))}</span>`).join('')}
      </div>
      <div class="trend-line-labels">
        ${pts.map((p, i) => `<span style="left:${((x(i) / W) * 100).toFixed(2)}%">${esc(p.label)}</span>`).join('')}
      </div>
    </div>`;
}

/**
 * The activity chart. Where there is nothing in the window it says so, and says how many
 * records fell outside it or carry no date, rather than drawing a flat line at zero.
 */
export function activityChartMarkup(chart) {
  const series = chart && chart.series;
  const path = chart && chart.path;

  if (!series || !series.hasData || !path) {
    const undated = series && series.undated
      ? ` ${series.undated} record${series.undated === 1 ? '' : 's'} carry no date at all.`
      : '';
    const outside = series && series.outside
      ? ` ${series.outside} fall outside this window.`
      : '';
    return `<div class="empty" style="margin:0">
      Nothing was submitted in the last ${series ? series.days : 30} days, so there is no activity to chart.${esc(outside)}${esc(undated)}
    </div>`;
  }

  const labelEvery = Math.max(1, Math.round(path.coords.length / 6));
  const labels = path.coords.filter((_, i) => i % labelEvery === 0 || i === path.coords.length - 1);

  return `
    <div style="position:relative;width:100%;height:190px">
      <svg viewBox="0 0 ${path.width} ${path.height}" preserveAspectRatio="none" style="width:100%;height:100%">
        <defs>
          <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#148376" stop-opacity="0.32"/>
            <stop offset="100%" stop-color="#148376" stop-opacity="0.0"/>
          </linearGradient>
        </defs>
        ${[0.25, 0.5, 0.75].map(f => `<line x1="0" y1="${(path.height * f).toFixed(1)}" x2="${path.width}" y2="${(path.height * f).toFixed(1)}" stroke="#f0f4f3" stroke-width="1"/>`).join('')}
        <path d="${path.area}" fill="url(#areaGrad)"/>
        <path d="${path.line}" fill="none" stroke="#0d6b61" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
      </svg>
    </div>
    <div style="display:flex;justify-content:space-between;font-size:11px;color:#8ba09d;margin-top:8px">
      ${labels.map(c => `<span>${esc(c.label)}</span>`).join('')}
    </div>
    <p style="font-size:12px;color:var(--muted);margin:10px 0 0">
      ${series.total} submission${series.total === 1 ? '' : 's'} over ${series.days} days.
      Busiest day: ${esc(series.peak.label)}, with ${series.peak.count}.
      ${series.undated ? esc(`${series.undated} submissions carry no date and are not counted here.`) : ''}
    </p>`;
}

// --- the rule the rest of this file exists to keep ---------------------------------------

/**
 * Render a figure, or say it is absent. This is the shape every count and percentage on
 * every screen should go through.
 *
 * The defect it replaces appeared in at least a dozen places and three identical copies of
 * one function: `s.overallAvgScore || 70`, `s.totalLabs || 16`, `s.streakDays ?? 5`,
 * `summary.mrr || 36000`, `a.targetStudentsCount || 64`, `s.passCount || 7`. Each one turned
 * a missing record into a plausible number, and the numbers were plausible enough that
 * nobody questioned them -- an administrator's own screen reported every unmeasured student
 * as "ON_TRACK" off the back of an invented 70%.
 */
export function figure(value, { suffix = '', absent = '—', format } = {}) {
  if (!Number.isFinite(value)) return `<span style="color:var(--muted)">${esc(absent)}</span>`;
  return esc((format ? format(value) : String(value)) + suffix);
}

/**
 * A percentage of one count over another, or null where the denominator is not a real
 * cohort. Returning null rather than 0 keeps "nobody has done it" distinct from "there was
 * nobody to do it", which a progress bar at zero cannot express.
 */
export function ratioPct(part, whole) {
  if (!Number.isFinite(part) || !Number.isFinite(whole) || whole <= 0) return null;
  return Math.round((part / whole) * 100);
}

/**
 * A date a person reads, from an ISO timestamp.
 *
 * The faculty dashboard was printing `2026-12-31T23:59:59Z` into a line of prose, and other
 * screens call `new Date(x).toLocaleDateString()` directly, which renders "Invalid Date" for
 * a missing or malformed value rather than saying there is no date. An absent date is absent.
 */
export function dateText(iso, { absent = 'No closing date', withTime = false } = {}) {
  if (!iso) return absent;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return absent;
  const date = d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  if (!withTime) return date;
  return `${date}, ${d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`;
}

/** "1 submission" / "2 submissions", with the verb where one is wanted. */
export function plural(n, singular, pluralForm = singular + 's') {
  return `${n} ${n === 1 ? singular : pluralForm}`;
}

/**
 * The name of a related record, where that record may not be there.
 *
 * The server used to answer a dangling reference with a plausible name -- a submission whose
 * course could not be found came back as "CS101 Programming Lab", a department with no
 * university as "Unknown University", a class as "CS Section A". Those are gone and the
 * routes return null, which `esc` renders as an empty string: safe, but a blank cell does not
 * say whether nothing was recorded or the screen failed to ask.
 *
 * So an absence is rendered as an absence, in muted text, saying which thing is missing.
 */
export function nameText(value, absent = 'Not recorded') {
  const text = String(value ?? '').trim();
  if (text) return esc(text);
  return `<span style="color:var(--muted)">${esc(absent)}</span>`;
}

/**
 * The clock time of an instant, or an explicit absence.
 *
 * The calendar used to read `ev.startTime` and `ev.endTime`, which were '09:30' and '11:00'
 * strings in a literal the route returned. An assessment records a startsAt and an endsAt,
 * so the time is derived from those -- in the reader's own timezone, which is also why it is
 * not sliced out of the ISO string.
 */
export function timeText(iso, { absent = 'No time set' } = {}) {
  if (!iso) return absent;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return absent;
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}
