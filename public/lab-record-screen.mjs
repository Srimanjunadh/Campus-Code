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

  // The cover is the record book's certificate page: an ornamented double border, the college
  // at the top and a fill-in sentence whose blanks are filled from the student's details.
  const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  const semNo = (() => {
    const t = String(c.semester || '');
    const n = t.match(/\d+/);
    if (n) return Number(n[0]);
    const rm = t.toUpperCase().match(/\b(VIII|VII|VI|IV|V|III|II|I|IX|X)\b/);
    return rm ? ROMAN.indexOf(rm[1]) : 0;
  })();
  const fill = (v, w = 30) => `<span class="fill" style="min-width:${w}mm">${esc(v || '')}</span>`;
  const [fromYear, toYear] = String(c.academicYear || '').split(/\s*[-–/]\s*/);
  const corner = pos => `<span class="orn ${pos}"></span>`;
  const cover = `
    <section class="sheet certsheet">
      <div class="cframe">${corner('tl')}${corner('tr')}${corner('bl')}${corner('br')}<div class="cinner">
        <div class="chead">${img(c.logo, 'coverlogo')}<div class="ctitle">${esc(c.college || '')}</div>${img(c.badges, 'badges')}</div>
        ${dept ? `<div class="cdept">Department of<br><b>${esc(dept.toUpperCase())}</b></div>` : ''}
        <div class="cert">CERTIFICATE</div>
        <p class="certtext">This is to certify that Mr./Ms. ${fill(r.student.name, 60)} bearing Regd. No. ${fill(r.student.rollNumber, 45)}
          is a student of ${fill(semNo ? ROMAN[Math.ceil(semNo / 2)] : '', 12)} B.Tech./M.Tech. ${fill(semNo ? ROMAN[2 - (semNo % 2)] : '', 12)} Semester
          has successfully completed ${fill(String(done.length), 12)} experiments in ${fill(String(r.lab.name || '').replace(/\s*(lab|laboratory)\s*$/i, ''), 55)} Lab
          during the academic Year ${fill(fromYear, 14)} - ${fill(toYear, 14)}.</p>
        <div class="csign">${img(fac.signature, 'sig')}<span class="sigline">Faculty Incharge</span>
          ${fac.name ? `<small>${esc(fac.name)}${fac.employeeId ? ` (${esc(fac.employeeId)})` : ''}</small>` : ''}</div>
      </div></div>
    </section>`;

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
  .certsheet{justify-content:center}
  .cframe{flex:1;position:relative;border:3px double #222;padding:3mm;display:flex}
  .cinner{flex:1;border:1px solid #222;padding:12mm 14mm;display:flex;flex-direction:column;align-items:center;text-align:center}
  .orn{position:absolute;z-index:1;width:12mm;height:12mm;border:2px solid #222}
  .orn::after{content:'';position:absolute;inset:2mm;border:1px solid #222;transform:rotate(45deg)}
  .orn.tl{top:-1.5mm;left:-1.5mm;border-width:2px 0 0 2px}.orn.tr{top:-1.5mm;right:-1.5mm;border-width:2px 2px 0 0}
  .orn.bl{bottom:-1.5mm;left:-1.5mm;border-width:0 0 2px 2px}.orn.br{bottom:-1.5mm;right:-1.5mm;border-width:0 2px 2px 0}
  .chead{display:flex;flex-direction:column;align-items:center;gap:3mm}
  .coverlogo{max-height:30mm;max-width:60mm;object-fit:contain}
  .badges{max-height:16mm;max-width:150mm;object-fit:contain}
  .ctitle{font-size:24px;font-weight:700;text-transform:uppercase;letter-spacing:.02em}
  .cdept{margin-top:14mm;font-size:16px;line-height:1.5}.cdept b{font-size:19px}
  .cert{font-family:Georgia,'Times New Roman',serif;font-size:40px;font-weight:700;letter-spacing:.12em;margin-top:16mm}
  .certtext{text-align:left;font-size:16px;line-height:2.6;margin-top:12mm!important;width:100%}
  .fill{display:inline-block;border-bottom:1px dotted #111;text-align:center;font-weight:700;line-height:1.3;padding:0 1mm}
  .csign{margin-top:auto;align-self:flex-end;display:flex;flex-direction:column;align-items:center;min-width:55mm;font-size:14px;font-weight:700}
  .csign .sig{margin:0 auto 1mm}.csign small{font-weight:400;font-size:12px;margin-top:1mm}
  .sigline{display:block;border-top:1px solid #111;padding-top:1mm;width:100%;text-align:center}
  .ititle{text-align:center;font-size:18px;font-weight:700;letter-spacing:.1em;margin-bottom:4mm}
  table.index{width:100%;border-collapse:collapse;font-size:12px}
  table.index th,table.index td{border:1px solid #222;padding:2mm;text-align:left;vertical-align:middle}
  @media print{body{background:#fff}.noprint{display:none}.sheet{margin:0;box-shadow:none;width:auto;min-height:calc(297mm - 16mm);padding:0;page-break-after:always}.certsheet{height:calc(297mm - 16mm);min-height:0;overflow:hidden;padding:2mm}}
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
