// The lab record (one student's experiments, programs and outcomes) as a printable page,
// saved as a PDF from the browser's print dialog, and the marks sheet download.
import { esc } from './view-helpers.mjs';

const w = () => (typeof window !== 'undefined' ? window : {});
const request = (...a) => w().request(...a);
const toast = (...a) => w().toast(...a);

const STATUS = { COMPLETED: 'Completed', REPRACTICE: 'Re-practice', AWAITING_REVIEW: 'Waiting for faculty', OPEN: 'In progress', LOCKED: 'Not done yet' };

const LINES_PER_PAGE = 50;
const IMAGE = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+=*$/;

/** A date as the record book's three boxes: dd, mm, yy. */
const dateBoxes = iso => {
  const d = new Date(iso);
  const parts = isNaN(d) ? ['', '', ''] : [String(d.getDate()).padStart(2, '0'), String(d.getMonth() + 1).padStart(2, '0'), String(d.getFullYear()).slice(2)];
  return `<span class="boxes">${parts.map(p => `<span class="box sm">${esc(p)}</span>`).join('')}</span>`;
};
const dmy = iso => {
  const d = new Date(iso);
  return isNaN(d) ? '' : `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
};

/**
 * The Aim line: the syllabus's own aim when it has one, else the one the AI wrote with the
 * write-up, else one made from the question ("Write a C program to reverse..." becomes
 * "To reverse...").
 */
function aimOf(e) {
  const own = String(e.aim || '').trim();
  if (own && own !== e.title && own !== e.question) return own;
  if (e.writeup?.aim) return e.writeup.aim;
  const q = String(e.question || e.title || '').split('\n')[0].trim().replace(/\.$/, '');
  const m = /^(?:write|develop|implement|design|create)\b.*?\bto\s+(.+)$/i.exec(q);
  return m ? `To ${m[1]}.` : `To ${q.charAt(0).toLowerCase()}${q.slice(1)}.`;
}

/**
 * The record as a complete, self-contained HTML page laid out like the college's own record
 * book: every A4 portrait page has Register No., Experiment No. and Date boxes at the top,
 * a double-ruled frame, and the college logo and name, the department and the page number at
 * the foot. A cover page and an index come first; each experiment done then gets a page (or
 * more, for a long program) with the "Laboratory continuous evaluation" box in its corner.
 */
export function recordHtml(r) {
  const c = r.cover || {};
  const fac = c.faculty || {};
  const done = r.entries.filter(e => e.inRecord);
  const img = (src, cls) => (IMAGE.test(src || '') ? `<img class="${cls}" src="${src}" alt="">` : '');
  const dept = String(c.department || '').replace(/^\s*department\s+of\s+/i, '');

  // Page numbers count the experiment pages. A page holds about LINES_PER_PAGE lines.
  let page = 1;
  const pageOf = new Map();
  for (const e of done) {
    pageOf.set(e, page);
    const lines = 18 + String(e.question || '').split('\n').length + String(e.program.code || '').split('\n').length
      + (e.program.outputs || []).reduce((t, o) => t + 3 + String(o.input || '').split('\n').length + String(o.output || '').split('\n').length, 0)
      + (e.writeup ? 4 + Math.ceil(e.writeup.description.length / 90) + e.writeup.algorithm.length : 0);
    page += Math.max(1, Math.ceil(lines / LINES_PER_PAGE));
  }

  const sheet = ({ expNo = '', date = '', pageNo = '', body }) => `
    <section class="sheet">
      <div class="top">
        <span>Register No. : <span class="box wide">${esc(r.student.rollNumber)}</span></span>
        <span>Experiment No. : <span class="box">${esc(expNo)}</span></span>
        <span>Date : ${date ? dateBoxes(date) : dateBoxes('')}</span>
      </div>
      <div class="frame"><div class="inner">${body}</div></div>
      <div class="bottom">
        <span class="college">${img(c.logo, 'logo')}<b>${esc(c.college || '')}</b></span>
        <span class="dept">Department of<br><b>${esc(dept.toUpperCase())}</b></span>
        <span class="pageno">Page No. <span class="box">${esc(pageNo)}</span></span>
      </div>
    </section>`;

  const line = (label, value) => `<div class="line"><span>${label}</span><b>${esc(value || '')}</b></div>`;
  const cover = sheet({ body: `
    <div class="cover">
      ${img(c.logo, 'coverlogo')}
      <div class="ctitle">${esc(c.college || '')}</div>
      ${dept ? `<div>Department of ${esc(dept)}</div>` : ''}
      <div class="rtitle">LABORATORY RECORD</div>
      <div class="lab">${esc([r.lab.code, r.lab.name].filter(Boolean).join(' '))}</div>
      <div class="lines">
        ${line('Name', r.student.name)}
        ${line('Register No.', r.student.rollNumber)}
        ${line('Class / Section', c.className)}
        ${line('Semester', c.semester)}
        ${line('Academic year', c.academicYear)}
        ${line('Faculty in charge', fac.name)}
        ${line('Faculty ID', fac.employeeId)}
      </div>
      <div class="cert">CERTIFICATE</div>
      <p class="certtext">Certified that this is the bonafide record of practical work done by
        <b>${esc(r.student.name)}</b>${r.student.rollNumber ? `, Register No. <b>${esc(r.student.rollNumber)}</b>,` : ''}
        in the <b>${esc(r.lab.name)}</b>${c.academicYear ? ` during the academic year <b>${esc(c.academicYear)}</b>` : ''}.
        Number of experiments done: <b>${done.length}</b> of ${r.entries.length}.</p>
      <div class="signs">
        <span class="signed">${img(fac.signature, 'sig')}<span class="sigline">Faculty in charge</span></span>
        <span class="signed"><span class="sigline">Head of the Department</span></span>
        <span class="signed"><span class="sigline">Internal examiner</span></span>
        <span class="signed"><span class="sigline">External examiner</span></span>
      </div>
    </div>` });

  const total = e => (e.evaluation.every(x => x.scored !== null) ? e.evaluation.reduce((t, x) => t + x.scored, 0) : '');
  const index = sheet({ body: `
    <div class="ititle">INDEX</div>
    <table class="index">
      <thead><tr><th>S.No.</th><th>Date</th><th>Name of the Experiment</th><th>Page No.</th><th>Marks (20)</th><th>Faculty Signature</th></tr></thead>
      <tbody>${r.entries.map(e => `<tr>
        <td>${esc(e.number)}</td>
        <td>${e.inRecord ? esc(dmy(e.program.submittedAt)) : ''}</td>
        <td>${esc(e.title)}</td>
        <td>${pageOf.has(e) ? esc(pageOf.get(e)) : ''}</td>
        <td>${e.inRecord ? esc(total(e)) : ''}</td>
        <td>${e.inRecord && e.status === 'COMPLETED' ? img(fac.signature, 'sig small') : ''}</td></tr>`).join('')}</tbody>
    </table>` });

  const evalBox = e => `
    <table class="eval">
      <tr><th colspan="4" class="evhead">LABORATORY CONTINUOUS EVALUATION</th></tr>
      <tr><th>S.No.</th><th>PROGRAM</th><th class="n">Max.Marks</th><th class="n">Marks Scored</th></tr>
      ${e.evaluation.map((x, i) => `<tr><td>${i + 1}.</td><td>${esc(x.label)}</td><td class="n">${esc(x.max)}</td><td class="n">${x.scored === null ? '' : esc(x.scored)}</td></tr>`).join('')}
      <tr><td></td><td><b>TOTAL</b></td><td class="n"><b>${esc(e.evaluation.reduce((t, x) => t + x.max, 0))}</b></td><td class="n"><b>${esc(total(e))}</b></td></tr>
      <tr><td colspan="4" class="sigcell">${e.status === 'COMPLETED' ? `${img(fac.signature, 'sig')}<small>${esc(dmy(e.program.submittedAt))}</small>` : ''}<span>Faculty Signature with Date</span></td></tr>
    </table>`;

  const sheets = done.map(e => sheet({ expNo: e.number, date: e.program.submittedAt, pageNo: pageOf.get(e), body: `
    ${evalBox(e)}
    <p class="question"><b>${esc(e.number)}. ${esc(e.question)}</b></p>
    <p class="h">Aim:</p>
    <p class="indent">${esc(aimOf(e))}</p>
    <p class="h">Description:</p>
    <p class="indent">${e.writeup ? esc(e.writeup.description) : '<i>Being written. Open the record again in a minute.</i>'}</p>
    <p class="h">Algorithm:</p>
    ${e.writeup ? `<ol class="algo">${e.writeup.algorithm.map(step => `<li>${esc(step)}</li>`).join('')}</ol>` : '<p class="indent"><i>Being written. Open the record again in a minute.</i></p>'}
    <p class="h clear">Program (${esc(e.program.language)}):</p>
    <pre>${esc(e.program.code)}</pre>
    <p class="h">Result:</p>
    <p class="indent">${Number(e.program.scorePct) === 100 ? 'The program was executed successfully and all test cases passed.' : `The program was executed and ${esc(e.program.scorePct)}% of test cases passed.`}
      Status: <b>${esc(STATUS[e.status] || e.status)}</b>.</p>
    <p class="h">Output:</p>
    ${(e.program.outputs || []).length ? e.program.outputs.map((o, i) => `<div class="out">
      ${e.program.outputs.length > 1 ? `<div class="outh">Test case ${i + 1}</div>` : ''}
      ${String(o.input || '').trim() ? `<div class="outl">Input:</div><pre>${esc(o.input)}</pre>` : ''}
      <div class="outl">Output:</div><pre>${esc(o.output)}</pre></div>`).join('') : '<p class="indent"><i>The output was not saved for this run.</i></p>'}` })).join('');

  return `<!doctype html><html><head><meta charset="utf-8"><title>Lab record ${esc(r.student.rollNumber)}</title>
<style>
  @page{size:A4 portrait;margin:8mm}
  *{box-sizing:border-box}
  body{font-family:Arial,Helvetica,sans-serif;margin:0;background:#e9e8ef;color:#111;font-size:13px}
  .noprint{text-align:center;padding:16px}
  .noprint button{font:600 14px system-ui,sans-serif;padding:10px 18px;border:0;border-radius:8px;background:#7c5ce0;color:#fff;cursor:pointer}
  .sheet{width:210mm;min-height:297mm;margin:0 auto 16px;background:#fff;padding:8mm 9mm;display:flex;flex-direction:column;gap:3mm;box-shadow:0 4px 18px rgba(0,0,0,.12)}
  .top{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:4mm;font-size:13px;color:#222;padding:0 0.5mm}
  .top>span{display:flex;align-items:center;gap:2mm;white-space:nowrap}.top>span:nth-child(2){justify-content:center}.top>span:last-child{justify-content:flex-end}
  .box{display:inline-flex;align-items:center;justify-content:center;width:22mm;height:8mm;border:1px solid #333;font-size:13px;font-weight:600;box-sizing:border-box}
  .box.wide{width:52mm}.boxes{display:inline-flex}.box.sm{width:9mm}.boxes .box.sm+.box.sm{border-left:0}
  .frame{flex:1;border:2px solid #222;padding:2px;display:flex;-webkit-box-decoration-break:clone;box-decoration-break:clone}
  .inner{flex:1;border:1px solid #222;padding:5mm 6mm;line-height:1.5;-webkit-box-decoration-break:clone;box-decoration-break:clone}
  .inner p{margin:0 0 2mm}
  .bottom{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:6mm;font-size:12px;color:#222;padding:0 0.5mm}
  .college{display:flex;align-items:center;gap:3mm;font-size:15px;min-height:13mm}.logo{height:13mm;max-width:30mm;object-fit:contain}
  .dept{line-height:1.35;font-size:12.5px}.dept b{font-size:14px;letter-spacing:.01em}
  .pageno{display:flex;align-items:center;justify-content:flex-end;gap:2mm;font-size:13px}
  .eval{float:right;width:78mm;margin:0 0 4mm 5mm;border-collapse:collapse;font-size:11.5px}
  .eval th,.eval td{border:1px solid #222;padding:1.2mm 1.5mm;text-align:left}
  .eval .evhead{text-align:center;font-size:12px;letter-spacing:.02em}.eval .n{text-align:center;width:17mm}
  .sigcell{height:17mm;vertical-align:bottom;text-align:right!important;font-size:10.5px}
  .sigcell span{display:block}.sigcell small{display:block}
  .sig{max-height:11mm;max-width:40mm;object-fit:contain;display:block;margin-left:auto}.sig.small{max-height:7mm;max-width:22mm;margin:0 auto}
  .question{font-size:13.5px;white-space:pre-line}
  .h{font-weight:700;margin-top:3mm!important}.clear{clear:both}
  .out{margin:0 0 2mm 5mm}.outh{font-weight:600;margin-top:1mm}.outl{font-size:12px;color:#333}.out pre{margin-left:3mm}
  .indent{margin-left:5mm!important}.algo{margin:0 0 2mm 5mm;padding-left:6mm}.algo li{margin:1px 0}
  pre{font-family:Consolas,'Courier New',monospace;font-size:11.5px;line-height:1.45;margin:0 0 2mm 5mm;white-space:pre-wrap}
  .cover{display:flex;flex-direction:column;align-items:center;text-align:center;gap:3.5mm;height:100%}
  .coverlogo{max-height:28mm;max-width:50mm;object-fit:contain;margin-top:4mm}
  .ctitle{font-size:20px;font-weight:700;text-transform:uppercase}
  .rtitle{font-size:24px;font-weight:700;letter-spacing:.08em;margin-top:6mm}
  .lab{font-size:16px;font-weight:600}
  .lines{width:100%;display:flex;flex-direction:column;gap:3mm;text-align:left;margin-top:5mm}
  .line{display:flex;gap:2mm}.line span{width:42mm}.line b{flex:1;border-bottom:1px dotted #111}
  .cert{font-size:16px;font-weight:700;text-decoration:underline;margin-top:6mm}
  .certtext{text-align:justify;width:100%}
  .signs{margin-top:auto;width:100%;display:grid;grid-template-columns:1fr 1fr;gap:12mm 12mm;padding-top:10mm;font-size:12px}
  .signed{display:flex;flex-direction:column;justify-content:flex-end}.signed .sig{margin:0 auto 1mm}
  .sigline{display:block;border-top:1px solid #111;padding-top:1mm}
  .ititle{text-align:center;font-size:18px;font-weight:700;letter-spacing:.1em;margin-bottom:4mm}
  table.index{width:100%;border-collapse:collapse;font-size:12px}
  table.index th,table.index td{border:1px solid #222;padding:2mm;text-align:left;vertical-align:middle}
  @media print{body{background:#fff}.noprint{display:none}.sheet{margin:0;box-shadow:none;width:auto;min-height:calc(297mm - 16mm);padding:0;page-break-after:always}}
</style></head><body>
<div class="noprint"><button onclick="window.print()">Print or save as PDF</button></div>
${cover}
${index}
${sheets}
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
