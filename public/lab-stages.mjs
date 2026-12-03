// Student: where they are in the lab after the sessions: weekly challenges, internal exam, external exam.
import { esc } from './view-helpers.mjs';

const when = t => new Date(t).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const KIND = { INTERNAL: 'Internal lab exam', EXTERNAL: 'External lab exam' };

function examLine(x) {
  const result = x.result ? `<span class="pill green">${esc(x.result.mark)}/${esc(x.result.outOf)}</span>` : '';
  const body = {
    UPCOMING: `<span class="pill blue">Opens ${esc(when(x.startsAt))}</span>`,
    OPEN: `<button class="btn btn-sm lx-start" data-id="${esc(x.id)}">Start exam</button><small style="color:var(--muted)">Closes ${esc(when(x.endsAt))}</small>`,
    IN_PROGRESS: `<button class="btn btn-sm lx-start" data-id="${esc(x.id)}">Continue exam</button><small style="color:var(--muted)">Closes ${esc(when(x.endsAt))}</small>`,
    SUBMITTED: x.result ? '' : '<span class="pill green">Handed in. Marks appear when the exam closes.</span>',
    MISSED: '<span class="pill">Closed</span>'
  }[x.state] || '';
  return `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:8px 0;border-top:1px solid var(--line)">
    <strong>${esc(KIND[x.kind] || x.kind)}</strong><small style="color:var(--muted)">${esc(x.durationMinutes)} minutes · ${esc(x.marks)} marks</small>${body}${result}</div>`;
}

export function stagesPanel(stages) {
  if (!stages) return '';
  const c = stages.challenge;
  const cur = c?.current;
  const challenge = !c ? '' : cur && (cur.state === 'RUNNING' || cur.state === 'FROZEN')
    ? `<span class="pill green">Weekly challenge running now${cur.entered ? '' : ': enter it under Weekly challenges'}</span>`
    : cur && cur.state === 'UPCOMING'
      ? `<span class="pill blue">Weekly challenge ${esc(when(cur.startsAt))}</span>`
      : `<span class="pill">Weekly challenge every ${esc(c.slot)}</span>`;
  return `<div class="panel" style="margin-bottom:16px;display:grid;gap:6px">
    <div class="panel-title" style="margin:0">Your lab journey</div>
    <small style="color:var(--muted)">Lab sessions, a weekly coding challenge to practise (not part of marks), then the internal exam, then the external exam.</small>
    <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding-top:6px">${challenge}</div>
    ${stages.exams.map(examLine).join('')}
  </div>`;
}

/** Wire the exam buttons. `open(attempt, remainingSeconds)` opens the exam workspace. */
export function wireStages({ request, toast, open }) {
  document.querySelectorAll('.lx-start').forEach(b => {
    b.onclick = async () => {
      b.disabled = true;
      try {
        const { attempt, remainingSeconds } = await request(`/api/student/lab-exams/${encodeURIComponent(b.dataset.id)}/start`, { method: 'POST' });
        open(attempt, remainingSeconds);
      } catch (err) { toast(err.message, 'error'); b.disabled = false; }
    };
  });
}
