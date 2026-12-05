// The lavender look: the shell's icons and nav grouping, and the figures the student home
// page draws, worked out from records rather than drawn from the design's sample numbers.
//
// The design canvas this follows shows a practice-hours card, timings and hidden-test pips.
// Nothing in the records measures time spent practising, so those are not here: a figure is
// measured or it is left out, the same rule as public/view-helpers.mjs.
//
// Pure functions only, so scripts/test-ui-theme.mjs can hold them at a fixed instant.

import { isSolved } from '../lib/student-progress.mjs';
import { esc } from './view-helpers.mjs';

// Stroke icons, 24-unit viewBox. Keyed by what the icon shows, then mapped from nav names.
const PATHS = {
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  flask: 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3M7.5 15h9',
  book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h7',
  route: 'M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4M18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4M6 15V9a4 4 0 0 1 4-4h6M18 9v6a4 4 0 0 1-4 4H8',
  trophy: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 6h3v2a3 3 0 0 1-3 3M7 6H4v2a3 3 0 0 0 3 3',
  target: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4',
  clipboard: 'M9 2h6v4H9zM7 4H5v17h14V4h-2M9 12l2 2 4-4',
  timer: 'M12 22a8 8 0 1 0 0-16 8 8 0 0 0 0 16M12 10v4l2 2M10 2h4',
  chart: 'M3 3v18h18M7 15l4-4 3 3 5-6',
  mic: 'M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3M19 11a7 7 0 0 1-14 0M12 18v3',
  award: 'M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12M8.5 14L7 22l5-3 5 3-1.5-8',
  users: 'M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6M22 19v-1a4 4 0 0 0-3-3.9M16 4.1a3 3 0 0 1 0 5.8',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6M19 12h2M3 12h2M12 3v2M12 19v2M17 7l1.4-1.4M5.6 18.4L7 17M17 17l1.4 1.4M5.6 5.6L7 7',
  file: 'M14 3H6v18h12V7zM14 3v4h4M9 13h6M9 17h4',
  calendar: 'M4 6h16v15H4zM4 10h16M8 3v4M16 3v4',
  chair: 'M7 3h10v8H7zM5 11h14v3H5zM7 14v7M17 14v7',
  brain: 'M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V5a2 2 0 0 0-3-1M15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1',
  radio: 'M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4M8 8a6 6 0 0 0 0 8M16 8a6 6 0 0 1 0 8M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14',
  code: 'M8 9l-4 3 4 3M16 9l4 3-4 3M13 6l-2 12',
  inbox: 'M3 13h5l2 3h4l2-3h5M5 5h14l2 8v6H3v-6z',
  bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.6.6 1 1.4 1 2.5h6c0-1.1.4-1.9 1-2.5A6 6 0 0 0 12 3',
  receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  key: 'M15 7a4 4 0 1 1-3.5 6L4 20.5V17h3v-3h3l1.5-1.5A4 4 0 0 1 15 7M16 8h.01',
  megaphone: 'M3 11v2a1 1 0 0 0 1 1h3l6 4V6L7 10H4a1 1 0 0 0-1 1M17 9a3 3 0 0 1 0 6',
  bell: 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0',
  home: 'M3 11l9-7 9 7M5 10v10h14V10',
  folder: 'M3 6h6l2 2h10v11H3z',
  dot: 'M12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2'
};

const NAV_ICON = {
  'Overview': 'grid', 'Dashboard': 'grid',
  'University Lab': 'flask', 'Weekly challenges': 'trophy', 'Practice Topics': 'book', 'Practice Path': 'route',
  'Global Contests': 'trophy', 'Placement': 'target', 'Assignments': 'clipboard',
  'Examinations': 'timer', 'Results': 'chart', 'My Vivas': 'mic', 'Vivas': 'mic',
  'Certificates': 'award', 'Family Updates': 'users', 'Profile & Settings': 'gear',
  'My Classes': 'users', 'My Subjects': 'book', 'Academic Resources': 'folder',
  'Student Credentials & Onboarding': 'key', 'Syllabus & Experiments': 'file',
  'Lab Sessions & Approvals': 'calendar', 'Class Seats & Waitlist': 'chair',
  'AI Question Bank': 'brain', 'Lab Assignments': 'flask', 'Live Lab': 'radio',
  'Practice Sessions': 'code', 'Submissions & Evaluation': 'inbox',
  'Lab insights': 'bulb', 'Lab audit log': 'receipt', 'Student Performance': 'target',
  'Reports & Analytics': 'chart', 'Announcements': 'megaphone',
  'Calendar & Schedule': 'calendar', 'Notifications': 'bell',
  'Account security': 'key', 'Licence': 'award', 'Demo requests': 'inbox',
  'Universities': 'home', 'Departments': 'folder', 'Users': 'users', 'Courses': 'book',
  'Assessments': 'clipboard', 'Question Bank': 'brain', 'Platform Health': 'radio',
  'AI & Integrations': 'bulb', 'Audit Logs': 'receipt', 'Settings': 'gear',
  'Faculty': 'users', 'Classes': 'users', 'Students': 'users', 'Department reports': 'chart',
  'Lab dashboard': 'chart', 'External exams': 'timer', 'Regulations': 'file', 'Lab record settings': 'home'
};

/** An inline stroke icon for a nav entry, or a plain dot for one with no icon of its own. */
export function navIcon(name, size = 12) {
  const d = PATHS[NAV_ICON[name]] || PATHS.dot;
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"></path></svg>`;
}

/** Any named icon from the set above, for use on page content. */
export function icon(key, size = 14) {
  const d = PATHS[key] || PATHS.dot;
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"></path></svg>`;
}

const STUDENT_GROUPS = [
  ['MAIN', ['Overview', 'University Lab', 'Weekly challenges', 'Global Contests', 'Placement']],
  ['MY WORK', ['Assignments', 'Examinations', 'Results', 'My Vivas', 'Certificates']],
  ['ACCOUNT', ['Family Updates', 'Profile & Settings', 'Account security']]
];

/**
 * The student's flat nav list split into the design's labelled groups. Every entry the
 * list holds appears exactly once, in its original order within its group; an entry no
 * group names goes in a last "MORE" group rather than disappearing.
 */
export function groupStudentNav(nav = []) {
  const placed = new Set();
  const groups = STUDENT_GROUPS.map(([group, names]) => {
    const items = nav.filter(n => names.includes(n));
    items.forEach(n => placed.add(n));
    return { group, items };
  });
  const rest = nav.filter(n => !placed.has(n));
  if (rest.length) groups.push({ group: 'MORE', items: rest });
  return groups.filter(g => g.items.length);
}

/** "Good morning" and so on, from the hour of the given date in local time. */
export function greeting(date = new Date()) {
  const h = date.getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

/** A submission's score as a percentage, or null when it was not marked. */
export function scorePct(sub) {
  if (!sub || !Number.isFinite(sub.score) || !Number.isFinite(sub.maxScore) || sub.maxScore <= 0) return null;
  return Math.max(0, Math.min(100, Math.round((sub.score / sub.maxScore) * 100)));
}

/** The mean of the marked submissions, with how many were marked. */
export function averageScore(submissions = []) {
  const marks = submissions.map(scorePct).filter(v => v !== null);
  if (!marks.length) return { pct: null, marked: 0 };
  return { pct: Math.round(marks.reduce((a, b) => a + b, 0) / marks.length), marked: marks.length };
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Submissions, and how many of them solved their problem, per bucket ending now: the last
 * twelve months ('monthly'), the last seven days ('weekly'), or the last fourteen weeks
 * ('weeks', for the small bar chart on the figure card). Buckets are in local time.
 */
export function submissionSeries(submissions = [], { period = 'monthly', now = Date.now() } = {}) {
  const end = new Date(now);
  const buckets = [];
  if (period === 'monthly') {
    for (let i = 11; i >= 0; i--) {
      const d = new Date(end.getFullYear(), end.getMonth() - i, 1);
      buckets.push({ label: MONTHS[d.getMonth()], from: d.getTime(), to: new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime() });
    }
  } else if (period === 'weekly') {
    for (let i = 6; i >= 0; i--) {
      const d = new Date(end.getFullYear(), end.getMonth(), end.getDate() - i);
      buckets.push({ label: DAYS[d.getDay()], from: d.getTime(), to: new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime() });
    }
  } else {
    const today = new Date(end.getFullYear(), end.getMonth(), end.getDate() + 1).getTime();
    for (let i = 13; i >= 0; i--) {
      const to = today - i * 7 * 86400000;
      buckets.push({ label: '', from: to - 7 * 86400000, to });
    }
  }
  return buckets.map(b => {
    const inside = submissions.filter(s => {
      const t = new Date(s?.submittedAt).getTime();
      return Number.isFinite(t) && t >= b.from && t < b.to;
    });
    return { label: b.label, total: inside.length, solved: inside.filter(isSolved).length };
  });
}

export const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

/**
 * Average marked score per course and per question difficulty. A course with no marked
 * submission is left out; a difficulty with none on a course reads null, not zero.
 */
export function resultsByCourseDifficulty(submissions = [], questions = []) {
  const byId = new Map(questions.map(q => [q.id, q]));
  const courses = new Map();
  for (const sub of submissions) {
    const pct = scorePct(sub);
    if (pct === null) continue;
    const q = byId.get(sub.questionId);
    const course = sub.courseTitle || q?.courseTitle || 'Other';
    const level = DIFFICULTIES.find(d => d.toLowerCase() === String(q?.difficulty || '').toLowerCase());
    if (!level) continue;
    if (!courses.has(course)) courses.set(course, Object.fromEntries(DIFFICULTIES.map(d => [d, []])));
    courses.get(course)[level].push(pct);
  }
  return [...courses.entries()].map(([course, levels]) => ({
    course,
    levels: DIFFICULTIES.map(level => {
      const v = levels[level];
      return { level, avg: v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null, count: v.length };
    })
  }));
}

/** Markup for a ring at `pct` percent, with the figure in the middle. */
export function ringMarkup(pct, { size = 92, label = '', dark = false } = {}) {
  const r = size / 2 - 8;
  const c = 2 * Math.PI * r;
  const on = pct === null ? 0 : (Math.max(0, Math.min(100, pct)) / 100) * c;
  const mid = size / 2;
  const [track, fill, ink] = dark ? ['rgba(255,255,255,0.18)', '#b79dff', '#ffffff'] : ['#efedf7', '#7c5ce0', '#1f1d2b'];
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${esc(label || (pct === null ? 'No marked work yet' : pct + '%'))}">
    <circle cx="${mid}" cy="${mid}" r="${r}" fill="none" stroke="${track}" stroke-width="8"></circle>
    ${on ? `<circle cx="${mid}" cy="${mid}" r="${r}" fill="none" stroke="${fill}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${on.toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${mid} ${mid})"></circle>` : ''}
    <text x="${mid}" y="${mid + 5}" text-anchor="middle" font-family="Inter, sans-serif" font-size="16" font-weight="600" fill="${ink}">${pct === null ? '—' : pct + '%'}</text>
  </svg>`;
}

/**
 * The line-and-column chart from the design: one value per bucket, columns behind a line.
 * `values` are counts; the axis tops out at the next round number above the largest.
 */
export function lineChartMarkup(points = [], { label = '' } = {}) {
  const values = points.map(p => p.value);
  const peak = Math.max(0, ...values);
  const step = peak <= 4 ? 1 : peak <= 20 ? 5 : peak <= 40 ? 10 : Math.ceil(peak / 40) * 10;
  const max = Math.max(4, Math.ceil(peak / step) * step);
  const n = points.length;
  const x0 = 40, x1 = 410, top = 8, bottom = 160;
  const px = i => (n > 1 ? x0 + (i * (x1 - x0)) / (n - 1) : (x0 + x1) / 2);
  const py = v => bottom - (v / max) * (bottom - top);
  const grid = [0, 1, 2, 3, 4].map(i => {
    const y = bottom - (i * (bottom - top)) / 4;
    const v = (max / 4) * i;
    return `<line x1="30" x2="420" y1="${y}" y2="${y}" stroke="#efedf7"></line><text x="22" y="${y + 3}" text-anchor="end" font-size="10" fill="#6b6880" font-family="Inter, sans-serif">${Number.isInteger(v) ? v : v.toFixed(1)}</text>`;
  }).join('');
  const cols = points.map((p, i) => `<rect x="${px(i) - 7}" y="${py(p.value) - 10}" width="14" height="${bottom - py(p.value) + 10}" rx="3" fill="#ece7fb"></rect><text x="${px(i)}" y="176" text-anchor="middle" font-size="10" fill="#6b6880" font-family="Inter, sans-serif">${esc(p.label)}</text>`).join('');
  const line = points.map((p, i) => (i ? 'L' : 'M') + px(i).toFixed(1) + ' ' + py(p.value).toFixed(1)).join(' ');
  const dots = points.map((p, i) => `<circle cx="${px(i).toFixed(1)}" cy="${py(p.value).toFixed(1)}" r="3.5" fill="#ffffff" stroke="#7c5ce0" stroke-width="2"><title>${esc(p.label)}: ${p.value}</title></circle>`).join('');
  return `<svg viewBox="0 0 420 180" width="100%" height="180" role="img" aria-label="${esc(label)}" style="margin-top:10px;overflow:visible">${grid}${cols}<path d="${line}" fill="none" stroke="#7c5ce0" stroke-width="2.5" stroke-linejoin="round"></path>${dots}</svg>`;
}

// ---- Step 2: the other student screens ---------------------------------------------------

const TILES = ['#7c5ce0', '#5b8cff', '#f06292', '#e8842f', '#2ec4b6', '#9b6dff', '#f2a33a'];

/** A stable tile colour for a name, so a course keeps its colour from screen to screen. */
export function tileColour(key = '') {
  let h = 0;
  for (const ch of String(key)) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return TILES[h % TILES.length];
}

/** Up to three capital letters from a name or code, for a course tile. */
export function abbreviation(name = '') {
  const words = String(name).replace(/[^A-Za-z0-9 ]+/g, ' ').split(/\s+/).filter(w => w && !/^(and|of|the|with|lab|laboratory)$/i.test(w));
  return (words.slice(0, 3).map(w => w[0]).join('') || '?').toUpperCase();
}

/**
 * Where an assessment stands for this student, by the same window the server enforces:
 * 'completed' once they have submitted to it, otherwise 'upcoming' before it opens,
 * 'closed' after it shuts, and 'active' in between.
 */
export function assessmentStatus(assessment = {}, submissions = [], now = Date.now()) {
  if (submissions.some(s => s?.assessmentId && s.assessmentId === assessment.id)) return 'completed';
  const opens = assessment.startsAt ? Date.parse(assessment.startsAt) : NaN;
  const closes = assessment.endsAt ? Date.parse(assessment.endsAt) : NaN;
  if (Number.isFinite(opens) && now < opens) return 'upcoming';
  if (Number.isFinite(closes) && now > closes) return 'closed';
  return 'active';
}

/**
 * For the topic heat map: per question topic, the best marked score in each of the last
 * `weeks` weeks ending today (null where nothing was marked that week), and the topic's
 * overall average. Topics with no marked work are left out.
 */
export function topicWeeks(submissions = [], questions = [], { weeks = 12, now = Date.now() } = {}) {
  const byId = new Map(questions.map(q => [q.id, q]));
  const end = new Date(now);
  const tomorrow = new Date(end.getFullYear(), end.getMonth(), end.getDate() + 1).getTime();
  const topics = new Map();
  for (const sub of submissions) {
    const pct = scorePct(sub);
    const topic = byId.get(sub?.questionId)?.topic;
    if (pct === null || !topic) continue;
    if (!topics.has(topic)) topics.set(topic, { cells: Array(weeks).fill(null), all: [] });
    const row = topics.get(topic);
    row.all.push(pct);
    const t = Date.parse(sub.submittedAt);
    if (!Number.isFinite(t)) continue;
    const back = Math.floor((tomorrow - 1 - t) / (7 * 86400000));
    if (back >= 0 && back < weeks) {
      const i = weeks - 1 - back;
      row.cells[i] = Math.max(row.cells[i] ?? 0, pct);
    }
  }
  return [...topics.entries()]
    .map(([topic, r]) => ({ topic, cells: r.cells, avg: Math.round(r.all.reduce((a, b) => a + b, 0) / r.all.length), count: r.all.length }))
    .sort((a, b) => a.topic.localeCompare(b.topic));
}

/**
 * Average marked score on a student's first, second and third-or-later attempt at a
 * question, in the order the attempts were made. An attempt number with nothing marked
 * reads null.
 */
export function attemptGrowth(submissions = []) {
  const byQuestion = new Map();
  for (const s of submissions) {
    if (!s?.questionId) continue;
    const key = (s.assessmentId || '') + '|' + s.questionId;
    if (!byQuestion.has(key)) byQuestion.set(key, []);
    byQuestion.get(key).push(s);
  }
  const buckets = [[], [], []];
  for (const list of byQuestion.values()) {
    list.sort((a, b) => String(a.submittedAt || '').localeCompare(String(b.submittedAt || '')));
    list.forEach((s, i) => {
      const pct = scorePct(s);
      if (pct !== null) buckets[Math.min(i, 2)].push(pct);
    });
  }
  return ['First attempt', 'Second attempt', 'Third or later'].map((label, i) => ({
    label,
    avg: buckets[i].length ? Math.round(buckets[i].reduce((a, b) => a + b, 0) / buckets[i].length) : null,
    count: buckets[i].length
  }));
}

/** Heat-map cell colour for a score: lighter is lower, empty is the faint track. */
export function heatColour(pct) {
  if (pct === null || pct === undefined) return '#f3f1fa';
  if (pct >= 85) return '#5b3fc4';
  if (pct >= 65) return '#7c5ce0';
  if (pct >= 50) return '#b6a5f0';
  return '#ddd4fa';
}

/** Two capital initials from a person's name, for an avatar; "?" when there is no name. */
export function initials(name = '') {
  const words = String(name || '').replace(/^(dr|prof|mr|mrs|ms)\.?\s+/i, '').split(/\s+/).filter(Boolean);
  if (!words.length) return '?';
  const pick = words.length === 1 ? [words[0]] : [words[0], words[words.length - 1]];
  return pick.map(w => w[0]).join('').toUpperCase();
}

/**
 * Columns for the faculty "average score by section" chart, from the dashboard's
 * sectionComparison. A section with nothing graded keeps its place with a null value and
 * no column, rather than a column at zero. Heights are a share of the tallest column.
 */
export function sectionBars(sections = []) {
  const values = sections.map(s => (Number.isFinite(s?.avgScore) ? Math.round(s.avgScore) : null));
  const peak = Math.max(0, ...values.filter(v => v !== null));
  return sections.map((s, i) => ({
    label: String(s?.section ?? ''),
    value: values[i],
    height: values[i] === null || !peak ? 0 : Math.max(4, Math.round((values[i] / peak) * 100)),
    students: Number.isFinite(s?.students) ? s.students : null
  }));
}

/**
 * Where a faculty member's assessment stands, from the fields the record holds:
 * 'Draft' while unpublished, then 'Scheduled' before its window opens, 'Completed' after it
 * closes, and 'Live' while it is open (including a published one with no window at all,
 * which students can take now).
 */
export function examPhase(a = {}, now = Date.now()) {
  if (!a.published) return 'Draft';
  const opens = a.startsAt ? Date.parse(a.startsAt) : NaN;
  const closes = a.endsAt ? Date.parse(a.endsAt) : NaN;
  if (Number.isFinite(opens) && now < opens) return 'Scheduled';
  if (Number.isFinite(closes) && now > closes) return 'Completed';
  return 'Live';
}
