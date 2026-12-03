// Global Contests: coding contests open to every student of every college on the platform.
// Students enter, solve and watch one leaderboard; the platform admin sets them up.
import { esc } from './view-helpers.mjs';
import { boardTable } from './lab-sessions-screen.mjs';
import { asQuestion } from './challenges-screen.mjs';

const w = () => (typeof window !== 'undefined' ? window : {});
const request = (...a) => w().request(...a);
const toast = (...a) => w().toast(...a);
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

const when = t => new Date(t).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const STATE = {
  DRAFT: ['', 'Not published'], UPCOMING: ['blue', 'Starts soon'], RUNNING: ['green', 'Running now'],
  FROZEN: ['green', 'Last minutes, board frozen'], ENDED: ['', 'Finished']
};
const statePill = c => { const [cls, text] = STATE[c.state] || ['', c.state]; return `<span class="pill ${cls}">${esc(text)}</span>`; };

/** Student: every Global Contest. `openProblem({ contest, questionId, questions })` opens the workspace. */
export async function renderGlobalContests({ openProblem }) {
  let list;
  try { list = (await request('/api/contests')).contests.filter(c => c.global); } catch (err) { toast(err.message, 'error'); return; }
  const details = {};
  await Promise.all(list.filter(c => c.entered || c.state === 'ENDED').map(async c => {
    try { details[c.id] = await request(`/api/contests/${encodeURIComponent(c.id)}`); } catch { /* the list still shows */ }
  }));

  const block = c => {
    const d = details[c.id];
    const live = c.state === 'RUNNING' || c.state === 'FROZEN';
    const action = !c.entered && (live || c.state === 'UPCOMING')
      ? `<button class="btn ${live ? '' : 'btn-light'} gc-enter" data-id="${esc(c.id)}">${live ? 'Enter the contest' : 'Register now'}</button>`
      : c.entered ? '<span class="pill green">You are in</span>' : '';
    const solved = id => d?.me?.problems?.find(x => x.questionId === id);
    const problems = (d?.questions || []).map(p => {
      const r = solved(p.questionId);
      return `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;border-top:1px solid var(--line);padding-top:8px">
        ${p.difficulty ? `<span class="pill">${esc(p.difficulty)}</span>` : ''}<strong>${esc(p.title)}</strong>
        ${r?.solved ? `<span class="pill green">✓ Solved at minute ${esc(r.atMinute)}</span>` : r?.attempts ? `<span class="pill orange">${esc(r.attempts)} tries so far</span>` : ''}
        <button class="btn btn-sm gc-solve" data-id="${esc(c.id)}" data-q="${esc(p.questionId)}">${c.state === 'ENDED' ? 'Practise' : 'Solve'}</button></div>`;
    }).join('');
    return `<div class="panel" style="display:grid;gap:10px">
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><div class="panel-title" style="margin:0">${esc(c.title)}</div>${statePill(c)}${action}</div>
      <small style="color:var(--muted)">${esc(when(c.startsAt))} to ${esc(when(c.endsAt))} · ${esc(c.questionCount)} problems · ${esc(c.entrantCount)} ${c.entrantCount === 1 ? 'student' : 'students'} entered from all colleges</small>
      ${c.description ? `<p style="margin:0;font-size:12.5px">${esc(c.description)}</p>` : ''}
      ${problems}
      ${c.state !== 'UPCOMING' ? `<div><button class="btn btn-sm btn-light gc-board" data-id="${esc(c.id)}">Leaderboard</button></div><div class="gc-board-box" data-id="${esc(c.id)}"></div>` : ''}
    </div>`;
  };

  $('#page').innerHTML = `
    <div class="welcome"><div>
      <div class="eyebrow">COMPETE</div>
      <h1 class="h1">Global Contests</h1>
      <p class="sub">Coding contests for students of every college on the platform, with one leaderboard. Solve more problems to rank higher; a faster correct answer is better, and each wrong try before it adds 20 minutes. Other colleges see only your name and college.</p>
    </div></div>
    <div style="display:grid;gap:14px">
      ${list.length ? list.map(block).join('') : '<div class="panel"><p style="margin:0;color:var(--muted)">No Global Contest is scheduled yet. Check back soon.</p></div>'}
    </div>`;

  $$('.gc-enter').forEach(b => { b.onclick = async () => {
    b.disabled = true;
    try { await request(`/api/contests/${encodeURIComponent(b.dataset.id)}/enter`, { method: 'POST' }); toast('You are in. Good luck!', 'success'); } catch (err) { toast(err.message, 'error'); }
    renderGlobalContests({ openProblem });
  }; });
  $$('.gc-solve').forEach(b => { b.onclick = () => {
    const d = details[b.dataset.id];
    openProblem({ contest: d.contest, questionId: b.dataset.q, questions: d.questions.map(asQuestion) });
  }; });
  $$('.gc-board').forEach(b => { b.onclick = async () => {
    try {
      const board = await request(`/api/contests/${encodeURIComponent(b.dataset.id)}/standings`);
      $$('.gc-board-box').find(x => x.dataset.id === b.dataset.id).innerHTML = boardTable(board);
    } catch (err) { toast(err.message, 'error'); }
  }; });
}

/** Platform admin: set up a Global Contest from question bank problems, publish it, watch it. */
export async function renderAdminGlobalContests() {
  let list, bank;
  try {
    [list, bank] = await Promise.all([request('/api/contests'), request('/api/questions?status=APPROVED')]);
    list = list.contests.filter(c => c.global);
    bank = bank.questions || [];
  } catch (err) { toast(err.message, 'error'); return; }

  $('#page').innerHTML = `
    <div class="welcome"><div>
      <div class="eyebrow">PLATFORM</div>
      <h1 class="h1">Global Contests</h1>
      <p class="sub">Contests for every student of every college. The problems you pick are copied into the contest, so later changes to the question bank do not change it. Students of other colleges see each other by name and college only.</p>
    </div></div>
    <div class="panel" style="display:grid;gap:12px">
      <div class="panel-title">New Global Contest</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">
        <label style="display:grid;gap:4px;font-size:12.5px">Title <input id="gc-title" maxlength="120" style="min-width:260px"></label>
        <label style="display:grid;gap:4px;font-size:12.5px">Starts <input id="gc-start" type="datetime-local"></label>
        <label style="display:grid;gap:4px;font-size:12.5px">Length <select id="gc-len">${[60, 90, 120, 180].map(m => `<option value="${m}"${m === 120 ? ' selected' : ''}>${m} minutes</option>`).join('')}</select></label>
        <label style="display:grid;gap:4px;font-size:12.5px">Freeze board for the last <select id="gc-freeze"><option value="0">No freeze</option><option value="15" selected>15 minutes</option><option value="30">30 minutes</option></select></label>
      </div>
      <label style="display:grid;gap:4px;font-size:12.5px">About this contest (optional) <input id="gc-desc" maxlength="300"></label>
      <strong style="font-size:13px">Problems (pick 1 to 8)</strong>
      <div style="display:grid;gap:4px;max-height:260px;overflow:auto;border:1px solid var(--line);border-radius:10px;padding:8px">
        ${bank.map(q => `<label style="display:flex;gap:8px;align-items:center;font-size:12.5px"><input type="checkbox" class="gc-q" value="${esc(q.id)}">
          <span>${esc(q.title)}</span><small style="color:var(--muted)">${esc([q.difficulty, q.language, q.courseCode].filter(Boolean).join(' · '))}</small></label>`).join('') || '<small style="color:var(--muted)">No approved questions in the bank yet.</small>'}
      </div>
      <div><button class="btn" id="gc-create">Create and publish</button></div>
    </div>
    <div class="panel" style="display:grid;gap:10px">
      <div class="panel-title">Global Contests</div>
      ${list.length ? list.map(c => `<div style="border-top:1px solid var(--line);padding-top:8px;display:grid;gap:6px">
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><strong>${esc(c.title)}</strong>${statePill(c)}
          <small style="color:var(--muted)">${esc(when(c.startsAt))} · ${esc(c.questionCount)} problems · ${esc(c.entrantCount)} entered</small></div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          ${c.state === 'ENDED' ? '' : `<button class="btn btn-sm btn-light gc-publish" data-id="${esc(c.id)}" data-on="${c.state === 'DRAFT' ? '1' : ''}">${c.state === 'DRAFT' ? 'Publish' : 'Withdraw'}</button>`}
          <button class="btn btn-sm btn-light gc-board" data-id="${esc(c.id)}">Leaderboard</button>
        </div>
        <div class="gc-board-box" data-id="${esc(c.id)}"></div>
      </div>`).join('') : '<p style="margin:0;color:var(--muted)">None yet.</p>'}
    </div>`;

  $('#gc-create').onclick = async () => {
    const start = $('#gc-start').value;
    if (!start) return toast('Choose when the contest starts.', 'error');
    const questionIds = $$('.gc-q').filter(x => x.checked).map(x => x.value);
    if (!questionIds.length || questionIds.length > 8) return toast('Pick from 1 to 8 problems.', 'error');
    const startsAt = new Date(start);
    const endsAt = new Date(startsAt.getTime() + Number($('#gc-len').value) * 60000);
    try {
      await request('/api/contests', { method: 'POST', body: JSON.stringify({ title: $('#gc-title').value, description: $('#gc-desc').value, startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString(), freezeMinutes: Number($('#gc-freeze').value), questionIds }) });
      toast('Global Contest created. Students of every college can see it now.', 'success');
      renderAdminGlobalContests();
    } catch (err) { toast(err.message, 'error'); }
  };
  $$('.gc-publish').forEach(b => { b.onclick = async () => {
    try { await request(`/api/contests/${encodeURIComponent(b.dataset.id)}/publish`, { method: 'POST', body: JSON.stringify({ published: !!b.dataset.on }) }); renderAdminGlobalContests(); } catch (err) { toast(err.message, 'error'); }
  }; });
  $$('.gc-board').forEach(b => { b.onclick = async () => {
    try {
      const board = await request(`/api/contests/${encodeURIComponent(b.dataset.id)}/standings`);
      $$('.gc-board-box').find(x => x.dataset.id === b.dataset.id).innerHTML = boardTable(board);
    } catch (err) { toast(err.message, 'error'); }
  }; });
}
