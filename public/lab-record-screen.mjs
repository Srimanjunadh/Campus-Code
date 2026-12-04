// The lab record (one student's experiments, programs and outcomes) as a printable page,
// saved as a PDF from the browser's print dialog, and the marks sheet download.
import { esc } from './view-helpers.mjs';

const w = () => (typeof window !== 'undefined' ? window : {});
const request = (...a) => w().request(...a);
const toast = (...a) => w().toast(...a);

const STATUS = { COMPLETED: 'Completed', REPRACTICE: 'Re-practice', AWAITING_REVIEW: 'Waiting for faculty', OPEN: 'In progress', LOCKED: 'Not done yet' };

const LINES_PER_PAGE = 52;

/** dd-mm-yyyy, as written in a record book. */
const dmy = iso => {
  const d = new Date(iso);
  return isNaN(d) ? '' : `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
};

/**
 * The record as a complete, self-contained HTML page laid out like a record book: a cover
 * page with the certificate, an index, and one A4 portrait page (or more, for a long
 * program) per experiment done, headed by its number with the question numbered too.
 */
export function recordHtml(r) {
  const c = r.cover || {};
  const done = r.entries.filter(e => e.inRecord);
  const fac = c.faculty || {};
  const img = (src, cls) => (/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(src || '') ? `<img class="${cls}" src="${src}" alt="">` : '');
  // Page numbers start after the cover and the index. A sheet holds about LINES_PER_PAGE
  // lines; the heading, aim, result and signature take about 18 of them.
  let page = 1;
  const pageOf = new Map();
  for (const e of done) {
    pageOf.set(e, page);
    const lines = 18 + String(e.question || '').split('\n').length + String(e.program.code || '').split('\n').length
      + (e.writeup ? 4 + Math.ceil(e.writeup.description.length / 90) + e.writeup.algorithm.length : 0);
    page += Math.max(1, Math.ceil(lines / LINES_PER_PAGE));
  }
  const line = (label, value) => `<div class="line"><span>${label}</span><b>${esc(value || '')}</b></div>`;
  const cover = `
    <section class="sheet"><div class="frame"><div class="inner cover">
      ${img(c.logo, 'logo')}
      <div class="college">${esc(c.college || '')}</div>
      ${c.department ? `<div>${esc(c.department)}</div>` : ''}
      <div class="title">LABORATORY RECORD</div>
      <div class="lab">${esc([r.lab.code, r.lab.name].filter(Boolean).join(' '))}</div>
      <div class="lines">
        ${line('Name', r.student.name)}
        ${line('Roll No.', r.student.rollNumber)}
        ${line('Class / Section', c.className)}
        ${line('Semester', c.semester)}
        ${line('Academic year', c.academicYear)}
        ${line('Faculty in charge', fac.name)}
        ${line('Faculty ID', fac.employeeId)}
      </div>
      <div class="cert">CERTIFICATE</div>
      <p class="certtext">Certified that this is the bonafide record of practical work done by
        <b>${esc(r.student.name)}</b>${r.student.rollNumber ? `, Roll No. <b>${esc(r.student.rollNumber)}</b>,` : ''}
        in the <b>${esc(r.lab.name)}</b>${c.academicYear ? ` during the academic year <b>${esc(c.academicYear)}</b>` : ''}.</p>
      <p class="certtext">Number of experiments done: <b>${done.length}</b> of ${r.entries.length}</p>
      <div class="signs"><span class="signed">${img(fac.signature, 'sig')}<span class="sigline">Faculty in charge</span></span><span>Head of the Department</span><span>Internal examiner</span><span>External examiner</span></div>
    </div></div></section>`;
  const index = `
    <section class="sheet"><div class="frame"><div class="inner">
      <div class="title small">INDEX</div>
      <table>
        <thead><tr><th>S. No.</th><th>Date</th><th>Name of the experiment</th><th>Page No.</th><th>Marks</th><th>Viva</th><th>Signature</th></tr></thead>
        <tbody>${r.entries.map(e => `<tr>
          <td>${esc(e.number)}</td>
          <td>${e.inRecord ? esc(dmy(e.program.submittedAt)) : ''}</td>
          <td>${esc(e.title)}</td>
          <td>${pageOf.has(e) ? esc(pageOf.get(e)) : ''}</td>
          <td>${e.inRecord ? `${esc(e.evaluationMark)}/${esc(e.evaluationOutOf)}` : ''}</td>
          <td>${e.inRecord && e.vivaMark !== null ? `${esc(e.vivaMark)}/${esc(e.vivaOutOf)}` : ''}</td>
          <td class="sigcell">${e.inRecord && e.status === 'COMPLETED' ? img(fac.signature, 'sig small') : ''}</td></tr>`).join('')}</tbody>
      </table>
    </div></div></section>`;
  const sheets = done.map(e => `
    <section class="sheet"><div class="frame"><div class="inner">
      <div class="head"><span>Date: <b>${esc(dmy(e.program.submittedAt))}</b></span><span>Page No: <b>${esc(pageOf.get(e))}</b></span></div>
      <div class="title small">EXPERIMENT – ${esc(e.number)}</div>
      <p class="question">${esc(e.number)}. ${esc(e.question)}</p>
      ${e.aim && e.aim !== e.question && e.aim !== e.title ? `<p><b>Aim:</b> ${esc(e.aim)}</p>` : ''}
      <p><b>Description:</b></p>
      <p class="indent">${e.writeup ? esc(e.writeup.description) : '<i>Being written. Open the record again in a minute.</i>'}</p>
      <p><b>Algorithm:</b></p>
      ${e.writeup ? `<ol class="algo">${e.writeup.algorithm.map(step => `<li>${esc(step)}</li>`).join('')}</ol>` : '<p class="indent"><i>Being written. Open the record again in a minute.</i></p>'}
      <p><b>Program</b> (${esc(e.program.language)}):</p>
      <pre>${esc(e.program.code)}</pre>
      <table class="marks">
        <tr><th>Execution status</th><td>${Number(e.program.scorePct) === 100 ? 'Executed, all test cases passed' : `Executed, ${esc(e.program.scorePct)}% of test cases passed`}</td></tr>
        <tr><th>Evaluation marks</th><td>${esc(e.evaluationMark)} / ${esc(e.evaluationOutOf)}${e.status === 'COMPLETED' ? '' : ` (${esc(STATUS[e.status] || e.status)})`}</td></tr>
        <tr><th>Viva marks</th><td>${e.vivaMark !== null ? `${esc(e.vivaMark)} / ${esc(e.vivaOutOf)}` : 'No viva for this experiment'}</td></tr>
      </table>
      <div class="foot"><span></span><span class="sign">${e.status === 'COMPLETED' ? img(fac.signature, 'sig') : ''}<span class="sigline">Signature of faculty</span>${fac.name ? `<small>${esc(fac.name)}${fac.employeeId ? `, ${esc(fac.employeeId)}` : ''}</small>` : ''}</span></div>
    </div></div></section>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>Lab record ${esc(r.student.rollNumber)}</title>
<style>
  @page{size:A4 portrait;margin:10mm}
  *{box-sizing:border-box}
  body{font-family:Georgia,'Times New Roman',serif;margin:0;background:#e9e8ef;color:#111}
  .noprint{text-align:center;padding:16px}
  .noprint button{font:600 14px system-ui,sans-serif;padding:10px 18px;border:0;border-radius:8px;background:#7c5ce0;color:#fff;cursor:pointer}
  .sheet{width:210mm;min-height:297mm;margin:0 auto 16px;background:#fff;padding:10mm;box-shadow:0 4px 18px rgba(0,0,0,.12)}
  .frame{border:2px solid #111;padding:3px;-webkit-box-decoration-break:clone;box-decoration-break:clone;min-height:calc(297mm - 20mm)}
  .inner{border:1px solid #111;-webkit-box-decoration-break:clone;box-decoration-break:clone;padding:9mm 10mm;min-height:calc(297mm - 20mm - 10px);display:flex;flex-direction:column;gap:10px;font-size:13.5px;line-height:1.55}
  .inner p{margin:0}
  .cover{align-items:center;text-align:center;gap:14px}
  .logo{max-width:40mm;max-height:30mm;object-fit:contain;margin-top:6mm}
  .college{font-size:20px;font-weight:700;text-transform:uppercase;margin-top:8mm}
  .title{font-size:26px;font-weight:700;letter-spacing:.08em;margin-top:6mm;text-align:center}
  .title.small{font-size:19px;margin-top:0}
  .lab{font-size:17px;font-weight:600}
  .lines{width:100%;display:flex;flex-direction:column;gap:10px;text-align:left;margin-top:6mm}
  .line{display:flex;gap:8px}.line span{width:42mm}.line b{flex:1;border-bottom:1px dotted #111;font-weight:600}
  .cert{font-size:17px;font-weight:700;text-decoration:underline;margin-top:8mm}
  .certtext{text-align:justify;width:100%}
  .signs{margin-top:auto;width:100%;display:grid;grid-template-columns:1fr 1fr;gap:16mm 12mm;font-size:12.5px;padding-top:14mm}
  .signs>span{border-top:1px solid #111;padding-top:4px;align-self:end}.signs>.signed{border-top:0;padding-top:0}
  table{width:100%;border-collapse:collapse;font-size:12.5px}
  th,td{border:1px solid #111;padding:6px;text-align:left;vertical-align:top}
  .head{display:flex;justify-content:space-between;border-bottom:1px solid #111;padding-bottom:6px}
  .question{font-weight:700;white-space:pre-line}
  .indent{margin-left:4mm!important}.algo{margin:0 0 0 4mm;padding-left:6mm}.algo li{margin:1px 0}
  pre{font-family:Consolas,'Courier New',monospace;font-size:11.5px;line-height:1.5;margin:0 0 0 4mm;white-space:pre-wrap}
  .foot{margin-top:auto;display:flex;justify-content:space-between;align-items:flex-end;padding-top:10mm}
  .sign{min-width:55mm;text-align:center;line-height:1.4}
  .sig{max-height:14mm;max-width:50mm;object-fit:contain;display:block;margin:0 auto 2px}.sig.small{max-height:8mm;max-width:20mm}
  .signed,.sign{display:flex;flex-direction:column;justify-content:flex-end}
  .sigline{display:block;border-top:1px solid #111;padding-top:4px}
  .marks th{width:45mm;background:#f4f4f4}
  @media print{body{background:#fff}.noprint{display:none}.sheet{margin:0;padding:0;box-shadow:none;width:auto;min-height:0;page-break-after:always}
    .frame{min-height:calc(297mm - 22mm)}.inner{min-height:calc(297mm - 22mm - 10px)}}
</style></head><body>
<div class="noprint"><button onclick="window.print()">Print or save as PDF</button></div>
${cover}
${index}
${sheets || '<section class="sheet"><div class="frame"><div class="inner"><p>No experiments done yet.</p></div></div></section>'}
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
