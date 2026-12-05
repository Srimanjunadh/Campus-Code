// Faculty: the lab timetable that opens one syllabus experiment at a time, and the
// Completed / Re-practice decisions. Passing the tests never completes an experiment;
// only a faculty decision here does.
import { mathText } from './math.mjs';
import { esc } from './view-helpers.mjs';
import { exampleTimetable, periodStrip } from './timetable-example.mjs';
import { openLabRecord, downloadMarksSheet } from './lab-record-screen.mjs';
import { splitLine } from './regulations-screen.mjs';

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

const EVENT_TEXT = { TAB_SWITCH: 'left the exam tab', PASTE_ATTEMPT: 'tried to paste', FULLSCREEN_EXIT: 'left full screen', COPY_ATTEMPT: 'tried to copy' };

const LEVEL_NAMES = { EASY: 'Easy', MEDIUM: 'Intermediate', HARD: 'Expert' };
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const STATE_TEXT = { DRAFT: ['orange', 'Being prepared'], UPCOMING: ['blue', 'Ready, starts soon'], RUNNING: ['green', 'Running now'], FROZEN: ['green', 'Running (leaderboard frozen)'], ENDED: ['', 'Finished'] };

/** The leaderboard table, for faculty here and for students in the challenges screen. */
export function boardTable(board) {
  if (!board.rows.length) return '<p style="margin:0;color:var(--muted)">Nobody has entered yet.</p>';
  const ids = board.questionIds;
  // A Global Contest board says which college each student is from.
  const college = board.rows.some(r => 'college' in r);
  return `<div style="overflow-x:auto"><table class="table" style="width:100%"><thead><tr><th>Rank</th><th>Student</th>${college ? '<th>College</th>' : ''}<th>Solved</th><th>Penalty</th>${ids.map((_, i) => `<th>P${i + 1}</th>`).join('')}</tr></thead><tbody>
    ${board.rows.map(r => `<tr><td>${esc(r.rank)}</td><td>${r.rollNumber ? `${esc(r.rollNumber)} ` : ''}${esc(r.name)}</td>${college ? `<td>${esc(r.college)}</td>` : ''}<td>${esc(r.solved)}</td><td>${esc(r.penalty)}</td>
      ${ids.map(id => { const p = r.problems[id]; return `<td>${p?.solved ? `<span class="pill green">✓ ${esc(p.atMinute)}′${p.wrongBefore ? ` (+${esc(p.wrongBefore)})` : ''}</span>` : p?.attempts ? `<span class="pill orange">−${esc(p.attempts)}</span>` : ''}</td>`; }).join('')}</tr>`).join('')}
  </tbody></table></div>${board.frozen ? '<small style="color:var(--muted)">The leaderboard is frozen for the last minutes. Your own results still update.</small>' : ''}`;
}

function challengePanel(c, experiments) {
  const expTitle = Object.fromEntries(experiments.map(e => [e.id, `${e.number}. ${e.title}`]));
  const cur = c.current;
  const editable = cur && Date.parse(cur.startsAt) > Date.now();
  const [pill, label] = cur ? STATE_TEXT[cur.state] || ['', cur.state] : ['', ''];
  const problem = p => `<div style="border-top:1px solid var(--line);padding-top:8px;display:grid;gap:6px">
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="pill ${p.difficulty === 'EASY' ? 'green' : p.difficulty === 'MEDIUM' ? 'blue' : 'orange'}">${esc(LEVEL_NAMES[p.difficulty] || p.difficulty)}</span>
      <strong>${esc(p.title || 'Being written')}</strong><small style="color:var(--muted)">from ${esc(expTitle[p.experimentId] || 'an experiment')}</small>
      ${p.status === 'READY' ? '' : `<span class="pill orange">${esc(p.error || 'Waiting for the AI')}</span>`}</div>
    ${p.statement ? `<details><summary style="cursor:pointer;font-size:12.5px">Read the problem</summary><p style="white-space:pre-wrap;font-size:12.5px">${mathText(p.statement)}</p>
      <small>Input: ${esc(p.inputFormat)}<br>Output: ${esc(p.outputFormat)}</small></details>` : ''}
    ${editable ? `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:12.5px">Swap for a new problem from
      <select class="wc-swap-exp" data-id="${esc(p.id)}">${c.covered.map(e => `<option value="${esc(e.id)}" ${e.id === p.experimentId ? 'selected' : ''}>${esc(e.number)}. ${esc(e.title)}</option>`).join('')}</select>
      <button class="btn btn-sm btn-light wc-swap" data-challenge="${esc(cur.id)}" data-id="${esc(p.id)}">Swap</button></div>` : ''}
  </div>`;
  return `<div class="panel" style="display:grid;gap:12px">
    <div class="panel-title">Weekly coding challenge</div>
    <p style="margin:0;font-size:12.5px;color:var(--muted)">Once a week, like CodeChef: the AI writes three problems from experiments the class has already done, with hidden test cases. Easy is like the lab exercises, Intermediate is like HackerRank, HackerEarth or LeetCode, and Expert is placement preparation, like company written tests. Students enter, solve, and see a live leaderboard (frozen for the last 15 minutes). It builds skill and is not part of marks. It is prepared by itself every Monday.</p>
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">
      <label style="display:grid;gap:4px;font-size:12.5px">Day <select id="wc-day">${DAYS.map((d, i) => `<option value="${i}" ${c.slot.day === i ? 'selected' : ''}>${d}</option>`).join('')}</select></label>
      <label style="display:grid;gap:4px;font-size:12.5px">Starts (India time) <input id="wc-time" type="time" value="${esc(c.slot.time)}"></label>
      <label style="display:grid;gap:4px;font-size:12.5px">Length <select id="wc-len">${[60, 90, 120, 180].map(m => `<option value="${m}" ${c.slot.minutes === m ? 'selected' : ''}>${m} minutes</option>`).join('')}</select></label>
      <button class="btn btn-sm btn-light" id="wc-slot-save">Save time</button>
    </div>
    ${cur ? `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><strong>This week</strong><span class="pill ${pill}">${esc(label)}</span>
        <small style="color:var(--muted)">${esc(when(cur.startsAt))} · ${esc(cur.entrantCount)} entered</small>
        ${cur.state === 'DRAFT' ? '<button class="btn btn-sm" id="wc-prepare">Try writing the problems again</button>' : ''}
        <button class="btn btn-sm btn-light" id="wc-board" data-id="${esc(cur.id)}">Show leaderboard</button></div>
      ${cur.problems.map(problem).join('')}
      <div id="wc-board-box"></div>`
    : c.covered.length
      ? `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><small style="color:var(--muted)">This week's challenge (${esc(when(c.window.startsAt))}) is not prepared yet.</small>
          ${Date.parse(c.window.endsAt) > Date.now() ? '<button class="btn btn-sm" id="wc-prepare">Prepare it now</button>' : ''}</div>`
      : '<p style="margin:0;color:var(--muted)">The first challenge is prepared after the first lab session has finished.</p>'}
    ${c.aiReady ? '' : '<small style="color:var(--muted)">The AI is not set up on this server yet, so problems cannot be written.</small>'}
    ${c.past.length ? `<small style="color:var(--muted)">Earlier: ${c.past.map(x => `${esc(x.weekKey)} (${esc(x.entrantCount)} entered)`).join(', ')}</small>` : ''}
  </div>`;
}

function similarList(r) {
  const found = r.experiments.filter(e => e.pairs.length);
  if (!found.length) return `<p style="margin:0;color:var(--muted)">No pairs at ${esc(r.threshold)}% or more. Compared ${esc(r.experiments.reduce((t, e) => t + e.compared, 0))} pieces of lab work.</p>`;
  const who = x => `${esc(x.rollNumber || '')} ${esc(x.name || '')}`.trim();
  return found.map(e => `<div style="border-top:1px solid var(--line);padding-top:8px;display:grid;gap:6px">
    <strong style="font-size:13px">${esc(e.number)}. ${esc(e.title)}</strong>
    ${e.pairs.map(p => `<details><summary style="cursor:pointer;font-size:12.5px"><span class="pill ${p.similarityPct >= 95 ? 'orange' : 'blue'}">${esc(p.similarityPct)}% alike</span> ${who(p.left)} and ${who(p.right)}</summary>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:8px;margin-top:6px">
        ${[p.left, p.right].map(x => `<div><small>${who(x)}</small>${pre(x.code)}</div>`).join('')}
      </div></details>`).join('')}
  </div>`).join('');
}

function examinerPicker(x, choices) {
  if (x.kind !== 'EXTERNAL') return '';
  const named = x.examiners.length ? x.examiners.map(e => esc(e.name)).join(', ') : 'none yet';
  if (x.finalizedAt) return `<small>External examiner: ${named}. <span class="pill green">Marks finalised</span></small>`;
  if (!choices.length) return `<small style="color:var(--muted)">External examiner: ${named}. Ask your HOD to add an External Examiner account first.</small>`;
  const ids = new Set(x.examiners.map(e => e.id));
  return `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:12.5px"><span>External examiner:</span>
    ${choices.map(c => `<label style="display:flex;gap:4px;align-items:center"><input type="checkbox" class="ex-examiner" data-exam="${esc(x.id)}" value="${esc(c.id)}" ${ids.has(c.id) ? 'checked' : ''}> ${esc(c.name)}</label>`).join('')}
    <button class="btn btn-sm btn-light ex-examiners-save" data-id="${esc(x.id)}">Save examiners</button></div>`;
}

function examBlock(x, choices = []) {
  const future = Date.parse(x.startsAt) > Date.now();
  const rows = x.results.map(r => {
    const events = Object.entries(r.events).map(([k, n]) => `${n}× ${EVENT_TEXT[k] || k}`).join(', ');
    const mark = `<strong>${esc(r.mark)}/${esc(r.outOf)}</strong>${r.moderated ? ` <span class="pill blue" title="${esc(r.moderationReason || '')}">examiner changed from ${esc(r.autoMark)}</span>` : ''}`;
    return `<tr><td>${esc(r.rollNumber)} ${esc(r.name)}</td><td>${esc(r.experiment)}</td><td>${esc(r.bestPct)}%</td><td>${mark}</td><td>${events ? `<span class="pill orange">${esc(events)}</span>` : '<small style="color:var(--muted)">none</small>'}</td></tr>`;
  }).join('');
  return `<div style="border-top:1px solid var(--line);padding-top:10px;display:grid;gap:8px">
    <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><strong>${x.kind === 'INTERNAL' ? 'Internal' : 'External'} exam${x.className ? ` · ${esc(x.className)}` : ''}</strong>
      <small style="color:var(--muted)">${esc(when(x.startsAt))} · ${esc(x.durationMinutes)} minutes · ${esc(x.marks)} marks${x.partialMarks ? ', partial marks' : ', all or nothing'}</small>
      ${future ? `<button class="btn btn-sm btn-light ex-cancel" data-id="${esc(x.id)}">Cancel</button>` : ''}</div>
    ${examinerPicker(x, choices)}
    ${x.results.length ? `<div style="overflow-x:auto"><table class="table" style="width:100%"><thead><tr><th>Student</th><th>Experiment drawn</th><th>Best run</th><th>Mark</th><th>Proctoring</th></tr></thead><tbody>${rows}</tbody></table></div>` : ''}
  </div>`;
}

function vivaRow(v) {
  const status = v.mark ? `<span class="pill green">Confirmed ${esc(v.mark.value)}/5</span>` : v.suggestedMark !== null ? `<span class="pill orange">Suggested ${esc(v.suggestedMark)}/5</span>` : '<span class="pill orange">Needs your mark</span>';
  const edit = v.mark ? '' : `<input type="number" class="vv-mark" data-id="${esc(v.id)}" min="0" max="5" step="0.5" value="${v.suggestedMark ?? ''}" style="width:60px">
      <input class="vv-note" data-id="${esc(v.id)}" placeholder="Reason, if you change the mark" style="width:220px">
      <button class="btn btn-sm btn-light vv-save" data-id="${esc(v.id)}">Confirm</button>`;
  return `<details style="border-top:1px solid var(--line);padding-top:8px">
    <summary style="cursor:pointer;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><strong>${esc(v.rollNumber)} ${esc(v.name)}</strong><small style="color:var(--muted)">${esc(v.experiment)} · ${v.answered} of ${v.asked} answered</small>${status}</summary>
    <div style="display:grid;gap:8px;margin-top:8px">
      ${v.feedback ? `<p style="margin:0;font-size:12.5px"><em>${esc(v.feedback)}</em></p>` : ''}
      ${v.transcript.map((t, i) => `<div style="font-size:12.5px"><strong>${i + 1}. ${esc(t.q)}</strong>${t.score !== undefined ? ` <span class="pill">${esc(t.score)}</span>` : ''}<div style="color:var(--muted)">${esc(t.a || '(no answer)')}</div></div>`).join('')}
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">${edit}</div>
    </div>
  </details>`;
}

function kindPick(e, kinds) {
  if (!kinds.length) return '';
  return `<select class="ak-kind" data-id="${esc(e.id)}" title="How this experiment is checked" style="font-size:12.5px">${kinds.map(x => `<option value="${esc(x.id)}" ${x.id === e.kind ? 'selected' : ''}>${esc(x.label)}</option>`).join('')}</select>`;
}

function keyRow(e, kinds = []) {
  const k = e.key;
  if (e.kind === 'MANUAL') {
    return `<div style="border-top:1px solid var(--line);padding-top:10px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><strong>${esc(e.number)}. ${esc(e.title)}</strong>${kindPick(e, kinds)}<small style="color:var(--muted)">No test cases. Students submit their work and you mark it Completed or Re-practice.</small></div>`;
  }
  const pill = { READY: 'green', NEEDS_FACULTY: 'orange', FAILED: 'red' }[k.status] || '';
  const build = ['NOT_STARTED', 'FAILED'].includes(k.status) ? `<button class="btn btn-sm btn-light ak-build" data-id="${esc(e.id)}">Prepare now</button>` : '';
  const ready = k.status === 'READY' ? `<small style="color:var(--muted)">${k.caseCount} test cases · ${k.studentsAssigned} student${k.studentsAssigned === 1 ? '' : 's'} ha${k.studentsAssigned === 1 ? 's' : 've'} theirs</small>` : '';
  const head = `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><strong>${esc(e.number)}. ${esc(e.title)}</strong>${kindPick(e, kinds)}<span class="pill ${pill}">${esc(KEY_TEXT[k.status] || k.status)}</span>${ready}${build}</div>`;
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
  let info, grid, keys, vivas, exams, challenge;
  try {
    [info, grid, keys, vivas, exams, challenge] = await Promise.all([
      request(`/api/faculty/labs/${encodeURIComponent(labId)}/sessions`),
      request(`/api/faculty/labs/${encodeURIComponent(labId)}/progress`),
      request(`/api/faculty/labs/${encodeURIComponent(labId)}/answer-keys`),
      request(`/api/faculty/labs/${encodeURIComponent(labId)}/vivas`),
      request(`/api/faculty/labs/${encodeURIComponent(labId)}/exams`),
      request(`/api/faculty/labs/${encodeURIComponent(labId)}/challenge`)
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

  const slotRows = info.timetable ? info.timetable.slots.map(g => `<tr><td>${esc(g.day)}</td><td>${esc(g.start)} to ${esc(g.end)}</td><td>${g.batches.map(esc).join(', ')}</td></tr>`).join('') : '';
  box.innerHTML = `
    <div class="panel" style="display:grid;gap:10px">
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><div class="panel-title" style="margin:0">Ready for lab day?</div>
        <button class="btn btn-sm btn-light" id="rd-check">Run the checks</button></div>
      <small style="color:var(--muted)">Before a session or an exam: checks the syllabus, test cases, students, code runner (with a real test run), backup runner, AI and the database.</small>
      <div id="rd-box"></div>
    </div>

    <div class="panel" style="display:grid;gap:12px">
      <div class="panel-title">Lab timetable</div>
      <p style="margin:0;font-size:12.5px;color:var(--muted)">Paste the lab timetable, one row per batch and weekly slot: <code>batch, day, start, end</code>. Each batch gets one session per experiment at its own slots, so the lab opens only for the batches timetabled at that time. Batches: ${info.classes.map(c => esc(c.name)).join(', ') || 'none enrolled yet'}.</p>
      ${slotRows ? `<table class="table" style="width:100%"><thead><tr><th>Day</th><th>Time</th><th>Batches</th></tr></thead><tbody>${slotRows}</tbody></table>` : ''}
      <details style="font-size:12.5px">
        <summary style="cursor:pointer;font-weight:600">How to fill it in: an example week of 8 periods</summary>
        <div style="display:grid;gap:8px;margin-top:8px">
          <p style="margin:0;color:var(--muted)">Write one row for each batch and each lab it has in the week. A lab is usually 3 periods back to back: its start is the first period's start, its end is the last period's end (for periods 1 to 3, <code>09:00</code> to <code>11:40</code>). A batch with two labs a week has two rows. Days are Mon to Sat, no Sundays. Times can be <code>13:20</code> or <code>1:20 PM</code>. Lines starting with <code>#</code> are notes and are skipped.</p>
          ${periodStrip(esc)}
          <small style="color:var(--muted)">Break 10:40 to 10:50, lunch 12:30 to 13:20. Use your college's own period times if they differ.</small>
          <pre id="tt-example" style="margin:0;padding:8px;border:1px solid rgba(127,127,127,.35);border-radius:6px;font-size:12px;white-space:pre-wrap;overflow-wrap:anywhere">${esc(exampleTimetable(info.classes.map(c => c.name)))}</pre>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-sm btn-light" id="tt-use-example" type="button">Use this example</button>
            <button class="btn btn-sm btn-light" id="tt-download-example" type="button">Download example CSV</button>
          </div>
        </div>
      </details>
      <textarea id="tt-csv" rows="5" style="width:100%;font-family:monospace;font-size:12.5px" placeholder="batch,day,start,end&#10;${esc(info.classes[0]?.name || 'Batch 1')},Mon,09:00,12:00&#10;${esc(info.classes[1]?.name || 'Batch 2')},Mon,13:00,16:00"></textarea>
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">
        <label style="display:grid;gap:4px;font-size:12.5px">Sessions start from <input id="tt-from" type="date"></label>
        <label class="btn btn-sm btn-light" style="cursor:pointer">Load CSV file<input id="tt-file" type="file" accept=".csv,text/csv" style="display:none"></label>
        <button class="btn" id="tt-upload">Make sessions from timetable</button>
      </div>
    </div>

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
      ${Object.keys(info.missed || {}).length ? `<div style="display:grid;gap:6px;border-top:1px solid var(--line);padding-top:10px">
        <strong style="font-size:13px">Students who missed a session</strong>
        <small style="color:var(--muted)">They did not work on the experiment in its lab session and have no make-up yet. Plan one: their names are picked for you, then choose a time.</small>
        ${Object.entries(info.missed).map(([expId, ids]) => `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:12.5px">
          <span>${esc(expTitle[expId] || 'Experiment')}: ${ids.length} student${ids.length === 1 ? '' : 's'} (${esc(ids.map(id => info.students.find(x => x.id === id)?.rollNumber || '').filter(Boolean).join(', '))})</span>
          <button class="btn btn-sm btn-light ls-plan-makeup" data-exp="${esc(expId)}" data-ids="${esc(ids.join(','))}">Plan make-up</button></div>`).join('')}
      </div>` : ''}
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
      <p style="margin:0;font-size:12.5px;color:var(--muted)">The AI prepares each experiment's test cases by itself. It writes three separate answer programs and compares their outputs. You only step in when they disagree: pick the column of outputs that is right. SQL labs run on a small sample database, shell labs run as bash scripts, and labs like socket programs or Packet Tracer are checked by you.</p>
      ${keys.experiments.map(e => keyRow(e, keys.kinds || [])).join('')}
    </div>

    ${challengePanel(challenge, info.experiments)}

    <div class="panel" style="display:grid;gap:12px">
      <div class="panel-title">Exams</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">
        <label style="display:grid;gap:4px;font-size:12.5px">End semester exams start on <input id="ex-endsem" type="date" value="${esc((exams.endSemesterStartsAt || '').slice(0, 10))}"></label>
        <button class="btn btn-sm btn-light" id="ex-endsem-save">Save date</button>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">
        <label style="display:grid;gap:4px;font-size:12.5px">Exam
          <select id="ex-kind"><option value="INTERNAL">Internal</option><option value="EXTERNAL">External</option></select>
        </label>
        <label style="display:grid;gap:4px;font-size:12.5px">For
          <select id="ex-who"><option value="ALL">Every student, at one time</option>${exams.hasTimetable ? '<option value="SLOTS" selected>Each batch in its own timetable slot</option>' : ''}${info.classes.map(c => `<option value="${esc(c.id)}">${esc(c.name)} only</option>`).join('')}</select>
        </label>
        <label style="display:grid;gap:4px;font-size:12.5px" id="ex-start-wrap">Starts <input id="ex-start" type="datetime-local"></label>
        <label style="display:grid;gap:4px;font-size:12.5px" id="ex-from-wrap">From date <input id="ex-from" type="date"></label>
        <label style="display:grid;gap:4px;font-size:12.5px">Length
          <select id="ex-len"><option value="60">1 hour</option><option value="120">2 hours</option><option value="180" selected>3 hours</option></select>
        </label>
        <label style="display:grid;gap:4px;font-size:12.5px">Marks <input id="ex-marks" type="number" min="1" max="100" value="20" style="width:70px"></label>
        <label style="font-size:12.5px;display:flex;gap:6px;align-items:center"><input id="ex-partial" type="checkbox" checked> Partial marks</label>
        <button class="btn" id="ex-add">Schedule exam</button>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">
        <label style="display:grid;gap:4px;font-size:12.5px">Marks follow
          <select id="ex-reg">${exams.regulationChoices.map(r => `<option value="${esc(r.id)}"${r.id === exams.regulation.id ? ' selected' : ''}>${esc(r.name)}</option>`).join('')}</select>
        </label>
        <button class="btn btn-sm btn-light" id="ex-reg-save">Save</button>
        <button class="btn btn-sm btn-light" id="ex-marks-csv">Download marks sheet (CSV)</button>
      </div>
      <small style="color:var(--muted)">${esc(exams.regulation.name)}: ${esc(splitLine(exams.regulation))}</small>
      <p style="margin:0;font-size:12.5px;color:var(--muted)">The internal exam comes after the syllabus is complete (after the last lab session). The external exam comes after the internal exam and before the end semester exams. Each student draws one experiment and gets their own test cases. Each exam opens and closes by itself at the set time. A batch exam is only for that batch; slot-wise exams put each batch's exam at its first timetable slot on or after the date.</p>
      ${exams.exams.map(x => examBlock(x, exams.examinerChoices || [])).join('') || '<p style="margin:0;color:var(--muted)">No exams scheduled yet.</p>'}
    </div>

    <div class="panel" style="display:grid;gap:12px">
      <div class="panel-title">Similar code</div>
      <p style="margin:0;font-size:12.5px;color:var(--muted)">Compares each student's latest lab-session code with their classmates', by the shape of the code, so renaming variables does not hide it. A high figure is a reason to talk with the students, not proof of copying.</p>
      <div><button class="btn btn-sm btn-light" id="sim-check">Check for similar code</button></div>
      <div id="sim-box"></div>
    </div>

    <div class="panel" style="display:grid;gap:12px">
      <div class="panel-title">Viva marks</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
        <label style="font-size:12.5px">Questions per viva <input id="vv-count" type="number" min="5" max="10" value="${vivas.questionCount}" style="width:60px"></label>
        <button class="btn btn-sm btn-light" id="vv-count-save">Save</button>
        ${vivas.vivas.some(v => !v.mark && v.suggestedMark !== null) ? '<button class="btn btn-sm" id="vv-accept">Accept all suggested marks</button>' : ''}
      </div>
      <p style="margin:0;font-size:12.5px;color:var(--muted)">After a student passes all test cases, the AI asks about their own code and suggests a mark out of 5. Marks count only after you accept them. Open a row to read the answers.</p>
      ${vivas.vivas.length ? vivas.vivas.map(vivaRow).join('') : '<p style="margin:0;color:var(--muted)">No vivas finished yet.</p>'}
    </div>

    <div class="panel" style="display:grid;gap:12px">
      <div class="panel-title">Progress &amp; approvals</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">
        <label style="display:grid;gap:4px;font-size:12.5px">Lab record of
          <select id="lr-student">${info.students.map(s => `<option value="${esc(s.id)}">${esc(s.rollNumber)} ${esc(s.name)}</option>`).join('')}</select>
        </label>
        <button class="btn btn-sm btn-light" id="lr-open">Open lab record</button>
        <button class="btn btn-sm btn-light" id="lr-marks">Change record marks</button>
      </div>
      <div id="lr-marks-box"></div>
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

  $$('.ak-kind').forEach(sel => { sel.onchange = async () => {
    sel.disabled = true;
    try {
      await request(`/api/faculty/experiments/${encodeURIComponent(sel.dataset.id)}/kind`, { method: 'PUT', body: JSON.stringify({ kind: sel.value }) });
      toast(sel.value === 'MANUAL' ? 'Saved. You will check this experiment yourself.' : 'Saved. New test cases are being prepared.', 'success');
      load(labId);
    } catch (err) { toast(err.message, 'error'); load(labId); }
  }; });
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

  $('#wc-slot-save').onclick = async () => {
    try {
      const { slotText } = await request(`/api/faculty/labs/${encodeURIComponent(labId)}/challenge/slot`, { method: 'PUT', body: JSON.stringify({ day: Number($('#wc-day').value), time: $('#wc-time').value, minutes: Number($('#wc-len').value) }) });
      toast(`Weekly challenge: ${slotText}.`, 'success');
      load(labId);
    } catch (err) { toast(err.message, 'error'); }
  };
  if ($('#wc-prepare')) $('#wc-prepare').onclick = async () => {
    const b = $('#wc-prepare');
    b.disabled = true;
    b.textContent = 'Writing problems… (a few minutes)';
    try { await request(`/api/faculty/labs/${encodeURIComponent(labId)}/challenge/prepare`, { method: 'POST' }); toast("This week's challenge is ready.", 'success'); } catch (err) { toast(err.message, 'error'); }
    load(labId);
  };
  $$('.wc-swap').forEach(b => { b.onclick = async () => {
    const pick = $$('.wc-swap-exp').find(x => x.dataset.id === b.dataset.id);
    b.disabled = true;
    b.textContent = 'Writing a new problem…';
    try {
      await request(`/api/faculty/challenges/${encodeURIComponent(b.dataset.challenge)}/problems/${encodeURIComponent(b.dataset.id)}/swap`, { method: 'POST', body: JSON.stringify({ experimentId: pick?.value || null }) });
      toast('Problem swapped.', 'success');
    } catch (err) { toast(err.message, 'error'); }
    load(labId);
  }; });
  if ($('#wc-board')) $('#wc-board').onclick = async () => {
    try {
      const board = await request(`/api/challenges/${encodeURIComponent($('#wc-board').dataset.id)}/standings`);
      $('#wc-board-box').innerHTML = boardTable(board);
    } catch (err) { toast(err.message, 'error'); }
  };
  $('#ex-endsem-save').onclick = async () => {
    const v = $('#ex-endsem').value;
    try {
      await request(`/api/faculty/labs/${encodeURIComponent(labId)}/end-semester`, { method: 'PUT', body: JSON.stringify({ startsAt: v ? new Date(`${v}T00:00:00`).toISOString() : null }) });
      toast(v ? 'Saved. The external exam must finish before this date.' : 'Date cleared.', 'success');
      load(labId);
    } catch (err) { toast(err.message, 'error'); }
  };
  const syncExamWho = () => {
    const slots = $('#ex-who').value === 'SLOTS';
    $('#ex-start-wrap').style.display = slots ? 'none' : 'grid';
    $('#ex-from-wrap').style.display = slots ? 'grid' : 'none';
  };
  $('#ex-who').onchange = syncExamWho;
  syncExamWho();
  $('#ex-add').onclick = async () => {
    const who = $('#ex-who').value;
    const slots = who === 'SLOTS';
    if (slots ? !$('#ex-from').value : !$('#ex-start').value) return toast(slots ? 'Choose the date the exams start from.' : 'Choose when the exam starts.', 'error');
    const when = slots ? { byTimetable: true, fromDate: $('#ex-from').value } : { startsAt: new Date($('#ex-start').value).toISOString(), classId: who === 'ALL' ? null : who };
    try {
      const made = await request(`/api/faculty/labs/${encodeURIComponent(labId)}/exams`, { method: 'POST', body: JSON.stringify({ kind: $('#ex-kind').value, ...when, durationMinutes: Number($('#ex-len').value), marks: Number($('#ex-marks').value), partialMarks: $('#ex-partial').checked }) });
      toast(made.exams?.length > 1 ? `${made.exams.length} batch exams scheduled, each in its own slot. They open by themselves.` : 'Exam scheduled. It opens by itself at that time.', 'success');
      load(labId);
    } catch (err) { toast(err.message, 'error'); }
  };
  $$('.ex-examiners-save').forEach(b => { b.onclick = async () => {
    const examinerIds = $$(`.ex-examiner[data-exam="${b.dataset.id}"]`).filter(c => c.checked).map(c => c.value);
    try { await request(`/api/faculty/lab-exams/${encodeURIComponent(b.dataset.id)}/examiners`, { method: 'PUT', body: JSON.stringify({ examinerIds }) }); toast('Examiners saved.', 'success'); load(labId); } catch (err) { toast(err.message, 'error'); }
  }; });
  $$('.ex-cancel').forEach(b => { b.onclick = async () => {
    try { await request(`/api/faculty/lab-exams/${encodeURIComponent(b.dataset.id)}`, { method: 'DELETE' }); toast('Exam cancelled.', 'success'); load(labId); } catch (err) { toast(err.message, 'error'); }
  }; });

  $('#ex-marks-csv').onclick = () => downloadMarksSheet(labId);
  $('#ex-reg-save').onclick = async () => {
    try {
      await request(`/api/faculty/labs/${encodeURIComponent(labId)}/regulation`, { method: 'PUT', body: JSON.stringify({ regulationId: $('#ex-reg').value }) });
      toast('Saved. The marks sheet now follows this regulation.', 'success');
      load(labId);
    } catch (err) { toast(err.message, 'error'); }
  };
  $('#rd-check').onclick = async () => {
    $('#rd-box').innerHTML = '<small style="color:var(--muted)">Checking…</small>';
    try {
      const r = await request(`/api/faculty/labs/${encodeURIComponent(labId)}/readiness`);
      const ICON = { ok: ['green', '✓'], warn: ['orange', '!'], fail: ['red', '✗'] };
      $('#rd-box').innerHTML = `<div style="display:grid;gap:6px">
        <strong style="font-size:13px">${r.ready ? 'Ready. Nothing will stop students working.' : 'Not ready yet. Fix the items marked ✗ first.'}</strong>
        ${r.checks.map(c => `<div style="display:flex;gap:8px;align-items:flex-start;font-size:12.5px"><span class="pill ${ICON[c.level][0]}">${ICON[c.level][1]}</span>
          <div><div>${esc(c.title)}</div>${c.detail ? `<small style="color:var(--muted)">${esc(c.detail)}</small>` : ''}${c.fix ? `<div><small><strong>Fix:</strong> ${esc(c.fix)}</small></div>` : ''}</div></div>`).join('')}
      </div>`;
    } catch (err) { toast(err.message, 'error'); $('#rd-box').innerHTML = ''; }
  };
  $('#lr-open').onclick = () => openLabRecord(labId, $('#lr-student').value);
  $('#lr-marks').onclick = () => recordMarksEditor(labId, $('#lr-student').value);
  $('#lr-student').onchange = () => { $('#lr-marks-box').innerHTML = ''; };
  $('#sim-check').onclick = async () => {
    $('#sim-box').innerHTML = '<small style="color:var(--muted)">Comparing…</small>';
    try {
      const r = await request(`/api/faculty/labs/${encodeURIComponent(labId)}/similar`);
      $('#sim-box').innerHTML = similarList(r);
    } catch (err) { toast(err.message, 'error'); $('#sim-box').innerHTML = ''; }
  };
  $('#vv-count-save').onclick = async () => {
    try { await request(`/api/faculty/labs/${encodeURIComponent(labId)}/viva-settings`, { method: 'PUT', body: JSON.stringify({ questions: Number($('#vv-count').value) }) }); toast('Saved. New vivas will use this.', 'success'); } catch (err) { toast(err.message, 'error'); }
  };
  if ($('#vv-accept')) $('#vv-accept').onclick = async () => {
    try { const { accepted } = await request(`/api/faculty/labs/${encodeURIComponent(labId)}/vivas/accept`, { method: 'POST' }); toast(`${accepted} viva mark${accepted === 1 ? '' : 's'} confirmed.`, 'success'); load(labId); } catch (err) { toast(err.message, 'error'); }
  };
  $$('.vv-save').forEach(b => { b.onclick = async () => {
    const id = b.dataset.id;
    const mark = $$('.vv-mark').find(i => i.dataset.id === id).value;
    const note = $$('.vv-note').find(i => i.dataset.id === id).value;
    try { await request(`/api/faculty/vivas/${encodeURIComponent(id)}/mark`, { method: 'POST', body: JSON.stringify({ mark: Number(mark), note }) }); toast('Mark confirmed.', 'success'); load(labId); } catch (err) { toast(err.message, 'error'); }
  }; });

  const syncMode = () => {
    const mode = $('#ls-mode').value;
    $('#ls-class-wrap').style.display = mode === 'MAKEUP' ? 'none' : 'grid';
    $('#ls-exp-wrap').style.display = mode === 'WEEKLY' ? 'none' : 'grid';
    $('#ls-students-wrap').style.display = mode === 'MAKEUP' ? 'grid' : 'none';
  };
  $('#ls-mode').onchange = syncMode;
  syncMode();
  $$('.ls-plan-makeup').forEach(b => { b.onclick = () => {
    $('#ls-mode').value = 'MAKEUP';
    syncMode();
    $('#ls-exp').value = b.dataset.exp;
    const ids = new Set(b.dataset.ids.split(','));
    [...$('#ls-students').options].forEach(o => { o.selected = ids.has(o.value); });
    $('#ls-start').focus();
    toast('Students picked. Choose a start time, then Add to timetable.');
  }; });

  $('#tt-use-example').onclick = () => { $('#tt-csv').value = exampleTimetable(info.classes.map(c => c.name)); toast('Example filled in. Change the days and periods to your own before you upload.'); };
  $('#tt-download-example').onclick = () => {
    const url = URL.createObjectURL(new Blob([exampleTimetable(info.classes.map(c => c.name))], { type: 'text/csv' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'lab-timetable-example.csv' });
    document.body.append(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  };
  $('#tt-file').onchange = async e => { const f = e.target.files[0]; if (f) $('#tt-csv').value = await f.text(); };
  $('#tt-upload').onclick = async () => {
    if (!$('#tt-csv').value.trim()) return toast('Paste the timetable or load the CSV file first.', 'error');
    try {
      const made = await request(`/api/faculty/labs/${encodeURIComponent(labId)}/timetable`, { method: 'POST', body: JSON.stringify({ csv: $('#tt-csv').value, fromDate: $('#tt-from').value || undefined }) });
      toast(`${made.sessions} sessions made for ${made.slots.length} weekly slot${made.slots.length === 1 ? '' : 's'}.`, 'success');
      load(labId);
    } catch (err) { toast(err.message, 'error'); }
  };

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

/**
 * Preparedness and Coding on a student's record pages are filled in automatically; faculty
 * can change them here. An empty box goes back to the automatic mark.
 */
async function recordMarksEditor(labId, studentId) {
  const box = $('#lr-marks-box');
  box.innerHTML = '<small style="color:var(--muted)">Loading…</small>';
  let record;
  try {
    ({ record } = await request(`/api/labs/${encodeURIComponent(labId)}/record?studentId=${encodeURIComponent(studentId)}`));
  } catch (err) { box.innerHTML = ''; return toast(err.message, 'error'); }
  const entries = record.entries.filter(e => e.inRecord);
  if (!entries.length) { box.innerHTML = '<small style="color:var(--muted)">No experiments in this student\'s record yet. An experiment is added after its viva.</small>'; return; }
  const mark = (e, key) => e.evaluation.find(x => x.key === key);
  const input = (e, key) => {
    const m = mark(e, key);
    return `<input type="number" min="0" max="5" step="0.5" style="width:70px" data-exp="${esc(e.experimentId)}" data-key="${key}" value="${m.byFaculty ? esc(m.scored) : ''}" placeholder="${m.auto === null ? '' : esc(m.auto)}" title="Automatic mark: ${m.auto === null ? 'not ready yet' : esc(m.auto)}. Leave empty to use it.">`;
  };
  box.innerHTML = `<div style="margin-top:10px;display:grid;gap:8px">
    <small style="color:var(--muted)">Grey numbers are the automatic marks. Type a mark from 0 to 5 to change it, or leave the box empty to keep the automatic one.</small>
    <table class="table"><thead><tr><th>Exp.</th><th>Preparedness</th><th>Coding</th><th>Testing</th><th>Viva</th><th></th></tr></thead>
    <tbody>${entries.map(e => `<tr>
      <td>${esc(e.number)}</td><td>${input(e, 'preparedness')}</td><td>${input(e, 'coding')}</td>
      <td>${mark(e, 'testing').scored ?? ''}</td><td>${mark(e, 'viva').scored ?? ''}</td>
      <td><button class="btn btn-sm" data-save="${esc(e.experimentId)}">Save</button></td></tr>`).join('')}</tbody></table>
  </div>`;
  box.querySelectorAll('[data-save]').forEach(b => { b.onclick = async () => {
    const value = key => box.querySelector(`input[data-exp="${CSS.escape(b.dataset.save)}"][data-key="${key}"]`).value;
    try {
      await request(`/api/faculty/labs/${encodeURIComponent(labId)}/record-marks`, { method: 'PUT', body: JSON.stringify({ studentId, experimentId: b.dataset.save, preparedness: value('preparedness'), coding: value('coding') }) });
      toast('Marks saved. The lab record shows them now.', 'success');
    } catch (err) { toast(err.message, 'error'); }
  }; });
}
