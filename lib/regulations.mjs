// Academic regulations: how a university splits and grades the marks of a laboratory course.
//
// SmartCompile is offered to JNTUK colleges and to deemed and private universities, and each
// one has its own rules. So nothing about marks is fixed in code: a lab follows a regulation,
// and a university can add its own. JNTUK R20 and R23 come built in as presets and cannot be
// changed; a university copies one and edits the copy.
//
// The preset figures are taken from the JNTUK regulation summaries as we understand them.
// The college should check them against its own copy of the regulation before relying on them.

const GRADES_10_POINT = [
  { grade: 'S', min: 90, points: 10 }, { grade: 'A', min: 80, points: 9 }, { grade: 'B', min: 70, points: 8 },
  { grade: 'C', min: 60, points: 7 }, { grade: 'D', min: 50, points: 6 }, { grade: 'E', min: 40, points: 5 },
  { grade: 'F', min: 0, points: 0 }
];

export const PRESETS = [
  {
    id: 'jntuk-r23', preset: true, name: 'JNTUK R23', university: 'JNTUK Kakinada',
    lab: {
      internal: 30, external: 70,
      dayToDay: { experiments: 10, viva: 5, record: 0 }, internalExam: 15,
      internalExams: 1, internalCombine: 'LATEST',
      pass: { externalMinPct: 35, totalMinPct: 40 }
    },
    grades: GRADES_10_POINT
  },
  {
    id: 'jntuk-r20', preset: true, name: 'JNTUK R20', university: 'JNTUK Kakinada',
    lab: {
      internal: 15, external: 35,
      dayToDay: { experiments: 10, viva: 0, record: 0 }, internalExam: 5,
      internalExams: 1, internalCombine: 'LATEST',
      pass: { externalMinPct: 35, totalMinPct: 40 }
    },
    grades: GRADES_10_POINT
  }
];

export const DEFAULT_REGULATION_ID = 'jntuk-r23';
export const COMBINE_RULES = ['LATEST', 'BEST', 'AVERAGE'];

const whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;

/**
 * A regulation as sent by a person, checked and cleaned. Returns { regulation } or { error },
 * with the error in words a head of department can act on.
 */
export function cleanRegulation(body) {
  const b = body || {};
  const name = String(b.name || '').trim().slice(0, 80);
  if (!name) return { error: 'Give the regulation a name, for example "R23".' };
  const l = b.lab || {};
  const d = l.dayToDay || {};
  const n = v => (v === '' || v === null || v === undefined ? NaN : Number(v));
  const lab = {
    internal: n(l.internal), external: n(l.external),
    dayToDay: { experiments: n(d.experiments), viva: n(d.viva), record: n(d.record) },
    internalExam: n(l.internalExam),
    internalExams: n(l.internalExams), internalCombine: String(l.internalCombine || 'LATEST'),
    pass: { externalMinPct: n(l.pass?.externalMinPct), totalMinPct: n(l.pass?.totalMinPct) }
  };
  const parts = [lab.internal, lab.external, lab.dayToDay.experiments, lab.dayToDay.viva, lab.dayToDay.record, lab.internalExam];
  if (!parts.every(v => whole(v, 0, 200))) return { error: 'Marks must be whole numbers from 0 to 200.' };
  if (lab.internal + lab.external <= 0) return { error: 'The course must carry some marks.' };
  const split = lab.dayToDay.experiments + lab.dayToDay.viva + lab.dayToDay.record + lab.internalExam;
  if (split !== lab.internal) return { error: `Experiments, viva, record and internal exam add up to ${split}, but internal marks are ${lab.internal}.` };
  if (!whole(lab.internalExams, 1, 5)) return { error: 'Internal exams must be from 1 to 5.' };
  if (!COMBINE_RULES.includes(lab.internalCombine)) return { error: 'Choose how internal exams are combined: latest, best or average.' };
  if (![lab.pass.externalMinPct, lab.pass.totalMinPct].every(v => Number.isFinite(v) && v >= 0 && v <= 100)) return { error: 'Pass marks are percentages from 0 to 100.' };

  const grades = (Array.isArray(b.grades) ? b.grades : []).map(g => ({ grade: String(g.grade || '').trim().slice(0, 4), min: n(g.min), points: n(g.points) }));
  if (!grades.length || grades.length > 15) return { error: 'Give from 1 to 15 grades.' };
  if (!grades.every(g => g.grade && Number.isFinite(g.min) && g.min >= 0 && g.min <= 100 && Number.isFinite(g.points) && g.points >= 0 && g.points <= 100)) return { error: 'Each grade needs a letter, a lowest percentage from 0 to 100, and grade points.' };
  grades.sort((x, y) => y.min - x.min);
  if (new Set(grades.map(g => g.min)).size !== grades.length) return { error: 'Two grades start at the same percentage.' };
  if (grades[grades.length - 1].min !== 0) return { error: 'The lowest grade must start at 0%.' };

  return { regulation: { name, university: String(b.university || '').trim().slice(0, 120), lab, grades } };
}

/** The grade for a percentage: the first grade whose lowest percentage it reaches. */
export function gradeFor(reg, pct) {
  return reg.grades.find(g => pct >= g.min) || reg.grades[reg.grades.length - 1];
}

/**
 * Several internal exam results combined by the regulation's rule. Each result is
 * { mark, outOf } or 'ABSENT', oldest first. Absent counts as 0 in an average.
 */
export function combineInternal(reg, results) {
  const held = (results || []).filter(Boolean);
  if (!held.length) return null;
  const sat = held.filter(r => r !== 'ABSENT');
  if (!sat.length) return 'ABSENT';
  const share = r => (r === 'ABSENT' || !r.outOf ? 0 : r.mark / r.outOf);
  const rule = reg.lab.internalCombine;
  if (rule === 'BEST') return sat.reduce((a, r) => (share(r) > share(a) ? r : a));
  if (rule === 'AVERAGE') return { mark: held.reduce((t, r) => t + share(r), 0) / held.length, outOf: 1 };
  return held[held.length - 1];
}
