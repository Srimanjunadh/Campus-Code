// Global Contests: coding contests for every student of every college on the platform.
//
// Only the platform admin sets one up. Its problems are copied out of the question bank
// into the contest when it is made, so a contest never shows a college's own bank to the
// others, and a later edit in the bank does not change a contest already set. Answers are
// marked against the copy, and the standing comes from lib/contests.mjs like any contest.
//
// Students of one college see the others on the leaderboard by name and college only: a
// roll number is shown to the platform admin, and to staff of that student's own college.

export const PREFIX = 'gcq:';

/** The contest's own copy of each chosen question, with every test case. */
export function snapshotProblems(contestId, questions) {
  return questions.map((q, i) => ({
    id: `${contestId}-${i + 1}`,
    title: q.title,
    difficulty: q.difficulty || '',
    statement: q.problemDescription || q.statement || q.description || '',
    inputFormat: q.inputFormat || '',
    outputFormat: q.outputFormat || '',
    constraints: q.constraints || '',
    tests: (q.testCases || []).map((t, n) => ({ id: t.id || `t${n + 1}`, input: t.input, expected: t.expected, hidden: !!t.hidden }))
  }));
}

/** A problem as an entrant sees it: the statement and the sample tests, never the hidden ones. */
export function publicProblem(p) {
  const samples = p.tests.filter(t => !t.hidden);
  return {
    questionId: PREFIX + p.id, title: p.title, difficulty: p.difficulty, statement: p.statement,
    inputFormat: p.inputFormat, outputFormat: p.outputFormat, constraints: p.constraints,
    examples: samples.map(t => ({ id: t.id, input: t.input, expected: t.expected }))
  };
}

/** Leaderboard rows with each student's college, and roll numbers only for those allowed to see them. */
export function boardForViewer(rows, viewer, { users = [], tenants = [] } = {}) {
  return rows.map(r => {
    const u = users.find(x => x.id === r.userId);
    const tenantId = u?.tenantId || null;
    const mayIdentify = viewer.role === 'SUPER_ADMIN' || (viewer.role !== 'STUDENT' && viewer.tenantId && viewer.tenantId === tenantId);
    const { rollNumber, ...rest } = r;
    return { ...rest, college: tenants.find(t => t.id === tenantId)?.name || '', ...(mayIdentify ? { rollNumber } : {}) };
  });
}
