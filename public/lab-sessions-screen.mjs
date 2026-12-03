// Faculty: the lab timetable that opens one syllabus experiment at a time, and the
// Completed / Re-practice decisions. Passing the tests never completes an experiment;
// only a faculty decision here does.
import { esc } from './view-helpers.mjs';

const w = () => (typeof window !== 'undefined' ? window : {});
const request = (...a) => w().request(...a);
const toast = (...a) => w().toast(...a);
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

const CELL = {
  OPEN: ['green', 'Open now'],
  LOCKED: ['', 'Locked'],
  AWAITING_REVIEW: ['blue', 'Needs your review'],
  COMPLETED: ['green', 'Completed'],
  REPRACTICE: ['orange', 'Re-practice']
};
const KEY_TEXT = {
  NOT_STARTED: 'Waiting for the AI',
  READY: 'Ready',
  NEEDS_FACULTY: 'Needs your one-click check',
  FAILED: 'The AI could not prepare it yet'
};
const REASON_TEXT = {
  VERSIONS_DISAGREE: 'The three answer programs gave different outputs for these inputs. Which column is right?',
  MULTIPLE_ANSWERS: 'More than one output can be correct for this experiment, so automatic checking needs your confirmation.',
  NOTHING_RAN: 'None of the answer programs could run. Ask the AI to try again.'
};
const pre = t => `<pre style="margin:0;white-space:pre-wrap;font-size:12px">${esc(t ?? '(no output)')}</pre>`;

function keyRow(e) {
  const k = e.key;
  const pill = { READY: 'green', NEEDS_FACULTY: 'orange', FAILED: 'red' }[k.status] || '';
  const build = ['NOT_STARTED', 'FAILED'].includes(k.status) ? `<button class="btn btn-sm btn-light ak-build" data-id="${esc(e.id)}">Prepare now</button>` : '';
  const ready = k.status === 'READY' ? `<small style="color:var(--muted)">${k.caseCount} test cases · ${k.studentsAssigned} students have theirs</small>` : '';
  const head = `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><strong>${esc(e.number)}. ${esc(e.title)}</strong><span class="pill ${pill}">${esc(KEY_TEXT[k.status] || k.status)}</span>${ready}${build}</div>`;
  if (k.status !== 'NEEDS_FACULTY') {
    return `<div style="border-top:1px solid var(--line);padding-top:10px">${head}${k.error ? `<small style="color:var(--muted)">${esc(k.error)}</small>` : ''}</div>`;
  }
  const versions = [0, 1, 2];
  const table = k.examples.length ? `<div style="overflow-x:auto"><table class="table" style="width:100%"><thead><tr><th>Input</th>${versions.map(v => `<th>Output ${v + 1}</th>`).join('')}</tr></thead><tbody>
      ${k.examples.map(x => `<tr><td>${pre(x.input)}</td>${versions.map(v => `<td>${pre(x.outputs[v])}</td>`).join('')}</tr>`).join('')}
    </tbody></table></div>` : '';
  const picks = k.reason !== 'NOTHING_RAN' ? versions.map(v => `<button class="btn btn-sm ak-choose" data-id="${esc(e.id)}" data-version="${v}">Output ${v + 1} is right</button>`).join('') : '';
  return `<div style="border-top:1px solid var(--line);padding-top:10px;display:grid;gap:8px">${head}
    <small>${esc(REASON_TEXT[k.reason] || '')}</small>
    ${table}
    <div style="display:flex;gap:8px;flex-wrap:wrap">${picks}<button class="btn btn-sm btn-light ak-choose" data-id="${esc(e.id)}" data-version="retry">None is right, try again</button></div>
  </div>`;
}

const when = t => new Date(t).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

export async function renderFacultyLabSessions() {
  let labs = [];
  try {
    ({ labs = [] } = await request('/api/labs'));
  } catch (err) {
    toast(err.message, 'error');
  }
  const current = labs.some(l => l.id === w().state.sessionsLabId) ? w().state.sessionsLabId : labs[0]?.id;

  $('#page').innerHTML = `
    <div class="welcome">
      <div>
        <div class="eyebrow">LAB TIMETABLE</div>
        <h1 class="h1">Lab Sessions &amp; Approvals</h1>
        <p class="sub">Each lab session opens one experiment for its class. Students see every experiment, but only the one in a running session is open. After they submit, you mark it Completed or Re-practice.</p>
      </div>
    </div>
    ${labs.length ? `
      <div class="panel" style="margin-bottom:14px">
        <label style="display:grid;gap:4px;font-size:12.5px;max-width:360px">Lab
          <select id="ls-lab">${labs.map(l => `<option value="${esc(l.id)}" ${l.id === current ? 'selected' : ''}>${esc(l.code || '')} ${esc(l.name || l.id)}</option>`).join('')}</select>
        </label>
      </div>
      <div id="ls-body" style="display:grid;gap:14px"></div>
    ` : '<div class="panel"><p style="margin:0;color:var(--muted)">You have no labs assigned yet.</p></div>'}
  `;
  if (!labs.length) return;
  $('#ls-lab').onchange = e => { w().state.sessionsLabId = e.target.value; load(e.target.value); };
  await load(current);
}

async function load(labId) {
  const box = $('#ls-body');
  let info, grid, keys;
  try {
    [info, grid, keys] = await Promise.all([
      request(`/api/faculty/labs/${encodeURIComponent(labId)}/sessions`),
      request(`/api/faculty/labs/${encodeURIComponent(labId)}/progress`),
      request(`/api/faculty/labs/${encodeURIComponent(labId)}/answer-keys`)
    ]);
  } catch (err) {
    box.innerHTML = `<div class="panel"><p style="margin:0;color:var(--muted)">${esc(err.message)}</p></div>`;
    return;
  }
  if (!info.experiments.length) {
    box.innerHTML = '<div class="panel"><p style="margin:0;color:var(--muted)">This lab has no confirmed syllabus yet. Confirm it under Syllabus &amp; Experiments first.</p></div>';
    return;
  }
  const expTitle = Object.fromEntries(info.experiments.map(e => [e.id, `${e.number}. ${e.title}`]));
  const className = Object.fromEntries(info.classes.map(c => [c.id, c.name]));
  const now = Date.now();

  box.innerHTML = `
    <div class="panel" style="display:grid;gap:12px">
      <div class="panel-title">Schedule</div>
      <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:flex-end">
        <label style="display:grid;gap:4px;font-size:12.5px">Type
          <select id="ls-mode">
            <option value="WEEKLY">Every week, next experiment each time</option>
            <option value="SINGLE">One session</option>
            <option value="MAKEUP">Make-up for chosen students</option>
          </select>
        </label>
        <label style="display:grid;gap:4px;font-size:12.5px" id="ls-class-wrap">Class
          <select id="ls-class">${info.classes.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select>
        </label>
        <label style="display:grid;gap:4px;font-size:12.5px" id="ls-exp-wrap">Experiment
          <select id="ls-exp">${info.experiments.map(e => `<option value="${esc(e.id)}">${esc(expTitle[e.id])}</option>`).join('')}</select>
        </label>
        <label style="display:grid;gap:4px;font-size:12.5px">Starts
          <input id="ls-start" type="datetime-local">
        </label>
        <label style="display:grid;gap:4px;font-size:12.5px">Length
          <select id="ls-len"><option value="120">2 hours</option><option value="150">2½ hours</option><option value="180" selected>3 hours</option></select>
        </label>
        <button class="btn" id="ls-add">Add to timetable</button>
      </div>
      <label id="ls-students-wrap" style="display:grid;gap:4px;font-size:12.5px">Students (hold Ctrl to pick several)
        <select id="ls-students" multiple size="6">${info.students.map(s => `<option value="${esc(s.id)}">${esc(s.rollNumber)} ${esc(s.name)}</option>`).join('')}</select>
      </label>
    </div>

    <div class="panel">
      <div class="panel-title">Timetable</div>
      ${info.sessions.length ? `<table class="table" style="width:100%"><thead><tr><th>When</th><th>Who</th><th>Experiment</th><th>State</th><th></th></tr></thead><tbody>
        ${info.sessions.map(s => {
          const started = Date.parse(s.startsAt) <= now;
          const ended = Date.parse(s.endsAt) <= now;
          const state = ended ? 'Finished' : started ? '<span class="pill green">Running</span>' : 'Upcoming';
          const who = s.kind === 'MAKEUP' ? `Make-up (${s.studentIds.length})` : esc(className[s.classId] || s.classId);
          const action = ended ? '' : started
            ? `<button class="btn btn-sm btn-light ls-extend" data-id="${esc(s.id)}">+30 min</button>`
            : `<button class="btn btn-sm btn-light ls-cancel" data-id="${esc(s.id)}">Cancel</button>`;
          return `<tr><td>${esc(when(s.startsAt))} to ${esc(new Date(s.endsAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))}</td><td>${who}</td><td>${esc(expTitle[s.experimentId] || 'Removed experiment')}</td><td>${state}</td><td>${action}</td></tr>`;
        }).join('')}
      </tbody></table>` : '<p style="margin:0;color:var(--muted)">No sessions yet. Add the weekly plan above.</p>'}
    </div>

    <div class="panel" style="display:grid;gap:12px">
      <div class="panel-title">Test cases</div>
      <p style="margin:0;font-size:12.5px;color:var(--muted)">The AI prepares each experiment's test cases by itself. It writes three separate answer programs and compares their outputs. You only step in when they disagree: pick the column of outputs that is right.</p>
      ${keys.experiments.map(keyRow).join('')}
    </div>

    <div class="panel" style="display:grid;gap:12px">
      <div class="panel-title">Progress &amp; approvals</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">
        <label style="display:grid;gap:4px;font-size:12.5px">Experiment to decide
          <select id="ls-dec-exp">${info.experiments.map(e => `<option value="${esc(e.id)}">${esc(expTitle[e.id])}</option>`).join('')}</select>
        </label>
        <button class="btn btn-sm btn-light" id="ls-pick-waiting">Select everyone waiting</button>
        <button class="btn btn-sm" id="ls-complete">Mark Completed</button>
        <button class="btn btn-sm btn-light" id="ls-repractice">Mark Re-practice</button>
      </div>
      <div style="overflow-x:auto">
        <table class="table" style="width:100%"><thead><tr><th><input type="checkbox" id="ls-all"></th><th>Student</th>
          ${grid.experiments.map(e => `<th title="${esc(e.title)}">Exp ${esc(e.number)}</th>`).join('')}</tr></thead><tbody>
          ${grid.students.map(s => `<tr><td><input type="checkbox" class="ls-pick" value="${esc(s.id)}"></td><td>${esc(s.rollNumber)} ${esc(s.name)}</td>
            ${grid.experiments.map(e => { const [c, t] = CELL[s.statuses[e.id]] || ['', s.statuses[e.id]]; return `<td><span class="pill ${c}">${esc(t)}</span></td>`; }).join('')}</tr>`).join('')}
        </tbody></table>
      </div>
    </div>
  `;

  $$('.ak-build').forEach(b => { b.onclick = async () => {
    b.disabled = true;
    b.textContent = 'Preparing… (a minute or two)';
    try {
      const { key } = await request(`/api/faculty/experiments/${encodeURIComponent(b.dataset.id)}/answer-key/generate`, { method: 'POST' });
      toast(KEY_TEXT[key.status] || 'Done.', 'success');
      load(labId);
    } catch (err) { toast(err.message, 'error'); b.disabled = false; b.textContent = 'Prepare now'; }
  }; });
  $$('.ak-choose').forEach(b => { b.onclick = async () => {
    const body = b.dataset.version === 'retry' ? { retry: true } : { version: Number(b.dataset.version) };
    try {
      await request(`/api/faculty/experiments/${encodeURIComponent(b.dataset.id)}/answer-key/choose`, { method: 'POST', body: JSON.stringify(body) });
      toast(body.retry ? 'The AI will try again shortly.' : 'Saved. Students now get their test cases.', 'success');
      load(labId);
    } catch (err) { toast(err.message, 'error'); }
  }; });

  const syncMode = () => {
    const mode = $('#ls-mode').value;
    $('#ls-class-wrap').style.display = mode === 'MAKEUP' ? 'none' : 'grid';
    $('#ls-exp-wrap').style.display = mode === 'WEEKLY' ? 'none' : 'grid';
    $('#ls-students-wrap').style.display = mode === 'MAKEUP' ? 'grid' : 'none';
  };
  $('#ls-mode').onchange = syncMode;
  syncMode();

  $('#ls-add').onclick = async () => {
    const start = $('#ls-start').value;
    if (!start) return toast('Choose when the session starts.', 'error');
    const mode = $('#ls-mode').value;
    try {
      const { sessions } = await request(`/api/faculty/labs/${encodeURIComponent(labId)}/sessions`, {
        method: 'POST',
        body: JSON.stringify({
          mode, classId: $('#ls-class').value, experimentId: $('#ls-exp').value,
          startsAt: new Date(start).toISOString(), durationMinutes: Number($('#ls-len').value),
          studentIds: [...$('#ls-students').selectedOptions].map(o => o.value)
        })
      });
      toast(`${sessions.length} session${sessions.length === 1 ? '' : 's'} added.`, 'success');
      load(labId);
    } catch (err) { toast(err.message, 'error'); }
  };
  $$('.ls-cancel').forEach(b => { b.onclick = async () => {
    try { await request(`/api/faculty/lab-sessions/${encodeURIComponent(b.dataset.id)}`, { method: 'DELETE' }); toast('Session cancelled.', 'success'); load(labId); } catch (err) { toast(err.message, 'error'); }
  }; });
  $$('.ls-extend').forEach(b => { b.onclick = async () => {
    try { await request(`/api/faculty/lab-sessions/${encodeURIComponent(b.dataset.id)}/extend`, { method: 'POST', body: JSON.stringify({ minutes: 30 }) }); toast('Extended by 30 minutes.', 'success'); load(labId); } catch (err) { toast(err.message, 'error'); }
  }; });

  $('#ls-all').onchange = e => $$('.ls-pick').forEach(c => { c.checked = e.target.checked; });
  $('#ls-pick-waiting').onclick = () => {
    const expId = $('#ls-dec-exp').value;
    const waiting = new Set(grid.students.filter(s => s.statuses[expId] === 'AWAITING_REVIEW').map(s => s.id));
    $$('.ls-pick').forEach(c => { c.checked = waiting.has(c.value); });
    if (!waiting.size) toast('Nobody is waiting for a review on this experiment.');
  };
  const decideFor = decision => async () => {
    const studentIds = $$('.ls-pick').filter(c => c.checked).map(c => c.value);
    if (!studentIds.length) return toast('Tick the students first.', 'error');
    try {
      await request(`/api/faculty/labs/${encodeURIComponent(labId)}/approvals`, {
        method: 'POST', body: JSON.stringify({ experimentId: $('#ls-dec-exp').value, studentIds, decision })
      });
      toast(`${studentIds.length} student${studentIds.length === 1 ? '' : 's'} marked ${decision === 'COMPLETED' ? 'Completed' : 'Re-practice'}.`, 'success');
      load(labId);
    } catch (err) { toast(err.message, 'error'); }
  };
  $('#ls-complete').onclick = decideFor('COMPLETED');
  $('#ls-repractice').onclick = decideFor('REPRACTICE');
}
