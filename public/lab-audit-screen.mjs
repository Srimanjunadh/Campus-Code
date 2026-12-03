// Faculty and HOD: who did what in their labs (syllabus, sessions, approvals, answer keys,
// vivas, exams, examiner changes), newest first.
import { esc } from './view-helpers.mjs';

const w = () => (typeof window !== 'undefined' ? window : {});
const request = (...a) => w().request(...a);
const $ = s => document.querySelector(s);

const when = t => new Date(t).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const words = a => a.toLowerCase().replace(/_/g, ' ').replace(/^lab /, '');

export async function renderLabAuditLog(labId = '', search = '') {
  const q = new URLSearchParams();
  if (labId) q.set('labId', labId);
  if (search) q.set('search', search);
  let data = { logs: [], labs: [] };
  let error = '';
  try { data = await request(`/api/lab-audit-logs?${q}`); } catch (err) { error = err.message; }
  $('#page').innerHTML = `
    <div class="welcome"><div>
      <div class="eyebrow">RECORDS</div>
      <h1 class="h1">Lab audit log</h1>
      <p class="sub">Every change in your labs: syllabus, sessions, approvals, test cases, vivas, exams and examiner marks. Newest first.</p>
    </div></div>
    <div class="panel" style="display:grid;gap:12px">
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">
        <label style="display:grid;gap:4px;font-size:12.5px">Lab
          <select id="al-lab"><option value="">All my labs</option>${data.labs.map(l => `<option value="${esc(l.id)}" ${l.id === labId ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select>
        </label>
        <label style="display:grid;gap:4px;font-size:12.5px">Search <input id="al-search" value="${esc(search)}" placeholder="name, roll number, action"></label>
        <button class="btn btn-sm" id="al-go">Show</button>
      </div>
      ${error ? `<p style="margin:0;color:var(--muted)">${esc(error)}</p>` : data.logs.length ? `<div style="overflow-x:auto"><table class="table" style="width:100%">
        <thead><tr><th>When</th><th>Lab</th><th>Who</th><th>What</th><th>Details</th></tr></thead>
        <tbody>${data.logs.map(l => `<tr><td style="white-space:nowrap">${esc(when(l.timestamp))}</td><td>${esc(l.lab)}</td><td>${esc(l.actor)}</td><td>${esc(words(l.action))}</td><td>${esc(l.details)}</td></tr>`).join('')}</tbody>
      </table></div>` : '<p style="margin:0;color:var(--muted)">Nothing recorded yet.</p>'}
    </div>`;
  $('#al-go').onclick = () => renderLabAuditLog($('#al-lab').value, $('#al-search').value.trim());
}
