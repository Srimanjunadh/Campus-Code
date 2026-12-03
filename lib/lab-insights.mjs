// Lab dashboards and insights for faculty, the HOD and management.
//
// summariseLab turns one lab's raw records into numbers. ruleInsights turns those numbers
// into short, kind, plain-language notes that need no AI. When an AI key is set, the AI
// rewrites the notes into a short report (insightsPrompt / parseInsights); if the AI fails,
// the rule-based notes are shown instead, so the dashboard never goes empty.
//
// Tone: supportive, never blaming. Students are "may need support", never "weak". Faculty
// items are "waiting for you", never "overdue by you".

const DAY = 86_400_000;
export const SUPPORT_PCT = 40;

const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

/**
 * One lab's numbers.
 * statuses: { [studentId]: { [experimentId]: 'OPEN'|'LOCKED'|'AWAITING_REVIEW'|'COMPLETED'|'REPRACTICE' } }
 * examResults: [{ kind, studentId, mark, outOf, events: {TYPE: n} }]
 */
export function summariseLab({ lab, students, experiments, statuses, keys, vivas, challengeStudentIds, examResults, now = Date.now() }) {
  const cells = students.flatMap(s => experiments.map(e => statuses[s.id]?.[e.id] || 'LOCKED'));
  const count = st => cells.filter(c => c === st).length;
  const waitingVivas = (vivas || []).filter(v => v.summary && !v.mark);
  const exams = ['INTERNAL', 'EXTERNAL'].map(kind => {
    const rows = (examResults || []).filter(r => r.kind === kind);
    if (!rows.length) return null;
    return {
      kind,
      sat: rows.length,
      averagePct: Math.round(rows.reduce((t, r) => t + pct(r.mark, r.outOf), 0) / rows.length),
      flagged: rows.filter(r => Object.values(r.events || {}).some(n => n > 0)).length
    };
  }).filter(Boolean);

  const support = students.map(s => {
    const reasons = [];
    const re = experiments.filter(e => statuses[s.id]?.[e.id] === 'REPRACTICE').length;
    if (re >= 2) reasons.push(`${re} experiments to re-practice`);
    for (const r of (examResults || []).filter(r => r.studentId === s.id && pct(r.mark, r.outOf) < SUPPORT_PCT)) {
      reasons.push(`${r.kind === 'INTERNAL' ? 'internal' : 'external'} exam ${r.mark}/${r.outOf}`);
    }
    return reasons.length ? { id: s.id, name: s.fullName || s.name || '', rollNumber: s.rollNumber || '', reasons } : null;
  }).filter(Boolean);

  return {
    labId: lab.id,
    lab: `${lab.code ? `${lab.code} ` : ''}${lab.name || lab.title || ''}`.trim(),
    facultyId: lab.facultyId || null,
    facultyName: lab.facultyName || '',
    departmentId: lab.departmentId || null,
    students: students.length,
    experiments: experiments.length,
    completed: count('COMPLETED'),
    completionPct: pct(count('COMPLETED'), cells.length),
    repractice: count('REPRACTICE'),
    awaitingReview: count('AWAITING_REVIEW'),
    keysNeedFaculty: (keys || []).filter(k => k.status === 'NEEDS_FACULTY' || k.status === 'FAILED').length,
    vivasWaiting: waitingVivas.length,
    vivasWaitingOver2Days: waitingVivas.filter(v => now - Date.parse(v.finishedAt || 0) > 2 * DAY).length,
    challengeStudents: (challengeStudentIds || []).length,
    exams,
    support
  };
}

/** Totals over several labs (a faculty member's labs, a department, a college). */
export function consolidate(snaps) {
  const sum = k => snaps.reduce((t, s) => t + (s[k] || 0), 0);
  const cells = snaps.reduce((t, s) => t + s.students * s.experiments, 0);
  const examRows = snaps.flatMap(s => s.exams);
  return {
    labs: snaps.length,
    students: sum('students'),
    completionPct: pct(sum('completed'), cells),
    awaitingReview: sum('awaitingReview'),
    repractice: sum('repractice'),
    keysNeedFaculty: sum('keysNeedFaculty'),
    vivasWaiting: sum('vivasWaiting'),
    vivasWaitingOver2Days: sum('vivasWaitingOver2Days'),
    examAveragePct: examRows.length ? Math.round(examRows.reduce((t, e) => t + e.averagePct * e.sat, 0) / examRows.reduce((t, e) => t + e.sat, 0)) : null,
    studentsNeedingSupport: snaps.reduce((t, s) => t + s.support.length, 0)
  };
}

/** Plain, kind notes from the numbers. audience: FACULTY | HOD | MANAGEMENT. */
export function ruleInsights(snaps, audience = 'FACULTY') {
  const out = [];
  const total = consolidate(snaps);
  if (!snaps.length) return [{ level: 'info', text: 'No labs to report on yet.' }];
  if (audience === 'FACULTY') {
    if (total.awaitingReview) out.push({ level: 'action', text: `${total.awaitingReview} submission(s) are waiting for your Completed or Re-practice decision.` });
    if (total.vivasWaiting) out.push({ level: 'action', text: `${total.vivasWaiting} viva mark(s) are ready for you to confirm.` });
    if (total.keysNeedFaculty) out.push({ level: 'action', text: `${total.keysNeedFaculty} experiment(s) need your one-click check on their test cases.` });
  } else {
    for (const s of snaps) {
      const waiting = s.awaitingReview + s.vivasWaitingOver2Days;
      if (waiting) out.push({ level: 'action', text: `${s.lab}${s.facultyName ? ` (${s.facultyName})` : ''}: ${s.awaitingReview} review(s) and ${s.vivasWaitingOver2Days} viva mark(s) older than two days are waiting. A gentle check-in may help.` });
    }
  }
  for (const s of snaps) {
    if (s.students && s.experiments && s.repractice >= Math.max(3, Math.ceil(s.students * 0.2))) {
      out.push({ level: 'watch', text: `${s.lab}: ${s.repractice} re-practice decisions so far. A short recap of the common mistakes in the next session could help.` });
    }
    for (const e of s.exams) {
      if (e.averagePct < 50) out.push({ level: 'watch', text: `${s.lab}: the ${e.kind.toLowerCase()} exam average is ${e.averagePct}%. Extra practice time before the next exam may help.` });
      if (e.flagged) out.push({ level: 'info', text: `${s.lab}: ${e.flagged} of ${e.sat} students had proctoring events in the ${e.kind.toLowerCase()} exam. Worth a look before marks are final.` });
    }
  }
  if (total.studentsNeedingSupport) out.push({ level: 'watch', text: `${total.studentsNeedingSupport} student(s) may need extra support.${audience === 'MANAGEMENT' ? ' Their faculty and HOD can see who they are.' : ' Their names are listed below.'}` });
  if (!out.length) out.push({ level: 'good', text: total.completionPct ? `Everything is on track: ${total.completionPct}% of experiments are completed and nothing is waiting.` : 'Nothing is waiting right now.' });
  return out;
}

const AUDIENCE = {
  FACULTY: 'a faculty member about their own labs',
  HOD: 'the Head of Department about the labs in the department',
  MANAGEMENT: 'college management about all departments'
};

export function insightsPrompt(snaps, audience) {
  const data = snaps.map(({ support, ...s }) => ({ ...s, studentsNeedingSupport: support.length }));
  return [
    { role: 'system', content: 'You write short lab reports for a college. Tone: warm, supportive and plain. Never blame a person. Say "may need support", not "weak". Reply with JSON only.' },
    { role: 'user', content: `Write a lab report for ${AUDIENCE[audience] || AUDIENCE.FACULTY}.
Use only these numbers. Do not invent anything.
${JSON.stringify({ total: consolidate(snaps), labs: data })}

JSON shape: {"summary": "two or three sentences", "recommendations": ["three to five short, practical next steps"]}` }
  ];
}

export function parseInsights(text) {
  try {
    const raw = String(text || '');
    const obj = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
    const summary = String(obj.summary || '').trim().slice(0, 800);
    const recommendations = (Array.isArray(obj.recommendations) ? obj.recommendations : []).map(r => String(r).trim()).filter(Boolean).slice(0, 5).map(r => r.slice(0, 300));
    return summary ? { summary, recommendations } : null;
  } catch {
    return null;
  }
}
