// The lab record (one student's experiments, programs and outcomes) as a printable page,
// saved as a PDF from the browser's print dialog, and the marks sheet download.
import { esc } from './view-helpers.mjs';

const w = () => (typeof window !== 'undefined' ? window : {});
const request = (...a) => w().request(...a);
const toast = (...a) => w().toast(...a);

const STATUS = { COMPLETED: 'Completed', REPRACTICE: 'Re-practice', AWAITING_REVIEW: 'Waiting for faculty', OPEN: 'In progress', LOCKED: 'Not done yet' };

/** The record as a complete, self-contained HTML page. */
export function recordHtml(r) {
  const entries = r.entries.map(e => `
    <section>
      <h2>Experiment ${esc(e.number)}: ${esc(e.title)}</h2>
      <p class="aim"><strong>Aim:</strong> ${esc(e.aim)}</p>
      ${e.program ? `<p class="meta">Program (${esc(e.program.language)}), ${esc(e.program.scorePct)}% of test cases passed, ${esc(new Date(e.program.submittedAt).toLocaleDateString())}</p>
        <pre>${esc(e.program.code)}</pre>` : '<p class="meta">No program yet.</p>'}
      <p class="meta">Result: <strong>${esc(STATUS[e.status] || e.status)}</strong>${e.vivaMark !== null ? ` · Viva: <strong>${esc(e.vivaMark)}/5</strong>` : ''}</p>
    </section>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>Lab record ${esc(r.student.rollNumber)}</title>
<style>
  body{font-family:Georgia,serif;margin:32px;color:#111}
  header{border-bottom:2px solid #111;margin-bottom:16px;padding-bottom:8px}
  h1{font-size:20px;margin:0 0 4px} h2{font-size:15px;margin:18px 0 6px}
  .meta{font-size:12px;color:#444;margin:4px 0} .aim{font-size:13px}
  pre{font-family:Consolas,monospace;font-size:11.5px;background:#f6f6f6;border:1px solid #ddd;padding:8px;white-space:pre-wrap}
  section{page-break-inside:avoid} .noprint{margin-bottom:16px}
  @media print{.noprint{display:none} body{margin:12mm}}
</style></head><body>
<div class="noprint"><button onclick="window.print()">Print or save as PDF</button></div>
<header><h1>Laboratory record: ${esc(r.lab.code)} ${esc(r.lab.name)}</h1>
<div>${esc(r.student.rollNumber)} · ${esc(r.student.name)}</div></header>
${entries}
</body></html>`;
}

/** Open a student's lab record in a new tab, ready to print. Faculty pass the studentId. */
export async function openLabRecord(labId, studentId = null) {
  const tab = w().open('', '_blank');
  try {
    const { record } = await request(`/api/labs/${encodeURIComponent(labId)}/record${studentId ? `?studentId=${encodeURIComponent(studentId)}` : ''}`);
    if (!tab) return toast('Allow pop-ups for this site to open the lab record.', 'error');
    tab.document.open();
    tab.document.write(recordHtml(record));
    tab.document.close();
  } catch (err) {
    if (tab) tab.close();
    toast(err.message, 'error');
  }
}

/** Download the lab marks sheet, under the lab's regulation, as a CSV file. */
export async function downloadMarksSheet(labId) {
  try {
    const { csv, fileName } = await request(`/api/faculty/labs/${encodeURIComponent(labId)}/marks-sheet`);
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: fileName });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (err) { toast(err.message, 'error'); }
}
