// Student: the weekly coding challenge of each lab, run like a CodeChef contest. Enter while it
// runs, solve the Easy, Intermediate and Expert problems, and watch the leaderboard. After it ends the
// problems stay open as practice. Challenges build skill and are not part of marks.
import { esc } from './view-helpers.mjs';
import { boardTable } from './lab-sessions-screen.mjs';

const w = () => (typeof window !== 'undefined' ? window : {});
const request = (...a) => w().request(...a);
const toast = (...a) => w().toast(...a);
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

const when = t => new Date(t).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const LEVEL = { EASY: 'green', MEDIUM: 'blue', HARD: 'orange' };
const LEVEL_NAMES = { EASY: 'Easy', MEDIUM: 'Intermediate', HARD: 'Expert' };

/** A challenge problem as the coding workspace expects a question. */
export function asQuestion(p) {
  const ex = p.examples || [];
  return {
    id: p.questionId, title: p.title, difficulty: p.difficulty, statement: p.statement, problemDescription: p.statement,
    inputFormat: p.inputFormat, outputFormat: p.outputFormat,
    example1: ex[0] ? { input: ex[0].input, output: ex[0].expected } : undefined,
    example2: ex[1] ? { input: ex[1].input, output: ex[1].expected } : undefined,
    testCases: ex.map((t, i) => ({ id: t.id || `${p.id}-ex${i + 1}`, input: t.input, expected: t.expected, hidden: false }))
  };
}

function statusLine(c) {
  if (!c) return '<span class="pill">Not prepared yet this week</span>';
  switch (c.state) {
    case 'DRAFT': return '<span class="pill orange">Being prepared</span>';
    case 'UPCOMING': return `<span class="pill blue">Starts ${esc(when(c.startsAt))}</span>`;
    case 'RUNNING': return `<span class="pill green">Running now, ends ${esc(when(c.endsAt))}</span>`;
    case 'FROZEN': return `<span class="pill green">Last minutes, ends ${esc(when(c.endsAt))}</span>`;
    default: return '<span class="pill">Finished. The problems stay open for practice.</span>';
  }
}

function problemRow(c, p, mine) {
  const result = mine?.problems.find(x => x.questionId === p.questionId);
  const badge = result?.solved ? `<span class="pill green">✓ Solved at minute ${esc(result.atMinute)}</span>` : result?.attempts ? `<span class="pill orange">${esc(result.attempts)} tries so far</span>` : '';
  return `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;border-top:1px solid var(--line);padding-top:8px">
    <span class="pill ${LEVEL[p.difficulty] || ''}">${esc(LEVEL_NAMES[p.difficulty] || p.difficulty)}</span><strong>${esc(p.title)}</strong>${badge}
    <button class="btn btn-sm wc-solve" data-id="${esc(c.id)}" data-q="${esc(p.questionId)}">${c.state === 'ENDED' ? 'Practise' : 'Solve'}</button></div>`;
}

function labBlock(l, mine) {
  const c = l.current;
  const live = c && (c.state === 'RUNNING' || c.state === 'FROZEN');
  const action = live && !c.entered ? `<button class="btn wc-enter" data-id="${esc(c.id)}">Enter the challenge</button>`
    : c && c.state === 'UPCOMING' && !c.entered ? `<button class="btn btn-light wc-enter" data-id="${esc(c.id)}">Register now</button>`
      : c?.entered ? '<span class="pill green">You are in</span>' : '';
  return `<div class="panel" style="display:grid;gap:10px">
    <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><div class="panel-title" style="margin:0">${esc(l.lab)}</div>${statusLine(c)}${action}</div>
    <small style="color:var(--muted)">Every ${esc(l.slotText)} (India time). Three problems from experiments you have already done: Easy (like your lab exercises), Intermediate (like HackerRank or LeetCode) and Expert (placement test style).</small>
    ${c ? c.problems.map(p => problemRow(c, p, mine[c.id])).join('') : ''}
    ${c && c.state !== 'DRAFT' ? `<div><button class="btn btn-sm btn-light wc-board" data-id="${esc(c.id)}">Leaderboard</button></div><div class="wc-board-box" data-id="${esc(c.id)}"></div>` : ''}
    ${l.past.length ? `<small style="color:var(--muted)">Earlier weeks: ${l.past.map(x => `<a href="#" class="wc-past" data-id="${esc(x.id)}">${esc(x.weekKey)}</a>`).join(', ')}</small>` : ''}
  </div>`;
}

/** `openProblem({ challenge, questionId, questions })` opens the coding workspace. */
export async function renderStudentChallenges({ openProblem }) {
  let data;
  try { data = await request('/api/student/challenges'); } catch (err) { toast(err.message, 'error'); return; }
  // Your own results, for the challenges you entered.
  const mine = {};
  await Promise.all(data.labs.filter(l => l.current?.entered).map(async l => {
    try { mine[l.current.id] = (await request(`/api/challenges/${encodeURIComponent(l.current.id)}`)).me; } catch { /* the page still works without it */ }
  }));
  const byId = Object.fromEntries(data.labs.filter(l => l.current).map(l => [l.current.id, l.current]));

  $('#page').innerHTML = `
    <div class="welcome"><div>
      <div class="eyebrow">PRACTICE</div>
      <h1 class="h1">Weekly coding challenges</h1>
      <p class="sub">Once a week, like CodeChef. Solve more problems to climb the leaderboard; a faster correct answer is better, and each wrong try before it adds 20 minutes. This is for practice and is not part of your marks.</p>
    </div></div>
    <div style="display:grid;gap:14px">
      ${data.labs.length ? data.labs.map(l => labBlock(l, mine)).join('') : '<div class="panel"><p style="margin:0;color:var(--muted)">You are not in a lab yet.</p></div>'}
    </div>`;

  const open = async (challenge, questionId) => {
    const questions = challenge.problems.map(asQuestion);
    openProblem({ challenge, questionId, questions });
  };
  $$('.wc-enter').forEach(b => { b.onclick = async () => {
    b.disabled = true;
    try { await request(`/api/challenges/${encodeURIComponent(b.dataset.id)}/enter`, { method: 'POST' }); toast('You are in. Good luck!', 'success'); } catch (err) { toast(err.message, 'error'); }
    renderStudentChallenges({ openProblem });
  }; });
  $$('.wc-solve').forEach(b => { b.onclick = () => open(byId[b.dataset.id], b.dataset.q); });
  $$('.wc-board').forEach(b => { b.onclick = async () => {
    try {
      const board = await request(`/api/challenges/${encodeURIComponent(b.dataset.id)}/standings`);
      $$('.wc-board-box').find(x => x.dataset.id === b.dataset.id).innerHTML = boardTable(board);
    } catch (err) { toast(err.message, 'error'); }
  }; });
  $$('.wc-past').forEach(a => { a.onclick = async e => {
    e.preventDefault();
    try {
      const { challenge } = await request(`/api/challenges/${encodeURIComponent(a.dataset.id)}`);
      if (challenge.problems.length) open(challenge, challenge.problems[0].questionId);
    } catch (err) { toast(err.message, 'error'); }
  }; });
}
