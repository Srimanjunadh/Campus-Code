// The lab record and the JNTUK internal marks sheet.
//
// The lab record is what a student would otherwise write by hand in the record book: for
// each experiment, the aim, their own program from the lab session, and the outcome. The
// page is printed or saved as a PDF from the browser.
//
// The marks sheet follows the JNTUK R23 split for a laboratory course (assumed until the
// college confirms its own regulation): 30 internal marks, 15 for day-to-day work and 15 for
// the internal lab exam, and 70 external marks from the external lab exam. Day-to-day work
// is 10 marks for experiments Completed (faculty decision) and 5 for the confirmed viva
// marks. Marks are rounded to whole numbers, halves up.

export const SPLIT = { dayToDay: 15, internalTest: 15, internal: 30, external: 70, total: 100 };
const round = n => Math.floor(n + 0.5);

/** The student's program for an experiment: their latest passing lab-session run, else their latest. */
function programFor(submissions, studentId, experimentId) {
  const mine = (submissions || [])
    .filter(s => s.userId === studentId && s.experimentId === experimentId && (!s.stage || s.stage === 'LAB'))
    .sort((a, b) => String(b.submittedAt).localeCompare(String(a.submittedAt)));
  return mine.find(s => Number(s.scorePct) === 100) || mine[0] || null;
}

/** One student's lab record. `statuses` maps experimentId to its status for this student. */
export function labRecord({ lab, student, experiments, submissions, vivas, statuses }) {
  return {
    lab: { id: lab.id, code: lab.code || '', name: lab.name || lab.title || '' },
    student: { id: student.id, name: student.fullName || student.name || '', rollNumber: student.rollNumber || '' },
    entries: experiments.map(e => {
      const run = programFor(submissions, student.id, e.id);
      const viva = (vivas || []).find(v => v.experimentId === e.id && v.studentId === student.id && v.mark);
      return {
        number: e.number, title: e.title, aim: e.aim || e.title, status: statuses[e.id] || 'LOCKED',
        program: run ? { code: run.sourceCode || '', language: run.language || '', scorePct: run.scorePct, submittedAt: run.submittedAt } : null,
        vivaMark: viva ? viva.mark.value : null
      };
    })
  };
}

/**
 * One row of the marks sheet. `internal` and `external` are an exam result ({ mark, outOf }),
 * 'ABSENT' when the exam was held and the student did not sit it, or null when it has not been held.
 */
export function marksRow({ student, experiments, statuses, vivas, internal, external }) {
  const total = experiments.length;
  const completed = experiments.filter(e => statuses[e.id] === 'COMPLETED').length;
  const vivaSum = experiments.reduce((t, e) => {
    const v = (vivas || []).find(x => x.experimentId === e.id && x.studentId === student.id && x.mark);
    return t + (v ? v.mark.value / v.mark.outOf : 0);
  }, 0);
  const dayToDay = total ? round(10 * completed / total + 5 * vivaSum / total) : 0;
  const scale = (r, outOf) => (r === 'ABSENT' ? 'Absent' : r && r.outOf ? round(outOf * r.mark / r.outOf) : '');
  const internalTest = scale(internal, SPLIT.internalTest);
  const ext = scale(external, SPLIT.external);
  const num = v => (typeof v === 'number' ? v : 0);
  const internalTotal = dayToDay + num(internalTest);
  return {
    rollNumber: student.rollNumber || '', name: student.fullName || student.name || '',
    experimentsCompleted: completed, experiments: total,
    dayToDay, internalTest, internalTotal, external: ext, total: internalTotal + num(ext)
  };
}

const cell = v => {
  const s = v === null || v === undefined ? '' : String(v);
  // Spreadsheet formula injection: a cell starting with = + - @ is shown as text.
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export function marksCsv(rows, { lab }) {
  const head = ['Roll No', 'Name', 'Experiments completed', `Day-to-day (${SPLIT.dayToDay})`, `Internal lab exam (${SPLIT.internalTest})`, `Internal total (${SPLIT.internal})`, `External lab exam (${SPLIT.external})`, `Total (${SPLIT.total})`];
  const lines = [
    [`${lab.code || ''} ${lab.name || ''}`.trim(), 'JNTUK R23 laboratory marks'].map(cell).join(','),
    head.map(cell).join(','),
    ...rows.map(r => [r.rollNumber, r.name, `${r.experimentsCompleted}/${r.experiments}`, r.dayToDay, r.internalTest, r.internalTotal, r.external, r.total].map(cell).join(','))
  ];
  return lines.join('\r\n') + '\r\n';
}
