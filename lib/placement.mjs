// Placement preparation: what a student still has to cover before the kind of test a
// particular sort of company sets, and a mock paper drawn to match it.
//
// A word about the number this produces. It is coverage: how much of a named syllabus the
// student has actually solved, at the level that syllabus asks for. It is not a prediction
// about whether anyone will be hired, and it must never be presented as one. Everything
// that decides a placement and is not in this database — how someone explains their work,
// what they have built, how they hold up in a room — is most of it. The figure answers one
// question only: is there preparation left to do, and where.
//
// Tracks are matched to the question bank by topic name rather than hard-coded to one
// institution's topics, and a track whose area the bank cannot cover says so, because that
// gap is the head of department's problem, not the student's.

import { topicStanding, LEVELS, normaliseLevel } from './practice.mjs';

export const DISCLAIMER =
  'This is how much of the syllabus you have covered, not a prediction about getting hired. ' +
  'Most of what decides a placement is not in here.';

/**
 * The shipped tracks. Each area matches topics in the bank by keyword, so an institution
 * that names its topics differently still gets a sensible match, and `tracks()` reports
 * any area the bank has nothing for.
 *
 * `level` is what the area is expected to be solid at; `need` is how many questions in it
 * should be solved.
 */
export const TRACKS = [
  {
    id: 'service',
    name: 'Service companies',
    blurb: 'The written round at the large IT services firms: fundamentals, under time pressure.',
    areas: [
      { id: 'basics', name: 'Input, output and arithmetic', match: ['basic i/o', 'arithmetic', 'input'], level: 'EASY', need: 2 },
      { id: 'control', name: 'Conditions and branching', match: ['control structure', 'condition', 'branch'], level: 'EASY', need: 2 },
      { id: 'loops', name: 'Loops and iteration', match: ['loop', 'iteration'], level: 'EASY', need: 2 },
      { id: 'arrays', name: 'Arrays', match: ['array', 'indexing'], level: 'MODERATE', need: 2 },
      { id: 'strings', name: 'Strings', match: ['string', 'text'], level: 'MODERATE', need: 2 },
      { id: 'maths', name: 'Number theory', match: ['math', 'prime', 'number'], level: 'EASY', need: 1 }
    ]
  },
  {
    id: 'product',
    name: 'Product companies',
    blurb: 'The data-structures interview: fewer questions, harder, and you explain them out loud.',
    areas: [
      { id: 'arrays', name: 'Arrays', match: ['array', 'indexing'], level: 'HARD', need: 2 },
      { id: 'strings', name: 'Strings', match: ['string', 'text'], level: 'MODERATE', need: 2 },
      { id: 'sorting', name: 'Searching and sorting', match: ['search', 'sort'], level: 'HARD', need: 2 },
      { id: 'stacks', name: 'Stacks and queues', match: ['stack', 'queue'], level: 'MODERATE', need: 2 },
      { id: 'trees', name: 'Trees', match: ['tree', 'graph'], level: 'MODERATE', need: 2 }
    ]
  },
  {
    id: 'core',
    name: 'Core and higher study',
    blurb: 'Written tests for core engineering roles and postgraduate entrance: method over speed.',
    areas: [
      { id: 'maths', name: 'Number theory', match: ['math', 'prime', 'number'], level: 'MODERATE', need: 2 },
      { id: 'control', name: 'Conditions and branching', match: ['control structure', 'condition'], level: 'MODERATE', need: 1 },
      { id: 'loops', name: 'Loops and iteration', match: ['loop', 'iteration'], level: 'MODERATE', need: 2 },
      { id: 'sorting', name: 'Searching and sorting', match: ['search', 'sort'], level: 'MODERATE', need: 2 }
    ]
  }
];

const levelIndex = d => LEVELS.indexOf(normaliseLevel(d));

const matchesArea = (topic, area) => {
  const t = String(topic || '').toLowerCase();
  return area.match.some(word => t.includes(word));
};

export function findTrack(id) {
  return TRACKS.find(t => t.id === id) || null;
}

/** The questions in the bank that belong to an area, at or below the level it asks for. */
export function questionsForArea(questions, area) {
  const ceiling = levelIndex(area.level);
  return (questions || [])
    .filter(q => !q.approvalStatus || q.approvalStatus === 'APPROVED')
    .filter(q => matchesArea(q.topic, area))
    .filter(q => levelIndex(q.difficulty) <= ceiling);
}

/**
 * How far through a track a student is, area by area.
 *
 * An area is `covered` when they have solved what it asks for at the level it asks for,
 * `partial` when they have solved some, and `open` when they have not started. An area the
 * bank has no questions for is `unavailable`: the student cannot prepare for it here, and
 * saying so is more use than counting it against them.
 */
export function readiness(store, userId, trackId, { now = Date.now() } = {}) {
  const track = findTrack(trackId);
  if (!track) return null;

  const questions = store.questions || [];
  const standing = topicStanding(store, userId, { now });
  const solvedIds = new Set();
  for (const s of store.submissions || []) {
    if (s.userId === userId && (s.status === 'Accepted' || s.scorePct === 100)) solvedIds.add(s.questionId);
  }

  const areas = track.areas.map(area => {
    const pool = questionsForArea(questions, area);
    const atLevel = pool.filter(q => levelIndex(q.difficulty) === levelIndex(area.level));
    const solvedHere = pool.filter(q => solvedIds.has(q.id));
    const solvedAtLevel = atLevel.filter(q => solvedIds.has(q.id));

    // The topics in this institution's bank that this area turned out to mean.
    const topics = [...new Set(pool.map(q => q.topic))];
    const touched = standing.filter(t => topics.includes(t.topic));

    // What covering this area takes here: what the track asks for, or everything the bank
    // has at that level if that is less. Otherwise a student who has solved every question
    // the institution owns still reads as unprepared, which is the bank's thinness being
    // reported as the student's gap. `short`, below, is where that thinness belongs.
    const reachable = Math.min(area.need, atLevel.length);

    let state;
    if (!pool.length) state = 'unavailable';
    else if (reachable > 0 && solvedAtLevel.length >= reachable) state = 'covered';
    else if (solvedHere.length) state = 'partial';
    else state = 'open';

    return {
      id: area.id,
      name: area.name,
      level: area.level,
      need: area.need,
      // What it takes here, which is less when the bank is short of questions.
      needHere: Math.min(area.need, atLevel.length),
      state,
      topics,
      // Everything solved in the area counts as progress; only solves at the level the
      // area asks for count as covering it.
      solved: solvedHere.length,
      solvedAtLevel: solvedAtLevel.length,
      available: pool.length,
      availableAtLevel: atLevel.length,
      // Short of the questions to cover it even in principle: the bank's gap, not theirs.
      short: Math.max(0, area.need - atLevel.length),
      averagePct: touched.length
        ? Math.round(touched.reduce((sum, t) => sum + (t.averagePct ?? 0), 0) / touched.length)
        : null
    };
  });

  const usable = areas.filter(a => a.state !== 'unavailable');
  const covered = usable.filter(a => a.state === 'covered');
  const coveragePct = usable.length ? Math.round((covered.length / usable.length) * 100) : 0;

  const next = areas
    .filter(a => a.state === 'open' || a.state === 'partial')
    .sort((a, b) => (b.solved - b.need) - (a.solved - a.need) || a.name.localeCompare(b.name));

  return {
    trackId: track.id,
    trackName: track.name,
    blurb: track.blurb,
    coveragePct,
    coveredAreas: covered.length,
    totalAreas: usable.length,
    // Never a bare number on its own.
    meaning: DISCLAIMER,
    nextArea: next[0] ? { id: next[0].id, name: next[0].name, level: next[0].level } : null,
    gapsInBank: areas.filter(a => a.state === 'unavailable' || a.short > 0)
      .map(a => ({ area: a.name, short: a.short, available: a.availableAtLevel })),
    areas
  };
}

/** Every track, with how far this student is through each. */
export function allTracks(store, userId, { now = Date.now() } = {}) {
  return TRACKS.map(t => {
    const r = readiness(store, userId, t.id, { now });
    return {
      id: t.id, name: t.name, blurb: t.blurb,
      coveragePct: r.coveragePct,
      coveredAreas: r.coveredAreas,
      totalAreas: r.totalAreas,
      nextArea: r.nextArea
    };
  });
}

// A small deterministic generator, so a paper can be reproduced from its seed: the same
// seed gives the same paper, which is what lets a whole class sit one and compare.
function seeded(seed) {
  let h = 2166136261;
  for (const ch of String(seed)) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h ^= h << 13; h >>>= 0;
    h ^= h >> 17;
    h ^= h << 5; h >>>= 0;
    return h / 4294967296;
  };
}

/**
 * A mock paper for a track: a set of questions spread across its areas, at the levels the
 * track asks for, preferring what this student has not already solved.
 *
 * The same seed always gives the same paper. Without one, the paper is this student's and
 * today's, so a student practising twice in a day gets the same paper and can see whether
 * they have improved on it rather than on an easier draw.
 */
export function mockPaper(store, userId, trackId, { count = 6, seed = null, now = Date.now() } = {}) {
  const track = findTrack(trackId);
  if (!track) return null;

  const questions = store.questions || [];
  const solvedIds = new Set();
  for (const s of store.submissions || []) {
    if (s.userId === userId && (s.status === 'Accepted' || s.scorePct === 100)) solvedIds.add(s.questionId);
  }

  const key = seed ?? `${userId}:${trackId}:${new Date(now).toISOString().slice(0, 10)}`;
  const random = seeded(key);
  const shuffle = list => list
    .map(item => ({ item, r: random() }))
    .sort((a, b) => a.r - b.r)
    .map(x => x.item);

  // Round-robin across the areas, so a paper is never five questions from one topic.
  const pools = track.areas
    .map(area => {
      const pool = questionsForArea(questions, area);
      const fresh = shuffle(pool.filter(q => !solvedIds.has(q.id)));
      const seenBefore = shuffle(pool.filter(q => solvedIds.has(q.id)));
      return { area, queue: [...fresh, ...seenBefore] };
    })
    .filter(p => p.queue.length);

  const paper = [];
  const taken = new Set();
  let exhausted = false;
  while (paper.length < count && !exhausted) {
    exhausted = true;
    for (const { area, queue } of pools) {
      if (paper.length >= count) break;
      const q = queue.find(item => !taken.has(item.id));
      if (!q) continue;
      exhausted = false;
      taken.add(q.id);
      paper.push({
        questionId: q.id,
        title: q.title,
        topic: q.topic,
        difficulty: normaliseLevel(q.difficulty),
        marks: q.marks ?? 10,
        area: area.name,
        seenBefore: solvedIds.has(q.id)
      });
    }
  }

  const minutesPer = { EASY: 10, MODERATE: 20, HARD: 35 };
  return {
    trackId: track.id,
    trackName: track.name,
    seed: key,
    questions: paper,
    totalMarks: paper.reduce((sum, q) => sum + (q.marks || 0), 0),
    suggestedMinutes: paper.reduce((sum, q) => sum + (minutesPer[q.difficulty] || 15), 0),
    // A paper the bank could not fill says so rather than quietly being short.
    short: Math.max(0, count - paper.length)
  };
}
