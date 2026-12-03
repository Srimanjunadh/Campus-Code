// Lab dashboard for faculty (their labs), the HOD (the department) and management (the
// college): progress numbers, plain notes on what needs attention, and an AI-written report.
import { esc } from './view-helpers.mjs';

const w = () => (typeof window !== 'undefined' ? window : {});
const request = (...a) => w().request(...a);
const toast = (...a) => w().toast(...a);
const $ = s => document.querySelector(s);

const when = t => new Date(t).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const TITLE = { FACULTY: 'My lab insights', HOD: 'Department lab dashboard', MANAGEMENT: 'College lab dashboard' };
const SUB = {
  FACULTY: 'How your labs are going, what is waiting for you, and which students may need a little extra help.',
  HOD: 'Every lab in your department: progress, what is waiting for faculty, exam results and students who may need support.',
  MANAGEMENT: 'All departments at a glance: lab progress, exam results and where support is needed.'
};
const LEVEL = { action: 'blue', watch: 'orange', info: '', good: 'green' };

const tile = (label, value) => `<div class="panel" style="padding:12px 14px;display:grid;gap:2px"><small style="color:var(--muted)">${esc(label)}</small><strong style="font-size:22px">${esc(value)}</strong></div>`;

function groupTable(title, rows) {
  if (!rows.length) return '';
  return `<div class="panel" style="display:grid;gap:10px"><div class="panel-title">${esc(title)}</div>
    <div style="overflow-x:auto"><table class="table" style="width:100%"><thead><tr><th>Name</th><th>Labs</th><th>Students</th><th>Completed</th><th>Waiting reviews</th><th>Viva marks waiting</th><th>Exam average</th><th>May need support</th></tr></thead>
    <tbody>${rows.map(r => `<tr><td>${esc(r.name)}</td><td>${esc(r.labs)}</td><td>${esc(r.students)}</td><td>${esc(r.completionPct)}%</td><td>${esc(r.awaitingReview)}</td><td>${esc(r.vivasWaiting)}</td><td>${r.examAveragePct === null ? '-' : `${esc(r.examAveragePct)}%`}</td><td>${esc(r.studentsNeedingSupport)}</td></tr>`).join('')}</tbody></table></div></div>`;
}

function labsTable(labs, audience) {
  if (!labs.length) return '<div class="panel"><p style="margin:0;color:var(--muted)">No labs yet.</p></div>';
  return `<div class="panel" style="display:grid;gap:10px"><div class="panel-title">Labs</div>
    <div style="overflow-x:auto"><table class="table" style="width:100%"><thead><tr><th>Lab</th>${audience === 'FACULTY' ? '' : '<th>Faculty</th>'}<th>Students</th><th>Completed</th><th>Re-practice</th><th>Waiting reviews</th><th>Joined a weekly challenge</th><th>Exams</th></tr></thead>
    <tbody>${labs.map(l => `<tr><td>${esc(l.lab)}</td>${audience === 'FACULTY' ? '' : `<td>${esc(l.facultyName)}</td>`}<td>${esc(l.students)}</td><td>${esc(l.completionPct)}%</td><td>${esc(l.repractice)}</td><td>${esc(l.awaitingReview)}</td><td>${esc(l.challengeStudents)} of ${esc(l.students)}</td>
      <td>${l.exams.map(e => `${e.kind === 'INTERNAL' ? 'Internal' : 'External'} ${esc(e.averagePct)}%`).join(', ') || '-'}</td></tr>`).join('')}</tbody></table></div></div>`;
}

function supportPanel(labs) {
  const rows = labs.flatMap(l => l.support.map(s => ({ ...s, lab: l.lab })));
  if (!rows.length) return '';
  return `<div class="panel" style="display:grid;gap:8px"><div class="panel-title">Students who may need support</div>
    <small style="color:var(--muted)">A kind word, a recap or extra practice time usually helps.</small>
    ${rows.map(r => `<div style="border-top:1px solid var(--line);padding-top:6px;font-size:13px"><strong>${esc(r.rollNumber)} ${esc(r.name)}</strong> <small style="color:var(--muted)">${esc(r.lab)}</small><div>${esc(r.reasons.join(', '))}</div></div>`).join('')}</div>`;
}

function aiPanel(d) {
  const r = d.aiReport;
  const body = r
    ? `<p style="margin:0">${esc(r.summary)}</p>${r.recommendations?.length ? `<ol style="margin:0;padding-left:18px">${r.recommendations.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}<small style="color:var(--muted)">Written ${esc(when(r.createdAt))}${r.by === 'RULES' ? ' from the notes above (the AI was not available)' : ' by the AI from the numbers on this page'}.</small>`
    : '<p style="margin:0;color:var(--muted)">No report yet. A fresh one is written every Monday morning.</p>';
  return `<div class="panel" style="display:grid;gap:8px"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><div class="panel-title" style="margin:0">AI report and recommendations</div>
    ${d.aiAvailable ? '<button class="btn btn-sm btn-light" id="ld-ai">Write a fresh report</button>' : ''}</div>${body}</div>`;
}

export async function renderLabDashboard() {
  let d;
  try { d = await request('/api/lab-dashboard'); } catch (err) { toast(err.message, 'error'); return; }
  const t = d.total;
  $('#page').innerHTML = `
    <div class="welcome"><div>
      <div class="eyebrow">LAB INSIGHTS</div>
      <h1 class="h1">${esc(TITLE[d.audience])}</h1>
      <p class="sub">${esc(SUB[d.audience])}</p>
    </div></div>
    <div style="display:grid;gap:14px">
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px">
        ${tile('Labs', t.labs)}${tile('Students', t.students)}${tile('Experiments completed', `${t.completionPct}%`)}
        ${tile('Waiting reviews', t.awaitingReview)}${tile('Viva marks waiting', t.vivasWaiting)}
        ${tile('Exam average', t.examAveragePct === null ? '-' : `${t.examAveragePct}%`)}${tile('May need support', t.studentsNeedingSupport)}
      </div>
      <div class="panel" style="display:grid;gap:8px"><div class="panel-title">What needs attention</div>
        ${d.insights.map(n => `<div style="display:flex;gap:8px;align-items:flex-start;font-size:13.5px"><span class="pill ${LEVEL[n.level] || ''}" style="flex:none">${esc({ action: 'To do', watch: 'Watch', info: 'Note', good: 'Good' }[n.level] || 'Note')}</span><span>${esc(n.text)}</span></div>`).join('')}
      </div>
      ${aiPanel(d)}
      ${groupTable('By department', d.byDepartment)}
      ${groupTable('By faculty', d.byFaculty)}
      ${labsTable(d.labs, d.audience)}
      ${supportPanel(d.labs)}
    </div>`;
  const ai = $('#ld-ai');
  if (ai) ai.onclick = async () => {
    ai.disabled = true; ai.textContent = 'Writing...';
    try { await request('/api/lab-dashboard/ai-report', { method: 'POST' }); toast('Report ready.', 'success'); renderLabDashboard(); } catch (err) { toast(err.message, 'error'); ai.disabled = false; ai.textContent = 'Write a fresh report'; }
  };
}
