// External examiner: the external lab exams they are assigned to. After an exam closes they
// see each student's result and proctoring record, can change a mark with a reason, and
// finalise the exam, which locks the marks.
import { esc } from './view-helpers.mjs';

const w = () => (typeof window !== 'undefined' ? window : {});
const request = (...a) => w().request(...a);
const toast = (...a) => w().toast(...a);
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

const when = t => new Date(t).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const EVENT_TEXT = { TAB_SWITCH: 'left the exam tab', PASTE_ATTEMPT: 'tried to paste', FULLSCREEN_EXIT: 'left full screen', COPY_ATTEMPT: 'tried to copy' };

function row(x, r) {
  const events = Object.entries(r.events).map(([k, n]) => `${n}× ${EVENT_TEXT[k] || k}`).join(', ');
  const auto = r.moderated ? r.autoMark : r.mark;
  const edit = x.finalizedAt
    ? `<strong>${esc(r.mark)}/${esc(r.outOf)}</strong>`
    : `<input type="number" class="xm-mark" data-exam="${esc(x.id)}" data-student="${esc(r.studentId)}" min="0" max="${esc(r.outOf)}" step="0.5" value="${esc(r.mark)}" style="width:64px"> / ${esc(r.outOf)}
       <input class="xm-reason" data-exam="${esc(x.id)}" data-student="${esc(r.studentId)}" placeholder="Reason, if you change it" value="${esc(r.moderationReason || '')}" style="width:200px">
       <button class="btn btn-sm btn-light xm-save" data-exam="${esc(x.id)}" data-student="${esc(r.studentId)}">Save</button>`;
  return `<tr>
    <td>${esc(r.rollNumber)} ${esc(r.name)}</td><td>${esc(r.experiment)}</td><td>${esc(r.bestPct)}%</td><td>${esc(auto)}</td>
    <td>${events ? `<span class="pill orange">${esc(events)}</span>` : '<small style="color:var(--muted)">none</small>'}</td>
    <td style="white-space:nowrap">${edit}</td></tr>`;
}

function examPanel(x) {
  const status = x.finalizedAt
    ? `<span class="pill green">Finalised ${esc(when(x.finalizedAt))}</span>`
    : x.closed ? '<span class="pill orange">Closed. Please review and finalise.</span>' : `<span class="pill blue">Runs ${esc(when(x.startsAt))} to ${esc(when(x.endsAt))}</span>`;
  const table = x.results.length
    ? `<div style="overflow-x:auto"><table class="table" style="width:100%"><thead><tr><th>Student</th><th>Experiment drawn</th><th>Best run</th><th>Automatic mark</th><th>Proctoring</th><th>Final mark</th></tr></thead><tbody>${x.results.map(r => row(x, r)).join('')}</tbody></table></div>`
    : `<p style="margin:0;color:var(--muted)">${x.closed ? 'No student sat this exam.' : 'Results appear here once the exam closes.'}</p>`;
  return `<div class="panel" style="display:grid;gap:10px">
    <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><strong>${esc(x.labCode)} ${esc(x.labName)}</strong>
      <small style="color:var(--muted)">${esc(x.durationMinutes)} minutes · ${esc(x.marks)} marks${x.partialMarks ? ', partial marks' : ', all or nothing'} · ${esc(x.students)} students</small>${status}</div>
    ${table}
    ${x.closed && !x.finalizedAt ? `<div><button class="btn xm-final" data-exam="${esc(x.id)}">Finalise marks</button> <small style="color:var(--muted)">After this, marks are locked for everyone.</small></div>` : ''}
  </div>`;
}

export async function renderExaminerExams() {
  let exams = [];
  try {
    ({ exams } = await request('/api/examiner/exams'));
  } catch (err) {
    toast(err.message, 'error');
  }
  $('#page').innerHTML = `
    <div class="welcome"><div>
      <div class="eyebrow">EXTERNAL EXAMINATION</div>
      <h1 class="h1">External exams</h1>
      <p class="sub">Each student drew one experiment and was marked on their own test cases. You can change a mark if needed, with a short reason, and then finalise the exam.</p>
    </div></div>
    <div style="display:grid;gap:14px">${exams.map(examPanel).join('') || '<div class="panel"><p style="margin:0;color:var(--muted)">No external exams are assigned to you yet.</p></div>'}</div>`;

  $$('.xm-save').forEach(b => { b.onclick = async () => {
    const sel = `[data-exam="${b.dataset.exam}"][data-student="${b.dataset.student}"]`;
    try {
      await request(`/api/examiner/lab-exams/${encodeURIComponent(b.dataset.exam)}/marks`, { method: 'POST', body: JSON.stringify({ studentId: b.dataset.student, mark: Number($(`.xm-mark${sel}`).value), reason: $(`.xm-reason${sel}`).value }) });
      toast('Mark saved.', 'success');
      renderExaminerExams();
    } catch (err) { toast(err.message, 'error'); }
  }; });
  $$('.xm-final').forEach(b => { b.onclick = async () => {
    b.disabled = true;
    try {
      await request(`/api/examiner/lab-exams/${encodeURIComponent(b.dataset.exam)}/finalize`, { method: 'POST' });
      toast('Marks finalised. Thank you.', 'success');
      renderExaminerExams();
    } catch (err) { toast(err.message, 'error'); b.disabled = false; }
  }; });
}
