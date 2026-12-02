// What a student should practise next, and why.
//
// A practice list that is the same for everyone is a list most of the class has either
// already done or cannot do yet. This works the next few questions out from what each
// student has actually submitted: what they started and never finished, where they are
// shaky, what they have earned the right to move up to, and what they have not touched.
//
// Nothing is stored. The path is derived from the submissions every time it is asked for,
// so it answers to what the student did this morning rather than to a plan made for them
// last term. Every step carries the reason it is there, because a student who is told what
// to do next and not why will do it once.

import { percentOf, campusDay } from './engagement.mjs';

// The vocabulary the app itself uses on a question, hardest last. MODERATE is the middle
// one here, not MEDIUM: getting that wrong reads every moderate question in the bank as
// easy, which quietly undoes both the step-up rule and placement levels.
export const LEVELS = ['EASY', 'MODERATE', 'HARD'];

// What other people write for the same three, so a question imported from elsewhere, or
// typed by hand, still lands at the right level.
const LEVEL_ALIASES = {
  BEGINNER: 'EASY', SIMPLE: 'EASY', BASIC: 'EASY', L1: 'EASY',
  MEDIUM: 'MODERATE', INTERMEDIATE: 'MODERATE', NORMAL: 'MODERATE', L2: 'MODERATE',
  DIFFICULT: 'HARD', ADVANCED: 'HARD', EXPERT: 'HARD', L3: 'HARD'
};

/** One of LEVELS, whatever the question called it. Anything unrecognised is EASY, which
 *  errs towards offering a student something they can do. */
export function normaliseLevel(difficulty) {
  const raw = String(difficulty || '').trim().toUpperCase();
  if (LEVELS.includes(raw)) return raw;
  return LEVEL_ALIASES[raw] || 'EASY';
}

// What it takes to call a topic solid: this many different questions solved. A solve
// means every test case passed, partial credit included nowhere, so there is no second
// threshold to set here: a question is either out or it is not.
export const SOLID_SOLVES = 2;

// A topic solid but untouched for this long is worth going back to before it fades.
export const REVISION_DAYS = 21;

const levelIndex = difficulty => LEVELS.indexOf(normaliseLevel(difficulty));

const solved = s => s.status === 'Accepted' || percentOf(s) === 100;

const topicOf = question => question?.topic || 'General';

/** Every submission a student has made, newest last. */
function submissionsOf(store, userId) {
  return (store.submissions || [])
    .filter(s => s.userId === userId)
    .sort((a, b) => Date.parse(a.submittedAt || 0) - Date.parse(b.submittedAt || 0));
}

/**
 * How a student stands in each topic they have met: what they have solved, how well, how
 * recently, and the highest difficulty they have actually managed.
 *
 * `state` is one of:
 *   untouched — never submitted anything in it
 *   started   — tried, nothing solved yet
 *   shaky     — something solved, but not enough of it or not well enough
 *   solid     — solved several, well
 *   fading    — solid, but not practised for a while
 */
export function topicStanding(store, userId, { now = Date.now() } = {}) {
  const questions = store.questions || [];
  const byId = new Map(questions.map(q => [q.id, q]));
  const mine = submissionsOf(store, userId);

  const topics = new Map();
  const ensure = topic => {
    if (!topics.has(topic)) {
      topics.set(topic, {
        topic,
        attempted: new Set(),
        solved: new Set(),
        scores: [],
        lastAt: null,
        highestSolved: -1
      });
    }
    return topics.get(topic);
  };

  // Every topic the question bank has, so one nobody has touched is still reported.
  for (const q of questions) ensure(topicOf(q));

  for (const s of mine) {
    const q = byId.get(s.questionId);
    if (!q) continue;                      // a question since retired
    const t = ensure(topicOf(q));
    t.attempted.add(q.id);
    const pct = percentOf(s);
    if (Number.isFinite(pct)) t.scores.push(pct);
    t.lastAt = s.submittedAt || t.lastAt;
    if (solved(s)) {
      t.solved.add(q.id);
      t.highestSolved = Math.max(t.highestSolved, levelIndex(q.difficulty));
    }
  }

  const days = iso => (iso ? Math.floor((now - Date.parse(iso)) / 86400000) : null);

  return [...topics.values()].map(t => {
    const average = t.scores.length
      ? Math.round(t.scores.reduce((a, b) => a + b, 0) / t.scores.length)
      : null;
    const sinceDays = days(t.lastAt);

    let state;
    if (!t.attempted.size) state = 'untouched';
    else if (!t.solved.size) state = 'started';
    else if (t.solved.size >= SOLID_SOLVES) {
      state = sinceDays !== null && sinceDays >= REVISION_DAYS ? 'fading' : 'solid';
    } else state = 'shaky';

    return {
      topic: t.topic,
      state,
      attempted: t.attempted.size,
      solved: t.solved.size,
      averagePct: average,
      lastPractisedAt: t.lastAt,
      daysSince: sinceDays,
      highestSolved: t.highestSolved >= 0 ? LEVELS[t.highestSolved] : null,
      // The hardest they have earned: one step past what they have managed, and never
      // further, so nobody is handed a hard problem in a topic they have not started.
      readyFor: LEVELS[Math.min(t.highestSolved + 1, LEVELS.length - 1)]
    };
  });
}

// The order topics are offered in: finish, then shore up, then revise, then move on.
const STATE_ORDER = { started: 0, shaky: 1, fading: 2, solid: 3, untouched: 4 };

const REASONS = {
  unfinished: 'You started this one and have not got it out yet.',
  shaky: topic => `Your ${topic} answers are not landing yet. Another at the same level.`,
  stepUp: (topic, level) => `You have ${topic} at the level below. This one is ${level.toLowerCase()}.`,
  revision: (topic, days) => `You had ${topic} and have not touched it for ${days} days.`,
  newGround: topic => `You have not tried ${topic} yet.`
};

/**
 * The next few questions this student should attempt, in order, each with its reason.
 *
 * Only questions the student can actually be set are offered: approved, in the bank, and
 * not already solved well. A question they have attempted and not solved comes first,
 * because an unfinished attempt is the cheapest thing in the world to turn into a solve.
 */
export function nextSteps(store, userId, { count = 5, now = Date.now() } = {}) {
  const questions = (store.questions || []).filter(q => !q.approvalStatus || q.approvalStatus === 'APPROVED');
  const byId = new Map(questions.map(q => [q.id, q]));
  const mine = submissionsOf(store, userId);

  const done = new Set();
  const attempted = new Set();
  const lastAttemptAt = new Map();
  for (const s of mine) {
    if (!byId.has(s.questionId)) continue;
    attempted.add(s.questionId);
    lastAttemptAt.set(s.questionId, s.submittedAt);
    if (solved(s)) done.add(s.questionId);
  }

  const standing = topicStanding(store, userId, { now });
  const byTopic = new Map(standing.map(t => [t.topic, t]));
  const available = questions.filter(q => !done.has(q.id));

  const steps = [];
  const taken = new Set();
  const add = (question, reason, because) => {
    if (!question || taken.has(question.id) || steps.length >= count) return;
    taken.add(question.id);
    const t = byTopic.get(topicOf(question));
    steps.push({
      questionId: question.id,
      title: question.title,
      topic: topicOf(question),
      difficulty: question.difficulty || 'EASY',
      marks: question.marks ?? null,
      reason,
      because,
      attemptedBefore: attempted.has(question.id),
      topicState: t?.state || 'untouched'
    });
  };

  // 1. Finish what is already started: an attempt that never landed, most recent first.
  const unfinished = available
    .filter(q => attempted.has(q.id))
    .sort((a, b) => Date.parse(lastAttemptAt.get(b.id) || 0) - Date.parse(lastAttemptAt.get(a.id) || 0));
  for (const q of unfinished) add(q, 'unfinished', REASONS.unfinished);

  // 2, 3, 4. Then by how much the topic needs the attention.
  const ordered = [...standing].sort((a, b) =>
    STATE_ORDER[a.state] - STATE_ORDER[b.state] ||
    (a.averagePct ?? 101) - (b.averagePct ?? 101) ||
    String(a.topic).localeCompare(String(b.topic))
  );

  for (const t of ordered) {
    if (steps.length >= count) break;
    const inTopic = available.filter(q => topicOf(q) === t.topic);
    if (!inTopic.length) continue;

    // Never past what they have earned. A student who has solved nothing here is offered
    // the easiest thing in it, whatever else the topic holds.
    const ceiling = levelIndex(t.readyFor);
    const reachable = inTopic
      .filter(q => levelIndex(q.difficulty) <= ceiling)
      .sort((a, b) => levelIndex(a.difficulty) - levelIndex(b.difficulty));
    const pick = reachable[reachable.length - 1] || null;
    if (!pick) continue;

    if (t.state === 'shaky' || t.state === 'started') add(pick, 'shaky', REASONS.shaky(t.topic));
    else if (t.state === 'fading') add(pick, 'revision', REASONS.revision(t.topic, t.daysSince));
    else if (t.state === 'untouched') add(pick, 'new-ground', REASONS.newGround(t.topic));
    else add(pick, 'step-up', REASONS.stepUp(t.topic, pick.difficulty || 'EASY'));
  }

  return steps;
}

/**
 * The whole picture for one student: where they stand in each topic, what to do next, and
 * one plain sentence summing it up, because a page of figures is not advice.
 */
export function practicePath(store, userId, { count = 5, now = Date.now() } = {}) {
  const standing = topicStanding(store, userId, { now });
  const steps = nextSteps(store, userId, { count, now });

  const met = standing.filter(t => t.state !== 'untouched');
  const solid = standing.filter(t => t.state === 'solid');
  const weak = standing.filter(t => t.state === 'shaky' || t.state === 'started');
  const fading = standing.filter(t => t.state === 'fading');

  let summary;
  if (!met.length) {
    summary = 'Nothing practised yet. Start anywhere easy and the rest of this will fill in.';
  } else if (weak.length) {
    const names = weak.slice(0, 2).map(t => t.topic).join(' and ');
    const lead = solid.length
      ? `${solid.length} topic${solid.length === 1 ? '' : 's'} solid.`
      : 'Nothing solid yet.';
    summary = `${lead} ${names} ${weak.length === 1 ? 'is' : 'are'} where the marks are going.`;
  } else if (fading.length) {
    summary = `Nothing weak. ${fading[0].topic} has gone ${fading[0].daysSince} days without practice.`;
  } else {
    summary = `${solid.length} of ${standing.length} topics solid. The next ones up are below.`;
  }

  return {
    summary,
    practisedToday: (store.submissions || []).some(s =>
      s.userId === userId && campusDay(s.submittedAt) === campusDay(new Date(now).toISOString())),
    topics: standing.sort((a, b) =>
      STATE_ORDER[a.state] - STATE_ORDER[b.state] || String(a.topic).localeCompare(String(b.topic))),
    steps
  };
}
