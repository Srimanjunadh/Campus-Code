// Badges, streaks, leaderboards and at-risk flags, all worked out from submissions.
//
// Nothing here is stored. A streak that is written down drifts the moment a submission is
// deleted or back-dated, and a badge that is stored can be awarded twice; both are cheap to
// derive from the submissions that already exist, so they are derived on every read.
//
// A "practice day" is a calendar day, in the campus's time zone, on which a student handed
// something in. Streaks count consecutive practice days, so a student who solved four
// problems on Monday and none on Tuesday has a one-day streak either way.

const ZONE = 'Asia/Kolkata'; // every campus on this platform is in India
const DAY = 86_400_000;

// The calendar day a timestamp falls on, where the students are, as YYYY-MM-DD.
export function campusDay(value, zone = ZONE) {
  const at = Date.parse(value);
  if (!Number.isFinite(at)) return null;
  // en-CA gives YYYY-MM-DD, which sorts and subtracts correctly.
  return new Date(at).toLocaleDateString('en-CA', { timeZone: zone });
}

const dayNumber = day => Math.floor(Date.parse(`${day}T00:00:00Z`) / DAY);

export function submissionsOf(store, userId) {
  return (store.submissions || []).filter(s => s.userId === userId);
}

// What a submission was worth, as a percentage, however it was recorded.
export function percentOf(submission) {
  const s = submission;
  if (Number.isFinite(s.scorePct)) return s.scorePct;
  if (Number.isFinite(s.score) && Number.isFinite(s.maxScore) && s.maxScore > 0) return (s.score / s.maxScore) * 100;
  if (Number.isFinite(s.passCount) && Number.isFinite(s.totalCount) && s.totalCount > 0) return (s.passCount / s.totalCount) * 100;
  return null;
}

export function practiceDays(submissions) {
  const days = new Set();
  for (const s of submissions) {
    const day = campusDay(s.submittedAt || s.createdAt);
    if (day) days.add(day);
  }
  return [...days].sort();
}

// The run of consecutive practice days ending today or yesterday. Yesterday still counts,
// because a student who has not practised yet today has not broken anything.
export function streaks(submissions, now = new Date()) {
  const days = practiceDays(submissions);
  if (!days.length) return { current: 0, longest: 0, lastActiveOn: null, practiceDays: 0 };

  let longest = 1;
  let run = 1;
  for (let i = 1; i < days.length; i++) {
    run = dayNumber(days[i]) - dayNumber(days[i - 1]) === 1 ? run + 1 : 1;
    if (run > longest) longest = run;
  }

  const today = campusDay(now.toISOString());
  const last = days[days.length - 1];
  const gap = dayNumber(today) - dayNumber(last);

  let current = 0;
  if (gap <= 1) {
    current = 1;
    for (let i = days.length - 1; i > 0; i--) {
      if (dayNumber(days[i]) - dayNumber(days[i - 1]) !== 1) break;
      current++;
    }
  }
  return { current, longest, lastActiveOn: last, practiceDays: days.length };
}

// Points are deliberately simple and explainable to a student: one per submission, plus the
// marks actually earned. A badge is never worth points, so the board cannot be gamed by
// collecting badges.
export function pointsOf(submissions) {
  return submissions.reduce((sum, s) => {
    const pct = percentOf(s);
    return sum + 1 + Math.round((pct === null ? 0 : pct) / 10);
  }, 0);
}

export const BADGES = [
  { id: 'first-steps', name: 'First steps', description: 'Handed in your first piece of work.',
    earned: f => f.submissions >= 1 },
  { id: 'ten-solved', name: 'Ten down', description: 'Passed every test on ten submissions.',
    earned: f => f.fullyPassed >= 10 },
  { id: 'fifty-solved', name: 'Fifty down', description: 'Passed every test on fifty submissions.',
    earned: f => f.fullyPassed >= 50 },
  { id: 'perfect-run', name: 'Clean sweep', description: 'Scored full marks on an assessment question.',
    earned: f => f.perfectScores >= 1 },
  { id: 'week-streak', name: 'Seven days', description: 'Practised seven days in a row.',
    earned: f => f.longestStreak >= 7 },
  { id: 'month-streak', name: 'Thirty days', description: 'Practised thirty days in a row.',
    earned: f => f.longestStreak >= 30 },
  { id: 'polyglot', name: 'Polyglot', description: 'Solved problems in three different languages.',
    earned: f => f.languages >= 3 },
  { id: 'certified', name: 'Certified', description: 'Earned a course certificate.',
    earned: f => f.certificates >= 1 }
];

// The handful of figures every badge is decided on, so the rules stay readable.
export function badgeFacts(store, userId, now = new Date()) {
  const mine = submissionsOf(store, userId);
  const run = streaks(mine, now);
  return {
    submissions: mine.length,
    fullyPassed: mine.filter(s => Number.isFinite(s.passCount) && Number.isFinite(s.totalCount)
      && s.totalCount > 0 && s.passCount === s.totalCount).length,
    perfectScores: mine.filter(s => percentOf(s) === 100).length,
    longestStreak: run.longest,
    currentStreak: run.current,
    languages: new Set(mine.map(s => String(s.language || '').toLowerCase()).filter(Boolean)).size,
    certificates: (store.certificates || []).filter(c => c.userId === userId && !c.revokedAt).length,
    points: pointsOf(mine),
    lastActiveOn: run.lastActiveOn
  };
}

export function badgesOf(store, userId, now = new Date()) {
  const facts = badgeFacts(store, userId, now);
  return {
    facts,
    badges: BADGES.map(b => ({
      id: b.id, name: b.name, description: b.description, earned: b.earned(facts)
    }))
  };
}

// A leaderboard over whichever students the caller is allowed to see. Ties are broken by
// fewer submissions, so solving something in one attempt beats grinding it out, and then by
// name, so the order never wobbles between reads.
export function leaderboard(store, { students, limit = 20, now = new Date() } = {}) {
  const rows = students.map(u => {
    const facts = badgeFacts(store, u.id, now);
    return {
      userId: u.id,
      name: u.fullName || u.name || null,
      rollNumber: u.rollNumber || null,
      classId: u.classId || null,
      points: facts.points,
      solved: facts.fullyPassed,
      submissions: facts.submissions,
      currentStreak: facts.currentStreak,
      badges: BADGES.filter(b => b.earned(facts)).length
    };
  });

  rows.sort((a, b) =>
    b.points - a.points ||
    b.solved - a.solved ||
    a.submissions - b.submissions ||
    String(a.name || '').localeCompare(String(b.name || '')));

  let rank = 0;
  let previous = null;
  rows.forEach((row, index) => {
    const key = `${row.points}|${row.solved}|${row.submissions}`;
    if (key !== previous) { rank = index + 1; previous = key; }
    row.rank = rank; // students on identical figures share a rank
  });

  return rows.slice(0, limit);
}

// Why a student might need a word from their faculty. Each reason is a fact with a figure in
// it, not a score, so the person reading it can judge it themselves.
export const RISK_RULES = {
  quietDays: 14,       // nothing handed in for this long
  lowAveragePct: 40,   // average mark below this
  minGraded: 3,        // ...over at least this many graded pieces
  failingRunLength: 3  // this many graded pieces in a row under the pass mark
};

export function riskOf(store, user, { now = new Date(), rules = RISK_RULES } = {}) {
  const mine = submissionsOf(store, user.id)
    .slice()
    .sort((a, b) => Date.parse(a.submittedAt || a.createdAt || 0) - Date.parse(b.submittedAt || b.createdAt || 0));
  const reasons = [];

  if (!mine.length) {
    reasons.push('Has never handed anything in.');
  } else {
    const last = mine[mine.length - 1];
    const quiet = Math.floor((now.getTime() - Date.parse(last.submittedAt || last.createdAt)) / DAY);
    if (Number.isFinite(quiet) && quiet >= rules.quietDays) {
      reasons.push(`Nothing handed in for ${quiet} days.`);
    }
  }

  const graded = mine.map(percentOf).filter(p => p !== null);
  if (graded.length >= rules.minGraded) {
    const average = Math.round(graded.reduce((a, b) => a + b, 0) / graded.length);
    if (average < rules.lowAveragePct) {
      reasons.push(`Average of ${average}% across ${graded.length} graded pieces.`);
    }
  }

  const tail = graded.slice(-rules.failingRunLength);
  if (tail.length === rules.failingRunLength && tail.every(p => p < 50)) {
    reasons.push(`Last ${rules.failingRunLength} graded pieces all below the pass mark.`);
  }

  return {
    userId: user.id,
    name: user.fullName || user.name || null,
    rollNumber: user.rollNumber || null,
    classId: user.classId || null,
    departmentId: user.departmentId || null,
    submissions: mine.length,
    graded: graded.length,
    averagePct: graded.length ? Math.round(graded.reduce((a, b) => a + b, 0) / graded.length) : null,
    lastActiveOn: mine.length ? campusDay(mine[mine.length - 1].submittedAt || mine[mine.length - 1].createdAt) : null,
    atRisk: reasons.length > 0,
    reasons
  };
}

export function atRiskStudents(store, { students, now = new Date(), rules = RISK_RULES } = {}) {
  return students
    .map(u => riskOf(store, u, { now, rules }))
    .filter(r => r.atRisk)
    // The quietest and weakest first, because that is the order a tutor would work through.
    .sort((a, b) => b.reasons.length - a.reasons.length || (a.averagePct ?? 101) - (b.averagePct ?? 101));
}
