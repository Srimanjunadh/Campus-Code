// Heads of department and platform admins: the regulations a university's lab marks follow.
// JNTUK R20 and R23 are built in. Any university can copy one and change the copy: the marks
// split, the number of internal exams, pass marks and the grade scale.
import { esc } from './view-helpers.mjs';

const w = () => (typeof window !== 'undefined' ? window : {});
const request = (...a) => w().request(...a);
const toast = (...a) => w().toast(...a);
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

const COMBINE = { LATEST: 'Latest exam counts', BEST: 'Best exam counts', AVERAGE: 'Average of the exams' };

/** One line that says what a regulation does with a lab's marks. */
export function splitLine(r) {
  const l = r.lab;
  const parts = [`experiments ${l.dayToDay.experiments}`, l.dayToDay.viva && `viva ${l.dayToDay.viva}`, l.dayToDay.record && `record ${l.dayToDay.record}`, `internal exam ${l.internalExam}`].filter(Boolean);
  return `Internal ${l.internal} (${parts.join(', ')}) + external ${l.external} = ${l.internal + l.external}. `
    + `${l.internalExams} internal exam${l.internalExams === 1 ? '' : 's'}${l.internalExams > 1 ? `, ${COMBINE[l.internalCombine].toLowerCase()}` : ''}. `
    + `Pass: ${l.pass.externalMinPct}% of external and ${l.pass.totalMinPct}% overall.`;
}

const num = (id, label, v, max = 200) => `<label style="display:grid;gap:4px;font-size:12.5px">${esc(label)}<input id="${id}" type="number" min="0" max="${max}" value="${esc(v)}" style="width:90px"></label>`;

function form(r, editing) {
  const l = r.lab;
  return `<div class="panel" style="display:grid;gap:12px" id="rg-form">
    <div class="panel-title">${editing ? `Change ${esc(r.name)}` : 'New regulation'}</div>
    <div style="display:flex;gap:10px;flex-wrap:wrap">
      <label style="display:grid;gap:4px;font-size:12.5px">Name<input id="rg-name" value="${esc(editing ? r.name : '')}" placeholder="For example R23" maxlength="80"></label>
      <label style="display:grid;gap:4px;font-size:12.5px">University<input id="rg-univ" value="${esc(r.university || '')}" maxlength="120"></label>
    </div>
    <strong style="font-size:13px">Lab course marks</strong>
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">
      ${num('rg-internal', 'Internal', l.internal)}${num('rg-external', 'External', l.external)}
    </div>
    <small style="color:var(--muted)">Internal marks are split into these four. They must add up to the internal marks.</small>
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">
      ${num('rg-exp', 'Experiments completed', l.dayToDay.experiments)}${num('rg-viva', 'Viva', l.dayToDay.viva)}${num('rg-record', 'Record', l.dayToDay.record)}${num('rg-iexam', 'Internal lab exam', l.internalExam)}
    </div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">
      ${num('rg-iexams', 'Number of internal exams', l.internalExams, 5)}
      <label style="display:grid;gap:4px;font-size:12.5px">If more than one
        <select id="rg-combine">${Object.entries(COMBINE).map(([k, v]) => `<option value="${k}"${k === l.internalCombine ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select>
      </label>
      ${num('rg-pass-ext', 'Pass: % of external', l.pass.externalMinPct, 100)}${num('rg-pass-total', 'Pass: % overall', l.pass.totalMinPct, 100)}
    </div>
    <strong style="font-size:13px">Grades</strong>
    <div id="rg-grades" style="display:grid;gap:6px">${r.grades.map(gradeRow).join('')}</div>
    <div><button class="btn btn-sm btn-light" id="rg-add-grade">Add a grade</button></div>
    <div style="display:flex;gap:8px"><button class="btn" id="rg-save" data-id="${esc(editing ? r.id : '')}">Save</button><button class="btn btn-light" id="rg-cancel">Cancel</button></div>
  </div>`;
}

function gradeRow(g = { grade: '', min: '', points: '' }) {
  return `<div class="rg-grade" style="display:flex;gap:8px;align-items:center;font-size:12.5px">
    Grade <input class="rg-g" value="${esc(g.grade)}" maxlength="4" style="width:60px">
    from <input class="rg-min" type="number" min="0" max="100" value="${esc(g.min)}" style="width:70px">%
    points <input class="rg-pts" type="number" min="0" max="100" step="0.5" value="${esc(g.points)}" style="width:70px">
    <button class="btn btn-sm btn-light rg-del-grade" aria-label="Remove grade">Remove</button>
  </div>`;
}

function readForm() {
  const v = id => $(`#${id}`).value;
  return {
    name: v('rg-name'), university: v('rg-univ'),
    lab: {
      internal: v('rg-internal'), external: v('rg-external'),
      dayToDay: { experiments: v('rg-exp'), viva: v('rg-viva'), record: v('rg-record') },
      internalExam: v('rg-iexam'), internalExams: v('rg-iexams'), internalCombine: v('rg-combine'),
      pass: { externalMinPct: v('rg-pass-ext'), totalMinPct: v('rg-pass-total') }
    },
    grades: $$('.rg-grade').map(row => ({ grade: row.querySelector('.rg-g').value, min: row.querySelector('.rg-min').value, points: row.querySelector('.rg-pts').value }))
  };
}

export async function renderRegulations(tenantId = null) {
  let data;
  try { data = await request(`/api/regulations${tenantId ? `?tenantId=${encodeURIComponent(tenantId)}` : ''}`); } catch (err) { toast(err.message, 'error'); return; }
  const tenant = data.tenantId;
  const card = r => `<div style="border-top:1px solid var(--line);padding-top:10px;display:grid;gap:6px">
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
      <strong>${esc(r.name)}</strong>
      ${r.university ? `<small style="color:var(--muted)">${esc(r.university)}</small>` : ''}
      ${r.preset ? '<span class="pill">Built in</span>' : ''}
      ${r.id === data.defaultId ? '<span class="pill green">Default for your labs</span>' : ''}
      ${r.inUse ? '<span class="pill blue">In use</span>' : ''}
    </div>
    <small style="color:var(--muted)">${esc(splitLine(r))} Grades: ${r.grades.map(g => `${esc(g.grade)} from ${esc(g.min)}%`).join(', ')}.</small>
    <div style="display:flex;gap:6px;flex-wrap:wrap">
      ${r.id === data.defaultId ? '' : `<button class="btn btn-sm btn-light rg-default" data-id="${esc(r.id)}">Make default</button>`}
      <button class="btn btn-sm btn-light rg-copy" data-id="${esc(r.id)}">Copy and change</button>
      ${r.preset ? '' : `<button class="btn btn-sm btn-light rg-edit" data-id="${esc(r.id)}">Change</button>`}
      ${r.preset || r.inUse ? '' : `<button class="btn btn-sm btn-light rg-delete" data-id="${esc(r.id)}">Remove</button>`}
    </div>
  </div>`;

  $('#page').innerHTML = `
    <div class="welcome"><div>
      <div class="eyebrow">EXAMINATIONS</div>
      <h1 class="h1">Regulations</h1>
      <p>How lab marks are split, passed and graded. JNTUK R20 and R23 are built in. For another university, copy one and change it. Each lab follows the default unless its faculty choose another on the lab page.</p>
    </div></div>
    ${data.tenants.length ? `<div class="panel"><label style="display:grid;gap:4px;font-size:12.5px;max-width:320px">University
      <select id="rg-tenant">${data.tenants.map(t => `<option value="${esc(t.id)}"${t.id === tenant ? ' selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label></div>` : ''}
    <div id="rg-form-box"></div>
    <div class="panel" style="display:grid;gap:10px">
      <div class="panel-title">Regulations</div>
      ${data.regulations.map(card).join('')}
    </div>`;

  const byId = id => data.regulations.find(r => r.id === id);
  const reload = () => renderRegulations(tenant);
  const openForm = (r, editing) => {
    $('#rg-form-box').innerHTML = form(r, editing);
    $('#rg-form-box').scrollIntoView({ behavior: 'smooth' });
    $('#rg-add-grade').onclick = () => { $('#rg-grades').insertAdjacentHTML('beforeend', gradeRow()); wireGrades(); };
    $('#rg-cancel').onclick = () => { $('#rg-form-box').innerHTML = ''; };
    $('#rg-save').onclick = async () => {
      const id = $('#rg-save').dataset.id;
      try {
        await request(id ? `/api/regulations/${encodeURIComponent(id)}` : '/api/regulations', { method: id ? 'PUT' : 'POST', body: JSON.stringify({ ...readForm(), tenantId: tenant }) });
        toast('Regulation saved.', 'success');
        reload();
      } catch (err) { toast(err.message, 'error'); }
    };
    wireGrades();
  };
  const wireGrades = () => $$('.rg-del-grade').forEach(b => { b.onclick = () => b.closest('.rg-grade').remove(); });

  if ($('#rg-tenant')) $('#rg-tenant').onchange = e => renderRegulations(e.target.value);
  $$('.rg-copy').forEach(b => { b.onclick = () => openForm(byId(b.dataset.id), false); });
  $$('.rg-edit').forEach(b => { b.onclick = () => openForm(byId(b.dataset.id), true); });
  $$('.rg-default').forEach(b => {
    b.onclick = async () => {
      try { await request(`/api/regulations/${encodeURIComponent(b.dataset.id)}/default`, { method: 'PUT', body: JSON.stringify({ tenantId: tenant }) }); toast('Default changed.', 'success'); reload(); } catch (err) { toast(err.message, 'error'); }
    };
  });
  $$('.rg-delete').forEach(b => {
    b.onclick = async () => {
      try { await request(`/api/regulations/${encodeURIComponent(b.dataset.id)}`, { method: 'DELETE' }); toast('Regulation removed.', 'success'); reload(); } catch (err) { toast(err.message, 'error'); }
    };
  });
}
