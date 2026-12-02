// The live lab view — what a lecturer can see while a lab is running.
//
// The need is real and narrow. A lecturer has sixty students in a room for two hours and
// cannot tell who is stuck. By the time someone puts their hand up they have usually been
// stuck for twenty minutes, and the ones who never put their hand up are the ones who need
// it most. So this answers one question: who should I walk over to next?
//
// It is deliberately not a screen-watching tool, and the difference matters. A lecturer sees
// each student's state and how their tests are going. They do not see keystrokes, they do not
// see a live cursor, and they cannot read code a student has not run. A student who has not
// run anything is "not started", not "here is what they have typed so far".
//
// Three rules hold throughout:
//
//   1. The lab's own faculty, during the lab's own window. Not the department, not
//      afterwards, not out of curiosity on a Sunday.
//   2. The students are told. A view that a student cannot see is surveillance, whatever it
//      is called internally, so the notice is part of this module rather than something a
//      screen may or may not remember to render.
//   3. "Stuck" is a suggestion about where to walk, never a judgement recorded against
//      anyone. Nothing here is stored on a student's record and nothing here is a mark.

// ---------------------------------------------------------------------------
// What a student can be, from the outside
// ---------------------------------------------------------------------------

export const STATES = {
  NOT_STARTED: 'not-started',   // nothing run at all
  WORKING: 'working',           // running code, tests improving or recent
  STUCK: 'stuck',               // several attempts, no progress, long enough to matter
  IDLE: 'idle',                 // started, then nothing for a while
  PASSING: 'passing',           // all tests passing on the experiment they are on
  DONE: 'done'                  // every experiment in the lab passing
};

// A run older than this tells you nothing about what someone is doing now.
export const ACTIVE_WINDOW_MINUTES = 8;

// Below this, "stuck" is just someone thinking. Two failed runs in ninety seconds is a
// typo, not a student who needs help.
export const STUCK_AFTER_MINUTES = 12;
export const STUCK_AFTER_ATTEMPTS = 3;

// How long after a lab's close time the view stays open, for a session that runs over.
export const GRACE_MINUTES = 15;

// How far back to look when a lab has no scheduled start. A live view is about the session
// happening now, and a run from last March says nothing about whether somebody needs help
// this afternoon. Without this the first run of this view reported a student as "idle —
// nothing run for 390909 minutes", which is nine months, and every student in the room was
// permanently idle. Four hours is longer than any lab and short enough to mean today.
export const SESSION_LOOKBACK_HOURS = 4;

// What a student is shown, in their own language, whenever a lecturer can see their lab.
// Not a dialog to dismiss: a line that sits in the lab screen for as long as it is true.
export const OBSERVATION_NOTICE = {
  en: 'Your lecturer can see how this lab is going for you: which experiment you are on and ' +
      'how your tests are doing. They cannot see your screen or your code as you type.',
  te: 'ఈ ల్యాబ్‌లో మీరు ఎలా చేస్తున్నారో మీ లెక్చరర్ చూడగలరు: మీరు ఏ ఎక్స్‌పెరిమెంట్‌లో ఉన్నారో, మీ టెస్టులు ఎలా ఉన్నాయో. ' +
      'మీ స్క్రీన్ లేదా మీరు టైప్ చేస్తున్న కోడ్ వారు చూడలేరు.',
  hi: 'आपके लेक्चरर देख सकते हैं कि यह लैब आपके लिए कैसी जा रही है: आप किस एक्सपेरिमेंट पर हैं और आपके टेस्ट कैसे चल रहे हैं। ' +
      'वे आपकी स्क्रीन या टाइप करते हुए आपका कोड नहीं देख सकते।'
};

export function observationNotice(language = 'en') {
  return OBSERVATION_NOTICE[language] || OBSERVATION_NOTICE.en;
}

// ---------------------------------------------------------------------------
// May this person see this lab, right now
// ---------------------------------------------------------------------------

const asTime = value => {
  if (value instanceof Date) {
    const at = value.getTime();
    return Number.isFinite(at) ? at : null;
  }
  // A plain timestamp. Date.parse would coerce it to a string first and give NaN, which
  // silently became "use the wall clock" — so every `now` passed in was ignored.
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  const at = Date.parse(value);
  return Number.isFinite(at) ? at : null;
};

/**
 * Whether a lab is in session, which is what makes the live view legitimate at all.
 *
 * A lab with no times on it is treated as in session: a college that has not filled in a
 * timetable should not lose the feature, and the faculty check below is the real guard. A
 * lab with times is open from its start until a grace period after its end, because
 * sessions run over and a lecturer should not lose the room at the bell.
 */
export function inSession(lab, now = Date.now()) {
  const at = asTime(now) ?? Date.now();
  const opens = asTime(lab?.startsAt);
  const closes = asTime(lab?.endsAt);
  if (opens === null && closes === null) return { open: true, reason: 'This lab has no scheduled time, so the view is always available.' };
  if (opens !== null && at < opens) {
    return { open: false, reason: 'This lab has not started yet.' };
  }
  if (closes !== null && at > closes + GRACE_MINUTES * 60_000) {
    return { open: false, reason: 'This lab has finished. The live view closes ' + GRACE_MINUTES + ' minutes afterwards.' };
  }
  return { open: true, reason: 'In session.' };
}

/**
 * Whether this person may watch this lab live.
 *
 * Narrower than "can they see this lab's data". A head of department can read a lab's
 * results all week; watching sixty students work in real time is a different thing, and it
 * belongs to whoever is standing in the room. A super administrator is included because
 * somebody has to be able to help when a lecturer's account is the problem.
 */
export function mayWatch(actor, lab, now = Date.now()) {
  if (!actor || !lab) return { ok: false, error: 'No lab.' };

  const tenantOf = who => who?.tenantId ?? who?.tenant_id ?? null;
  if (actor.role === 'SUPER_ADMIN') {
    // Still subject to the session window: there is no reason to watch a finished lab.
    const session = inSession(lab, now);
    return session.open ? { ok: true } : { ok: false, error: session.reason };
  }

  if (!['FACULTY', 'HOD'].includes(actor.role)) {
    return { ok: false, error: 'Only the lecturer taking this lab can watch it.' };
  }
  if (lab.tenantId && tenantOf(actor) && lab.tenantId !== tenantOf(actor)) {
    return { ok: false, error: 'That lab belongs to another college.' };
  }

  // The lecturer taking the lab, or a head of department standing in for them in their own
  // department. Not every lecturer in the department.
  //
  // Both sides have to exist. A lab with no facultyId — which this codebase does construct,
  // as a fallback when an unknown lab id is asked for — compared against an actor with no id
  // gave undefined === undefined, and let any lecturer watch it.
  const theirs = !!lab.facultyId && !!actor.id && lab.facultyId === actor.id;
  const standingIn = actor.role === 'HOD'
    && !!lab.departmentId
    && lab.departmentId === (actor.departmentId ?? actor.department_id);
  if (!theirs && !standingIn) {
    return { ok: false, error: 'Only the lecturer taking this lab can watch it.' };
  }

  const session = inSession(lab, now);
  if (!session.open) return { ok: false, error: session.reason };
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Reading one student
// ---------------------------------------------------------------------------

const passed = run => {
  if (Number.isFinite(run?.totalTests) && run.totalTests > 0) {
    return run.totalPassed >= run.totalTests;
  }
  return run?.status === 'Accepted';
};

const minutesBetween = (a, b) => Math.abs(a - b) / 60_000;

/**
 * One student's state in this lab, from their runs alone.
 *
 * `runs` are that student's runs against this lab's experiments, in any order. Everything
 * here is derived; nothing is stored.
 */
export function readStudent(student, { runs = [], experiments = [], now = Date.now(), since = null } = {}) {
  const at = asTime(now) ?? Date.now();
  // Only this session counts. A student whose last run was months ago has not started this
  // lab; calling them "idle" would put them ahead of someone who genuinely needs help.
  const from = asTime(since) ?? at - SESSION_LOOKBACK_HOURS * 3600_000;
  const mine = runs
    .filter(r => r && r.userId === student.id)
    .map(r => ({ ...r, at: asTime(r.submittedAt) ?? 0 }))
    .filter(r => r.at >= from)
    .sort((a, b) => a.at - b.at);

  const base = {
    studentId: student.id,
    name: student.fullName || student.name || student.id,
    rollNumber: student.rollNumber || null,
    attempts: mine.length,
    experimentsPassed: 0,
    experimentsTotal: experiments.length,
    lastRunAt: null,
    minutesSinceLastRun: null,
    onExperiment: null,
    bestTests: null,
    state: STATES.NOT_STARTED,
    // Why they are in this state, in words a lecturer can disagree with.
    because: 'Has not run anything in this session.'
  };

  if (!mine.length) return base;

  const last = mine[mine.length - 1];
  const sinceLast = minutesBetween(at, last.at);
  const passedIds = new Set(mine.filter(passed).map(r => r.experimentId).filter(Boolean));

  const out = {
    ...base,
    attempts: mine.length,
    experimentsPassed: passedIds.size,
    lastRunAt: new Date(last.at).toISOString(),
    minutesSinceLastRun: Math.round(sinceLast),
    onExperiment: last.experimentId || null,
    bestTests: null
  };

  // Everything in the lab passing is the end of it.
  if (experiments.length && passedIds.size >= experiments.length) {
    return { ...out, state: STATES.DONE, because: 'Every experiment in this lab is passing.' };
  }

  // Runs on whatever they are currently on, which is what "stuck" has to be judged against.
  const current = mine.filter(r => r.experimentId === last.experimentId);
  const best = current.reduce((high, r) => Math.max(high, Number(r.totalPassed) || 0), 0);
  const of = Number(last.totalTests) || null;
  out.bestTests = of ? { passed: best, of } : null;

  if (passed(last)) {
    return { ...out, state: STATES.PASSING, because: 'Their latest run passes everything on this experiment.' };
  }

  if (sinceLast > ACTIVE_WINDOW_MINUTES) {
    return {
      ...out,
      state: STATES.IDLE,
      because: `Nothing run for ${Math.round(sinceLast)} minutes.`
    };
  }

  // Stuck: enough attempts, over enough time, with no improvement in what passes. The last
  // clause is the one that matters — somebody making progress is not stuck, however many
  // times they run it.
  const spread = current.length > 1 ? minutesBetween(current[current.length - 1].at, current[0].at) : 0;
  const improving = current.length > 1
    && (Number(current[current.length - 1].totalPassed) || 0) > (Number(current[0].totalPassed) || 0);

  if (current.length >= STUCK_AFTER_ATTEMPTS && spread >= STUCK_AFTER_MINUTES && !improving) {
    const error = current[current.length - 1].status;
    return {
      ...out,
      state: STATES.STUCK,
      because: `${current.length} attempts over ${Math.round(spread)} minutes with no more tests passing` +
        (error && error !== 'Wrong Answer' ? ` (${error}).` : '.')
    };
  }

  return {
    ...out,
    state: STATES.WORKING,
    because: improving
      ? 'Running code, and more tests are passing than when they started.'
      : 'Running code.'
  };
}

// ---------------------------------------------------------------------------
// The room
// ---------------------------------------------------------------------------

// Who to walk to first. Stuck before idle, because somebody who has stopped may have
// finished thinking and gone quiet, while somebody failing repeatedly is actively having a
// bad time. Not-started comes next: in a two-hour lab, a student who has not run anything
// usually cannot get started rather than has not tried.
const URGENCY = {
  [STATES.STUCK]: 0,
  [STATES.IDLE]: 1,
  [STATES.NOT_STARTED]: 2,
  [STATES.WORKING]: 3,
  [STATES.PASSING]: 4,
  [STATES.DONE]: 5
};

/**
 * The whole room, ordered by who most needs the lecturer.
 *
 * The counts are the thing a lecturer reads first — eleven stuck means stop the lab and
 * explain it to everyone, which is a different action from walking to one desk.
 */
export function readRoom({ lab, students = [], runs = [], experiments = [], now = Date.now(), since = null } = {}) {
  const forLab = new Set(experiments.map(e => e.id));
  const relevant = runs.filter(r => !r.experimentId || forLab.has(r.experimentId));

  // If the lab has a scheduled start, that is the session. Otherwise the lookback window.
  const at = asTime(now) ?? Date.now();
  const from = asTime(since) ?? asTime(lab?.startsAt) ?? at - SESSION_LOOKBACK_HOURS * 3600_000;

  const rows = students
    .map(s => readStudent(s, { runs: relevant, experiments, now, since: from }))
    .sort((a, b) => {
      const by = URGENCY[a.state] - URGENCY[b.state];
      if (by !== 0) return by;
      // Within a state, whoever has been waiting longest.
      return (b.minutesSinceLastRun ?? 1e9) - (a.minutesSinceLastRun ?? 1e9);
    });

  const counts = Object.fromEntries(Object.values(STATES).map(s => [s, 0]));
  for (const row of rows) counts[row.state]++;

  // Said in one line, because a lecturer reading this is standing up and holding a laptop.
  const needing = counts[STATES.STUCK] + counts[STATES.NOT_STARTED];
  const headline = counts[STATES.STUCK] >= Math.max(3, Math.ceil(rows.length / 3))
    ? `${counts[STATES.STUCK]} of ${rows.length} are stuck on the same kind of thing. This may be worth explaining to the room.`
    : needing
      ? `${needing} ${needing === 1 ? 'student needs' : 'students need'} you.`
      : rows.length
        ? 'Everyone is either working or finished.'
        : 'Nobody is in this lab yet.';

  return {
    labId: lab?.id ?? null,
    labName: lab?.name ?? null,
    experimentsTotal: experiments.length,
    students: rows,
    counts,
    headline,
    // Repeated here so that no screen can show the room without it.
    studentsAreToldThis: OBSERVATION_NOTICE.en,
    // Said out loud, because "not started" means not started since this moment, and a
    // lecturer is entitled to know which window they are looking at.
    sessionFrom: new Date(from).toISOString(),
    at: new Date(at).toISOString()
  };
}

/**
 * What a student may be shown about their own lab, which is their own row and the notice.
 *
 * Here so that "the student can see what the lecturer sees about them" is a function
 * somebody can call, rather than a promise in a commit message.
 */
export function readOwnRow(student, { runs = [], experiments = [], now = Date.now(), since = null, language = 'en' } = {}) {
  return {
    ...readStudent(student, { runs, experiments, now, since }),
    notice: observationNotice(language)
  };
}
