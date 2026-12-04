// The lab record and the JNTUK internal marks sheet.
//
// The lab record is what a student would otherwise write by hand in the record book: for
// each experiment, the aim, their own program from the lab session, and the outcome. The
// page is printed or saved as a PDF from the browser.
//
// The marks sheet follows the lab's regulation (lib/regulations.mjs), JNTUK R23 unless the
// university chose another. Day-to-day work is made of experiments Completed (faculty
// decision), the confirmed viva marks, and the record: experiments with a program from the
// lab session in the record. Marks are rounded to whole numbers, halves up.

import { PRESETS, gradeFor } from './regulations.mjs';

const R23 = PRESETS.find(r => r.id === 'jntuk-r23');
const round = n => Math.floor(n + 0.5);

/** The student's program for an experiment: their latest passing lab-session run, else their latest. */
function programFor(submissions, studentId, experimentId) {
  const mine = (submissions || [])
    .filter(s => s.userId === studentId && s.experimentId === experimentId && (!s.stage || s.stage === 'LAB'))
    .sort((a, b) => String(b.submittedAt).localeCompare(String(a.submittedAt)));
  return mine.find(s => Number(s.scorePct) === 100) || mine[0] || null;
}

/**
 * One student's lab record. `statuses` maps experimentId to its status for this student.
 * `cover` holds what the cover page prints: college name and logo, department, class,
 * semester, academic year, and the lab's faculty member (name, ID and signature); any of
 * them may be missing.
 *
 * An experiment goes into the record once its viva is over (or faculty marked it Completed,
 * for an experiment with no viva), and the record opens to the student with the first one.
 */
export function labRecord({ lab, student, experiments, submissions, vivas, statuses, cover = {} }) {
  const entries = experiments.map(e => {
    const run = programFor(submissions, student.id, e.id);
    const viva = (vivas || []).find(v => v.experimentId === e.id && v.studentId === student.id && v.mark);
    const status = statuses[e.id] || 'LOCKED';
    const vivaMark = viva ? viva.mark.value : null;
    // The "Laboratory continuous evaluation" box of a record book page: four parts out of 5.
    // Testing comes from the test cases passed and Viva from the viva; Preparedness and
    // Coding are left for faculty to fill in (null) until there is a rule for them.
    const half = n => Math.round(n * 2) / 2;
    const evaluation = [
      { label: 'Preparedness', max: 5, scored: null },
      { label: 'Coding', max: 5, scored: null },
      { label: 'Testing', max: 5, scored: run ? half(5 * Number(run.scorePct || 0) / 100) : null },
      { label: 'Viva', max: 5, scored: viva && viva.mark.outOf ? half(5 * viva.mark.value / viva.mark.outOf) : null }
    ];
    return {
      number: e.number, title: e.title, question: e.statement || e.title, aim: e.aim || e.title, status,
      program: run ? { id: run.id || null, code: run.sourceCode || '', language: run.language || '', scorePct: run.scorePct, submittedAt: run.submittedAt } : null,
      writeup: null,
      vivaMark, vivaOutOf: viva ? viva.mark.outOf : null,
      evaluation,
      inRecord: Boolean(run && (vivaMark !== null || status === 'COMPLETED'))
    };
  });
  const f = cover.faculty || {};
  return {
    lab: { id: lab.id, code: lab.code || '', name: lab.name || lab.title || '' },
    student: { id: student.id, name: student.fullName || student.name || '', rollNumber: student.rollNumber || '' },
    cover: {
      college: cover.college || '', logo: cover.logo || null, department: cover.department || '', className: cover.className || '',
      semester: cover.semester || '', academicYear: cover.academicYear || '',
      faculty: { name: f.name || '', employeeId: f.employeeId || '', signature: f.signature || null }
    },
    ready: entries.some(e => e.inRecord),
    entries
  };
}

/**
 * One row of the marks sheet. `internal` and `external` are an exam result ({ mark, outOf }),
 * 'ABSENT' when the exam was held and the student did not sit it, or null when it has not been held.
 */
export function marksRow({ student, experiments, statuses, vivas, submissions, internal, external, reg = R23 }) {
  const { lab } = reg;
  const total = experiments.length;
  const completed = experiments.filter(e => statuses[e.id] === 'COMPLETED').length;
  const vivaSum = experiments.reduce((t, e) => {
    const v = (vivas || []).find(x => x.experimentId === e.id && x.studentId === student.id && x.mark);
    return t + (v ? v.mark.value / v.mark.outOf : 0);
  }, 0);
  const recorded = experiments.filter(e => programFor(submissions, student.id, e.id)).length;
  const d = lab.dayToDay;
  const dayToDay = total ? round((d.experiments * completed + d.viva * vivaSum + d.record * recorded) / total) : 0;
  const scale = (r, outOf) => (r === 'ABSENT' ? 'Absent' : r && r.outOf ? round(outOf * r.mark / r.outOf) : '');
  const internalTest = scale(internal, lab.internalExam);
  const ext = scale(external, lab.external);
  const num = v => (typeof v === 'number' ? v : 0);
  const internalTotal = dayToDay + num(internalTest);
  const sum = internalTotal + num(ext);
  // A result and a grade only once the external exam has been held.
  let result = '', grade = '';
  if (external !== null && external !== undefined) {
    const outOf = lab.internal + lab.external;
    const pct = outOf ? 100 * sum / outOf : 0;
    const passed = ext !== 'Absent' && num(ext) >= lab.external * lab.pass.externalMinPct / 100 && pct >= lab.pass.totalMinPct;
    result = ext === 'Absent' ? 'Absent' : passed ? 'Pass' : 'Fail';
    grade = passed ? gradeFor(reg, pct).grade : reg.grades[reg.grades.length - 1].grade;
  }
  return {
    rollNumber: student.rollNumber || '', name: student.fullName || student.name || '',
    experimentsCompleted: completed, experiments: total,
    dayToDay, internalTest, internalTotal, external: ext, total: sum, result, grade
  };
}

const cell = v => {
  const s = v === null || v === undefined ? '' : String(v);
  // Spreadsheet formula injection: a cell starting with = + - @ is shown as text.
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export function marksCsv(rows, { lab, reg = R23 }) {
  const m = reg.lab;
  const dayToDay = m.dayToDay.experiments + m.dayToDay.viva + m.dayToDay.record;
  const head = ['Roll No', 'Name', 'Experiments completed', `Day-to-day (${dayToDay})`, `Internal lab exam (${m.internalExam})`, `Internal total (${m.internal})`, `External lab exam (${m.external})`, `Total (${m.internal + m.external})`, 'Result', 'Grade'];
  const lines = [
    [`${lab.code || ''} ${lab.name || ''}`.trim(), `${reg.name} laboratory marks`].map(cell).join(','),
    head.map(cell).join(','),
    ...rows.map(r => [r.rollNumber, r.name, `${r.experimentsCompleted}/${r.experiments}`, r.dayToDay, r.internalTest, r.internalTotal, r.external, r.total, r.result, r.grade].map(cell).join(','))
  ];
  return lines.join('\r\n') + '\r\n';
}
