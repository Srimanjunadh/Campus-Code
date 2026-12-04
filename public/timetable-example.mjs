// An example lab timetable for a college week of 8 periods, Monday to Saturday, shown on the
// lab timetable panel so every faculty member can see how to fill in the upload.
//
// The upload has one row per batch and weekly lab slot (batch, day, start, end). A lab slot is
// usually three periods back to back, so its start is the first period's start and its end is
// the last period's end. Lines starting with # are notes and are skipped on upload.

export const PERIODS = [
  { n: 1, start: '09:00', end: '09:50' },
  { n: 2, start: '09:50', end: '10:40' },
  // Short break 10:40 to 10:50.
  { n: 3, start: '10:50', end: '11:40' },
  { n: 4, start: '11:40', end: '12:30' },
  // Lunch 12:30 to 13:20.
  { n: 5, start: '13:20', end: '14:10' },
  { n: 6, start: '14:10', end: '15:00' },
  { n: 7, start: '15:00', end: '15:50' },
  { n: 8, start: '15:50', end: '16:40' }
];

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// The lab blocks a batch can be given: three periods each, never across lunch.
export const LAB_BLOCKS = [
  { periods: [1, 2, 3], label: 'periods 1 to 3' },
  { periods: [5, 6, 7], label: 'periods 5 to 7' },
  { periods: [2, 3, 4], label: 'periods 2 to 4' },
  { periods: [6, 7, 8], label: 'periods 6 to 8' }
];

const period = n => PERIODS.find(p => p.n === n);
const blockTimes = b => ({ start: period(b.periods[0]).start, end: period(b.periods.at(-1)).end });

/**
 * The example CSV for these batch names (the lab's own batches, so it uploads as it is).
 * Each batch gets one lab block a week, spread over Monday to Saturday so no two batches
 * share a block unless there are more batches than blocks in the week.
 */
export function exampleTimetable(batchNames) {
  const names = batchNames?.length ? batchNames : ['CSE-A Batch 1', 'CSE-A Batch 2', 'CSE-B Batch 1', 'CSE-B Batch 2'];
  const lines = [
    '# Example: a week of 8 periods, Monday to Saturday. Change the days and periods to your own.',
    `# Periods: ${PERIODS.map(p => `P${p.n} ${p.start}-${p.end}`).join(', ')}.`,
    '# Break 10:40-10:50, lunch 12:30-13:20. A lab is 3 periods back to back: start of the first, end of the last.',
    '# One row per batch and weekly lab slot. A batch with two labs a week has two rows. No Sundays.',
    'batch,day,start,end'
  ];
  const week = DAYS.flatMap(day => LAB_BLOCKS.slice(0, 2).map(block => ({ day, block })));
  names.forEach((name, i) => {
    const { day, block } = week[i % week.length];
    const t = blockTimes(block);
    lines.push(`${name},${day},${t.start},${t.end}`);
  });
  return lines.join('\n') + '\n';
}

/** The 8 periods as one compact row of boxes, for the help shown next to the upload. */
export function periodStrip(esc = s => s) {
  const box = 'display:grid;gap:2px;padding:4px 8px;border:1px solid rgba(127,127,127,.35);border-radius:6px;text-align:center';
  return `<div style="display:flex;gap:6px;flex-wrap:wrap">${PERIODS.map(p => `<div style="${box}"><b>P${p.n}</b><span>${esc(p.start)}-${esc(p.end)}</span></div>`).join('')}</div>`;
}
