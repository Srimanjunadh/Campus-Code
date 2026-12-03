// Coding contests: a set of questions, a window of time, and a standing that everyone can
// watch while it happens.
//
// Nothing here writes anything. A contest is a record of what was set and who entered; the
// standing is worked out from the submissions every time it is asked for, so it cannot
// drift away from the submissions it claims to summarise, and a correction to a submission
// corrects the standing with it.
//
// The scoring is the one every student who sits a placement test or a college contest has
// already met (ICPC): rank on problems solved, and break ties on time, where time is the
// minutes from the start to each first correct answer, plus a penalty for each wrong
// answer that came before a correct one on the same problem. Wrong answers on a problem
// never solved cost nothing, so there is no reason not to try.

export const PENALTY_MINUTES = 20;

// How a standing is kept honest near the end: for the last stretch, everyone sees the
// standing as it was when the freeze began, so the finish is not a foregone conclusion.
// Whoever runs the contest sees through it.
export const DEFAULT_FREEZE_MINUTES = 15;

export const CONTEST_STATES = ['DRAFT', 'UPCOMING', 'RUNNING', 'FROZEN', 'ENDED'];

const ms = iso => {
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : null;
};

/**
 * What a contest is doing at a given moment. Derived, never stored, because a stored state
 * is wrong the moment nobody updates it.
 */
export function stateOf(contest, now = Date.now()) {
  if (!contest) return null;
  if (contest.published === false) return 'DRAFT';

  const start = ms(contest.startsAt);
  const end = ms(contest.endsAt);
  if (start === null || end === null) return 'DRAFT';

  if (now < start) return 'UPCOMING';
  if (now >= end) return 'ENDED';

  const freeze = Number.isFinite(contest.freezeMinutes) ? contest.freezeMinutes : DEFAULT_FREEZE_MINUTES;
  if (freeze > 0 && now >= end - freeze * 60000) return 'FROZEN';
  return 'RUNNING';
}

export function isOpen(contest, now = Date.now()) {
  const state = stateOf(contest, now);
  return state === 'RUNNING' || state === 'FROZEN';
}

/** Seconds until the contest ends, or until it starts if it has not. Never negative. */
export function clockOf(contest, now = Date.now()) {
  const start = ms(contest.startsAt);
  const end = ms(contest.endsAt);
  const state = stateOf(contest, now);
  if (state === 'UPCOMING') return { state, secondsToStart: Math.ceil((start - now) / 1000), secondsLeft: null };
  if (state === 'ENDED' || state === 'DRAFT') return { state, secondsToStart: null, secondsLeft: 0 };
  return { state, secondsToStart: null, secondsLeft: Math.max(0, Math.ceil((end - now) / 1000)) };
}

const accepted = s => s.status === 'Accepted' || s.scorePct === 100;

/**
 * Every submission that counts towards this contest: made by an entrant, against one of
 * the contest's questions, between the start and the end. A submission made before the
 * start or after the end is practice, not a contest answer.
 */
export function contestSubmissions(contest, submissions, { now = Date.now() } = {}) {
  const start = ms(contest.startsAt);
  const end = Math.min(ms(contest.endsAt), now);
  const questions = new Set(contest.questionIds || []);

  // When each entrant's contest began. Answering starts when you enter, not when the
  // contest did: work done before entering is not a contest answer, and without this a
  // student could enter a contest they had already answered and arrive top of the board.
  // It also settles what happens when two contests run at once over the same question —
  // an answer counts for the ones you were actually in when you gave it.
  const enteredAt = new Map();
  for (const e of contest.entrants || []) {
    const id = e.userId || e;
    enteredAt.set(id, Math.max(start, ms(e.enteredAt) ?? start));
  }

  return (submissions || []).filter(s => {
    if (!questions.has(s.questionId)) return false;
    if (enteredAt.size && !enteredAt.has(s.userId)) return false;
    const from = enteredAt.get(s.userId) ?? start;
    const at = ms(s.submittedAt);
    return at !== null && at >= from && at <= end;
  });
}

/**
 * One entrant's result on one problem: whether it is solved, at what minute, and how many
 * wrong answers came first.
 */
// The minute counted is always measured from the contest's start, never from when this
// entrant joined: a standing is only comparable if everyone's clock is the same one.
// Entering late costs you the minutes you missed, which is the point of entering on time.
function problemResult(contest, attempts) {
  const start = ms(contest.startsAt);
  const inOrder = [...attempts].sort((a, b) => ms(a.submittedAt) - ms(b.submittedAt));

  let wrongBefore = 0;
  for (const s of inOrder) {
    if (accepted(s)) {
      const minute = Math.max(0, Math.floor((ms(s.submittedAt) - start) / 60000));
      return {
        solved: true,
        atMinute: minute,
        wrongBefore,
        penalty: minute + wrongBefore * PENALTY_MINUTES,
        attempts: wrongBefore + 1
      };
    }
    // A compilation error is a wrong answer like any other: it used an attempt.
    wrongBefore++;
  }
  return { solved: false, atMinute: null, wrongBefore, penalty: 0, attempts: wrongBefore };
}

/**
 * The standing. Entrants are ranked on problems solved, then on the lower total penalty,
 * then on the earlier last solve, then by name so that the order never flickers between
 * two refreshes. Entrants level on every one of those share a rank.
 *
 * `asAdmin` sees through the freeze. Everyone else, while a contest is frozen, sees the
 * standing as it stood when the freeze began.
 */
export function standings(contest, submissions, users, { now = Date.now(), asAdmin = false } = {}) {
  const state = stateOf(contest, now);
  const end = ms(contest.endsAt);
  const freeze = Number.isFinite(contest.freezeMinutes) ? contest.freezeMinutes : DEFAULT_FREEZE_MINUTES;

  // While frozen, the standing is computed as of the moment the freeze began.
  const frozen = state === 'FROZEN' && !asAdmin;
  const upTo = frozen ? end - freeze * 60000 : now;

  const counted = contestSubmissions(contest, submissions, { now: upTo });
  const byUser = new Map();
  for (const s of counted) {
    if (!byUser.has(s.userId)) byUser.set(s.userId, new Map());
    const problems = byUser.get(s.userId);
    if (!problems.has(s.questionId)) problems.set(s.questionId, []);
    problems.get(s.questionId).push(s);
  }

  const nameOf = id => {
    const u = (users || []).find(x => x.id === id);
    return u ? (u.fullName || u.name || u.email || id) : id;
  };
  const rollOf = id => (users || []).find(x => x.id === id)?.rollNumber || null;

  // Everyone who entered appears, including whoever has not submitted anything: a student
  // who cannot find themselves on the board assumes they were not entered.
  const entrantIds = (contest.entrants || []).map(e => e.userId || e);
  const ids = entrantIds.length ? entrantIds : [...byUser.keys()];

  const rows = ids.map(userId => {
    const problems = byUser.get(userId) || new Map();
    const perProblem = {};
    let solved = 0;
    let penalty = 0;
    let lastSolveMinute = 0;

    for (const questionId of contest.questionIds || []) {
      const result = problemResult(contest, problems.get(questionId) || []);
      perProblem[questionId] = result;
      if (result.solved) {
        solved++;
        penalty += result.penalty;
        lastSolveMinute = Math.max(lastSolveMinute, result.atMinute);
      }
    }

    return {
      userId,
      name: nameOf(userId),
      rollNumber: rollOf(userId),
      solved,
      penalty,
      lastSolveMinute,
      problems: perProblem
    };
  });

  rows.sort((a, b) =>
    b.solved - a.solved ||
    a.penalty - b.penalty ||
    a.lastSolveMinute - b.lastSolveMinute ||
    String(a.name).localeCompare(String(b.name))
  );

  // Entrants level on everything that decides the order share a rank, and the next rank
  // skips accordingly: two in first place are both 1st, and the next is 3rd.
  let rank = 0;
  let seen = 0;
  let previous = null;
  for (const row of rows) {
    seen++;
    const key = `${row.solved}:${row.penalty}:${row.lastSolveMinute}`;
    if (key !== previous) { rank = seen; previous = key; }
    row.rank = rank;
  }

  return {
    contestId: contest.id,
    state,
    frozen,
    frozenAt: frozen ? new Date(upTo).toISOString() : null,
    questionIds: contest.questionIds || [],
    rows
  };
}

/**
 * A number that changes whenever the standing could have changed, so a page watching a
 * contest can ask "is there anything new?" cheaply and only redraw when there is. It is
 * the count of counted submissions and the latest one's time, which together cannot
 * repeat.
 */
export function standingsVersion(contest, submissions, { now = Date.now() } = {}) {
  const counted = contestSubmissions(contest, submissions, { now });
  let latest = 0;
  for (const s of counted) latest = Math.max(latest, ms(s.submittedAt) || 0);
  return `${counted.length}-${latest}`;
}

/**
 * What one entrant can see about their own progress while the contest runs, which is the
 * one thing a freeze never hides: your own result is always your own.
 */
export function myProgress(contest, submissions, userId, { now = Date.now() } = {}) {
  const mine = contestSubmissions(contest, submissions, { now }).filter(s => s.userId === userId);
  const byQuestion = new Map();
  for (const s of mine) {
    if (!byQuestion.has(s.questionId)) byQuestion.set(s.questionId, []);
    byQuestion.get(s.questionId).push(s);
  }

  const problems = (contest.questionIds || []).map(questionId => ({
    questionId,
    ...problemResult(contest, byQuestion.get(questionId) || [])
  }));

  return {
    contestId: contest.id,
    solved: problems.filter(p => p.solved).length,
    penalty: problems.reduce((sum, p) => sum + p.penalty, 0),
    problems
  };
}

/**
 * Checks a contest before it is saved. The answer is a list of what is wrong, in words a
 * person can act on, rather than the first thing that failed.
 */
export function validateContest(contest, { questions = [], now = Date.now() } = {}) {
  const errors = [];
  const title = String(contest.title || '').trim();
  if (!title) errors.push('The contest needs a title.');

  const start = ms(contest.startsAt);
  const end = ms(contest.endsAt);
  if (start === null) errors.push('The start time is missing or is not a date.');
  if (end === null) errors.push('The end time is missing or is not a date.');
  if (start !== null && end !== null && end <= start) {
    errors.push('The contest ends before it starts.');
  }
  if (start !== null && end !== null && end - start < 5 * 60000) {
    errors.push('A contest shorter than five minutes is almost certainly a mistake.');
  }

  const ids = contest.questionIds || [];
  if (!ids.length) errors.push('A contest needs at least one question.');
  const known = new Set(questions.map(q => q.id));
  for (const id of ids) {
    if (!known.has(id)) errors.push(`There is no question ${id}.`);
  }
  if (new Set(ids).size !== ids.length) errors.push('The same question is in the contest twice.');

  const freeze = contest.freezeMinutes;
  if (freeze !== undefined && freeze !== null) {
    if (!Number.isFinite(freeze) || freeze < 0) {
      errors.push('The freeze must be a number of minutes, or nothing at all.');
    } else if (start !== null && end !== null && freeze * 60000 > end - start) {
      errors.push('The freeze is longer than the contest.');
    }
  }

  // A contest already over cannot be created, but one already running can: a teacher
  // starting a contest in a lab, right now, is the ordinary case.
  if (end !== null && end <= now && contest.published !== false) {
    errors.push('That contest would already be over.');
  }

  return errors;
}

/** The contests a given person should see, in the order they matter to them. */
export function visibleContests(contests, user, { now = Date.now() } = {}) {
  const canSeeDrafts = ['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user?.role);
  const rank = { RUNNING: 0, FROZEN: 0, UPCOMING: 1, DRAFT: 2, ENDED: 3 };

  return (contests || [])
    .filter(c => !user?.tenantId || !c.tenantId || c.tenantId === user.tenantId)
    .filter(c => canSeeDrafts || stateOf(c, now) !== 'DRAFT')
    .map(c => ({ contest: c, state: stateOf(c, now) }))
    .sort((a, b) =>
      rank[a.state] - rank[b.state] ||
      // Running and upcoming: soonest first. Ended: most recent first.
      (a.state === 'ENDED'
        ? ms(b.contest.endsAt) - ms(a.contest.endsAt)
        : ms(a.contest.startsAt) - ms(b.contest.startsAt))
    );
}
