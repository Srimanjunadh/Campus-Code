// Screens for the features built since the original app shell: contests, the adaptive
// practice path, placement tracks, the spoken viva, parent updates, and the live lab view.
//
// They live here rather than in app.js because that file is already fourteen thousand lines
// and these are seven unrelated screens. Everything shared — request, state, esc, toast —
// comes off window, which is how the inline handlers in app.js already work.

// esc, and the other pure helpers, are imported rather than taken off window: they are the
// same functions app.js uses, they are covered by scripts/test-view-helpers.mjs, and reaching
// through window meant this module could not be loaded outside a browser to be tested at all.
import { esc, figure, ratioPct, plural, formatTimeAgo } from './view-helpers.mjs';
import { ringMarkup, initials, tileColour, abbreviation } from './ui-theme.mjs';
export { esc, figure, ratioPct, plural, formatTimeAgo };

const w = () => (typeof window !== 'undefined' ? window : {});
const request = (...a) => w().request(...a);
const toast = (...a) => w().toast(...a);
const page = html => { w().$('#page').innerHTML = html; };
const state = () => w().state;

const fail = (title, err) => page(`
  <div class="welcome"><div><h1 class="h1">${esc(title)}</h1></div></div>
  <div class="panel"><p style="color:var(--muted);margin:0">
    ${esc(err?.message || 'Something went wrong loading this.')}
  </p></div>
`);

const empty = text => `<div class="empty">${esc(text)}</div>`;

const header = (eyebrow, title, sub, action = '') => `
  <div class="welcome">
    <div>
      <div class="eyebrow">${esc(eyebrow)}</div>
      <h1 class="h1">${esc(title)}</h1>
      <p class="sub">${esc(sub)}</p>
    </div>
    ${action}
  </div>
`;

// A line of plain text that explains a rule, rather than a number dressed up as insight.
const note = text => `
  <div class="panel" style="background:#f4f8f8;border:1px solid #e1ebed">
    <p style="margin:0;font-size:13px;line-height:1.6;color:var(--ink)">${text}</p>
  </div>
`;

const when = iso => {
  if (!iso) return '—';
  try { return new Date(iso).toLocaleString(); } catch { return '—'; }
};

// ===========================================================================
// Contests
// ===========================================================================

const CONTEST_PILL = { LIVE: 'green', UPCOMING: 'blue', FINISHED: 'orange' };

export async function renderStudentContests() {
  try {
    const { contests = [] } = await request('/api/contests');
    page(`
      ${header('TIMED COMPETITION', 'Coding contests',
        'Fixed problems, a fixed clock, and a leaderboard that settles when the clock does.')}
      ${contests.length ? `
        <div class="cards" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr))">
          ${contests.map(c => `
            <article class="panel">
              <span class="pill ${CONTEST_PILL[c.state] || 'blue'}">${esc(c.state || 'UPCOMING')}</span>
              <h2 style="font:700 18px Manrope;margin:12px 0 6px">${esc(c.title)}</h2>
              <p style="color:var(--muted);font-size:12.5px;margin:0 0 12px;line-height:1.6">
                ${esc(c.questionIds?.length || 0)} problems ·
                starts ${esc(when(c.startsAt))}
              </p>
              <button class="btn btn-sm contest-open" data-id="${esc(c.id)}">
                ${c.state === 'LIVE' ? 'Enter contest' : c.state === 'FINISHED' ? 'See the results' : 'Details'}
              </button>
            </article>
          `).join('')}
        </div>
      ` : empty('No contests have been set up for your department yet.')}
    `);

    w().$$('.contest-open').forEach(b => {
      b.onclick = () => renderContest(b.dataset.id);
    });
  } catch (err) { fail('Coding contests', err); }
}

export async function renderContest(id) {
  try {
    const data = await request(`/api/contests/${encodeURIComponent(id)}`);
    const contest = data.contest || data;
    const board = data.leaderboard || [];

    page(`
      ${header('CONTEST', contest.title || 'Contest',
        contest.state === 'LIVE' ? 'Live now.' : contest.state === 'FINISHED' ? 'Finished.' : 'Not started yet.',
        '<button class="btn btn-light" id="contest-back">← All contests</button>')}

      ${contest.state === 'UPCOMING' ? note(
        `The problems open at <strong>${esc(when(contest.startsAt))}</strong>. ` +
        'Nothing is visible before then, for everyone equally.'
      ) : ''}

      <div class="panel">
        <h2 style="font:700 16px Manrope;margin:0 0 12px">Leaderboard</h2>
        ${board.length ? `
          <table style="width:100%;border-collapse:collapse;font-size:13px">
            <thead><tr style="text-align:left;color:var(--muted);font-size:11.5px;text-transform:uppercase">
              <th style="padding:8px 6px">#</th><th style="padding:8px 6px">Student</th>
              <th style="padding:8px 6px">Solved</th><th style="padding:8px 6px">Penalty</th>
            </tr></thead>
            <tbody>
              ${board.map((r, i) => `
                <tr style="border-top:1px solid #eef2f3${r.userId === state().user?.id ? ';background:#f4f8f8;font-weight:700' : ''}">
                  <td style="padding:10px 6px">${i + 1}</td>
                  <td style="padding:10px 6px">${esc(r.name || r.userId)}</td>
                  <td style="padding:10px 6px">${esc(r.solved ?? 0)}</td>
                  <td style="padding:10px 6px">${esc(r.penalty ?? 0)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        ` : empty('Nobody has solved anything yet.')}
      </div>
    `);
    w().$('#contest-back').onclick = renderStudentContests;
  } catch (err) { fail('Contest', err); }
}

// ===========================================================================
// The adaptive practice path
// ===========================================================================

const TOPIC_PILL = { strong: 'green', steady: 'blue', shaky: 'orange', untouched: 'purple', rusty: 'orange' };

export async function renderPracticePath() {
  try {
    const data = await request('/api/practice/path');
    const steps = data.steps || [];
    const topics = data.topics || [];

    page(`
      ${header('WHAT TO DO NEXT', 'Your practice path',
        'Chosen from what you have got right and wrong, not from what is popular.')}

      ${data.summary ? note('<strong>' + esc(data.summary) + '</strong>' +
        (data.practisedToday ? ' You have practised today.' : '')) : ''}

      ${steps.length ? `
        <div class="panel">
          ${steps.map((s, i) => `
            <div style="display:flex;gap:14px;align-items:flex-start;padding:14px 0${i ? ';border-top:1px solid #eef2f3' : ''}">
              <div style="flex:0 0 28px;height:28px;border-radius:50%;display:grid;place-items:center;
                          font:700 12px Manrope;
                          background:${i === 0 ? 'var(--teal-primary,#0d7a6f)' : '#eef2f3'};
                          color:${i === 0 ? '#fff' : 'var(--ink)'}">${i + 1}</div>
              <div style="flex:1;min-width:0">
                <div style="font:700 14px Manrope">${esc(s.title)}</div>
                <div style="color:var(--muted);font-size:12px;margin-top:2px">
                  ${esc(s.difficulty || '')} · ${esc(s.topic || '')}${s.attemptedBefore ? ' · you have tried this one before' : ''}
                </div>
                <!-- The reason is the whole point of an ordered path: without it this is just a list. -->
                <div style="font-size:12.5px;margin-top:6px;line-height:1.5">${esc(s.because || '')}</div>
              </div>
              ${i === 0 ? '<button class="btn btn-sm path-start">Start this one</button>' : ''}
            </div>
          `).join('')}
        </div>
      ` : empty('There is not enough practice on your record yet to work out what would help. Try a few problems first.')}

      ${topics.length ? `
        <h2 style="font:700 16px Manrope;margin:22px 0 10px">Where you stand, topic by topic</h2>
        <div class="panel">
          ${topics.map((t, i) => `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;
                        padding:10px 0${i ? ';border-top:1px solid #eef2f3' : ''}">
              <div style="flex:1;min-width:180px">
                <div style="font:700 13.5px Manrope">${esc(t.topic)}</div>
                <div style="color:var(--muted);font-size:12px;margin-top:2px">
                  ${esc(t.solved)} of ${esc(t.attempted)} solved${
                    t.daysSince != null && t.attempted ? ` · last tried ${esc(t.daysSince)} days ago` : ''}
                  ${t.readyFor ? ` · ready for ${esc(t.readyFor)}` : ''}
                </div>
              </div>
              <span class="pill ${TOPIC_PILL[t.state] || 'blue'}">${esc(t.state)}</span>
            </div>
          `).join('')}
        </div>
      ` : ''}
    `);

    w().$$('.path-start').forEach(b => {
      b.onclick = () => { state().view = 'Practice Topics'; w().shell(); };
    });
  } catch (err) { fail('Your practice path', err); }
}

// ===========================================================================
// Placement tracks
// ===========================================================================

export async function renderPlacement() {
  try {
    const data = await request('/api/placement/tracks');
    const tracks = data.tracks || [];
    page(`
      ${header('PLACEMENT PREPARATION', 'Placement tracks',
        'Each track is the kind of round a particular sort of company actually sets.')}

      ${data.meaning ? note(esc(data.meaning)) : ''}

      ${tracks.length ? `
        <div class="cards" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr))">
          ${tracks.map(t => {
            const pct = Math.max(0, Math.min(100, Math.round(t.coveragePct ?? 0)));
            return `
              <article class="panel">
                <span class="pill ${pct === 100 ? 'green' : 'blue'}">${esc(pct)}% covered</span>
                <h2 style="font:700 17px Manrope;margin:12px 0 6px">${esc(t.name)}</h2>
                <p style="color:var(--muted);font-size:12.5px;margin:0 0 14px;line-height:1.6">
                  ${esc(t.blurb || '')}
                </p>
                <div style="height:6px;background:#eef2f3;border-radius:999px;overflow:hidden">
                  <div style="height:100%;width:${pct}%;background:var(--teal-primary,#0d7a6f)"></div>
                </div>
                <div style="font-size:12px;color:var(--muted);margin-top:8px">
                  ${esc(t.coveredAreas ?? 0)} of ${esc(t.totalAreas ?? 0)} areas covered
                </div>
                ${t.nextArea ? `
                  <p style="font-size:12.5px;margin:12px 0 0;line-height:1.5">
                    Next: <strong>${esc(t.nextArea.name)}</strong>
                    <span style="color:var(--muted)">(${esc(t.nextArea.level)})</span>
                  </p>
                ` : `
                  <p style="font-size:12.5px;margin:12px 0 0;color:var(--muted)">
                    Nothing left to cover in this track.
                  </p>
                `}
                <button class="btn btn-sm track-open" data-id="${esc(t.id)}" style="margin-top:12px">Practise this</button>
              </article>
            `;
          }).join('')}
        </div>
      ` : empty('No placement tracks have been set up yet.')}
    `);
    w().$$('.track-open').forEach(b => {
      b.onclick = () => { state().view = 'Practice Topics'; w().shell(); };
    });
  } catch (err) { fail('Placement tracks', err); }
}

// ===========================================================================
// The spoken viva
// ===========================================================================

const VIVA_WORDS = {
  'confident': ['green', 'Spoke about their own code'],
  'partial': ['blue', 'Answered some of it'],
  'unclear': ['orange', 'Needs a conversation'],
  'not-enough': ['purple', 'Too short to show anything']
};

export async function renderStudentVivas() {
  try {
    const data = await request('/api/viva');
    const vivas = data.vivas || [];
    page(`
      ${header('SPOKEN EXAMINATION', 'Your vivas',
        'A short conversation about code you wrote. Every word of it is here.')}

      ${note(esc(data.disclaimer || 'A viva is not a mark. Nothing is recorded against you until a lecturer confirms it.'))}

      ${vivas.length ? vivas.map(v => {
        const [colour, words] = VIVA_WORDS[v.summary?.outcome] || ['blue', 'Not finished'];
        return `
          <div class="panel">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap">
              <div>
                <div style="font:700 15px Manrope">${esc(when(v.startedAt))}</div>
                <div style="color:var(--muted);font-size:12.5px;margin-top:2px">
                  ${esc({ en: 'English', te: 'Telugu', hi: 'Hindi' }[v.language] || v.language)} ·
                  ${esc(v.answers?.length || 0)} of ${esc(v.questions?.length || 0)} answered
                </div>
              </div>
              <span class="pill ${colour}">${esc(v.confirmed ? 'Confirmed: ' + v.confirmed.outcome : words)}</span>
            </div>

            ${v.confirmed ? `
              <p style="font-size:13px;margin:12px 0 0;line-height:1.6">
                Confirmed by <strong>${esc(v.confirmed.lecturerName || 'a lecturer')}</strong>.
                ${v.confirmed.differsFromProvisional ? `
                  They came to a different conclusion from the viva itself, and gave this reason:
                  <em>“${esc(v.confirmed.note)}”</em>
                ` : ''}
              </p>
            ` : `
              <p style="font-size:13px;margin:12px 0 0;line-height:1.6;color:var(--muted)">
                ${esc(v.summary?.meaning || 'This viva has not finished yet.')}
                ${v.summary ? ' A lecturer has not confirmed this.' : ''}
              </p>
            `}

            <details style="margin-top:12px">
              <summary style="cursor:pointer;font-size:12.5px;font-weight:700;color:var(--teal-primary,#0d7a6f)">
                What you were asked, and what was heard
              </summary>
              <div style="margin-top:10px">
                ${(v.questions || []).map(q => {
                  const a = (v.answers || []).find(x => x.questionId === q.id);
                  return `
                    <div style="padding:10px 0;border-top:1px solid #eef2f3">
                      <div style="font-size:13px;font-weight:700">${q.order || ''}. ${esc(q.text)}</div>
                      <div style="font-size:12.5px;color:var(--muted);margin-top:4px">
                        ${a ? esc(a.text || '(nothing was heard)') : '(not answered)'}
                      </div>
                    </div>
                  `;
                }).join('')}
                <p style="font-size:12px;color:var(--muted);margin:10px 0 0;line-height:1.5">
                  If any of this is not what you said, tell your lecturer. The transcript is what
                  the machine heard, not necessarily what you meant.
                </p>
              </div>
            </details>
          </div>
        `;
      }).join('') : empty('You have not had a viva yet.')}
    `);
  } catch (err) { fail('Your vivas', err); }
}

export async function renderFacultyVivas() {
  try {
    const data = await request('/api/viva');
    const vivas = data.vivas || [];
    const waiting = vivas.filter(v => v.summary && !v.confirmed);
    const rest = vivas.filter(v => !waiting.includes(v));

    const card = v => {
      const [colour, words] = VIVA_WORDS[v.summary?.outcome] || ['blue', 'Not finished'];
      return `
        <div class="panel">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap">
            <div>
              <div style="font:700 15px Manrope">${esc(v.studentName || v.studentId)}</div>
              <div style="color:var(--muted);font-size:12.5px;margin-top:2px">
                ${esc(when(v.startedAt))} ·
                ${esc({ en: 'English', te: 'Telugu', hi: 'Hindi' }[v.language] || v.language)} ·
                ${esc(v.answers?.filter(a => a.answered).length || 0)} of ${esc(v.questions?.length || 0)} answered
              </div>
            </div>
            <span class="pill ${colour}">${esc(v.confirmed ? 'Confirmed: ' + v.confirmed.outcome : words)}</span>
          </div>

          <p style="font-size:13px;margin:12px 0 0;line-height:1.6">
            ${esc(v.summary?.meaning || 'Not finished.')}
          </p>

          ${(v.summary?.signals || []).length ? `
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
              ${v.summary.signals.map(s => `
                <span class="pill blue" style="font-weight:600">${esc(s.name.replace(/-/g, ' '))}: ${esc(s.value)}</span>
              `).join('')}
            </div>
          ` : ''}

          ${!v.confirmed && v.summary ? `
            <div style="margin-top:14px;padding-top:14px;border-top:1px solid #eef2f3">
              <div style="font-size:12.5px;font-weight:700;margin-bottom:8px">Your decision</div>
              <select class="viva-outcome" data-id="${esc(v.id)}"
                      style="padding:8px;border:1px solid #d9e3e5;border-radius:8px;font-size:13px;width:100%;max-width:280px">
                ${Object.keys(VIVA_WORDS).map(o => `
                  <option value="${esc(o)}" ${o === v.summary.outcome ? 'selected' : ''}>${esc(VIVA_WORDS[o][1])}</option>
                `).join('')}
              </select>
              <textarea class="viva-note" data-id="${esc(v.id)}" rows="2"
                        placeholder="If you disagree with the viva, say why. This is what the student is shown if they ask."
                        style="width:100%;margin-top:8px;padding:8px;border:1px solid #d9e3e5;border-radius:8px;font-size:13px"></textarea>
              <button class="btn btn-sm viva-confirm" data-id="${esc(v.id)}" style="margin-top:8px">Confirm</button>
            </div>
          ` : ''}
        </div>
      `;
    };

    page(`
      ${header('SPOKEN EXAMINATION', 'Vivas',
        'Nothing here is recorded against a student until you confirm it.')}
      ${note(esc(data.disclaimer || '') + ' A nervous student and a student who did not write the code ' +
        'sound the same in a transcript, so the machine does not decide which it is.')}

      <h2 style="font:700 16px Manrope;margin:18px 0 10px">
        Waiting on you${waiting.length ? ` (${waiting.length})` : ''}
      </h2>
      ${waiting.length ? waiting.map(card).join('') : empty('Nothing is waiting for you.')}

      ${rest.length ? `
        <h2 style="font:700 16px Manrope;margin:22px 0 10px">Everything else</h2>
        ${rest.map(card).join('')}
      ` : ''}
    `);

    w().$$('.viva-confirm').forEach(b => {
      b.onclick = async () => {
        const id = b.dataset.id;
        const outcome = w().$(`.viva-outcome[data-id="${id}"]`)?.value;
        const noteText = w().$(`.viva-note[data-id="${id}"]`)?.value || '';
        b.disabled = true;
        try {
          await request(`/api/viva/${encodeURIComponent(id)}/confirm`, {
            method: 'POST',
            body: JSON.stringify({ outcome, note: noteText })
          });
          toast('Confirmed.');
          renderFacultyVivas();
        } catch (err) {
          b.disabled = false;
          toast(err.message, 'error');
        }
      };
    });
  } catch (err) { fail('Vivas', err); }
}

// ===========================================================================
// Parent and guardian updates
// ===========================================================================

const LINK_PILL = { ACTIVE: 'green', INVITED: 'blue', PAUSED: 'orange', DECLINED: 'red', REVOKED: 'red' };
const LINK_WORDS = {
  ACTIVE: 'Receiving updates',
  INVITED: 'Waiting for them to agree',
  PAUSED: 'Paused',
  DECLINED: 'They asked not to be contacted',
  REVOKED: 'You stopped these'
};

export async function renderStudentGuardians() {
  try {
    const [{ links = [] }, messages] = await Promise.all([
      request('/api/guardians'),
      request('/api/guardians/messages').catch(() => ({ messages: [] }))
    ]);

    page(`
      ${header('YOUR FAMILY', 'Who hears about you',
        'Nothing is sent to anyone until they agree to it, and you can stop it at any time.')}

      ${note('No message about you ever contains a rank, a percentile, or a comparison with ' +
        'anyone else in your class. Every word sent is below, in full.')}

      ${links.length ? links.map(l => `
        <div class="panel">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap">
            <div>
              <div style="font:700 15px Manrope">${esc(l.guardianName)} <span style="font-weight:400;color:var(--muted)">(${esc(l.relationship)})</span></div>
              <div style="color:var(--muted);font-size:12.5px;margin-top:2px">
                ${esc(l.channel)} · ${esc(l.sendTo)} ·
                ${esc({ en: 'English', te: 'Telugu', hi: 'Hindi' }[l.language] || l.language)}
              </div>
            </div>
            <span class="pill ${LINK_PILL[l.state?.toUpperCase?.()] || 'blue'}">
              ${esc(LINK_WORDS[l.state?.toUpperCase?.()] || l.state)}
            </span>
          </div>

          <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">
            ${['active', 'paused', 'revoked'].filter(s => s !== String(l.state).toLowerCase()).map(s => `
              <button class="btn btn-sm ${s === 'revoked' ? '' : 'btn-light'} guardian-state"
                      data-id="${esc(l.id)}" data-state="${s}">
                ${s === 'active' ? 'Start these again' : s === 'paused' ? 'Pause for now' : 'Stop these'}
              </button>
            `).join('')}
          </div>
          ${String(l.state).toLowerCase() === 'revoked' ? `
            <p style="font-size:12px;color:var(--muted);margin:10px 0 0;line-height:1.5">
              You stopped these. Nobody at the college can start them again — only you.
            </p>
          ` : ''}
        </div>
      `).join('') : empty('Nobody is set up to hear about you.')}

      <h2 style="font:700 16px Manrope;margin:22px 0 10px">
        Everything that has been sent${(messages.messages || []).length ? ` (${messages.messages.length})` : ''}
      </h2>
      ${(messages.messages || []).length ? (messages.messages || []).map(m => `
        <div class="panel">
          <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;font-size:12.5px;color:var(--muted)">
            <span>To ${esc(m.guardianName)} · ${esc(m.channel)} · ${esc(when(m.at))}</span>
            <span class="pill ${m.delivered ? 'green' : 'orange'}">${m.delivered ? 'Delivered' : 'Not delivered'}</span>
          </div>
          <pre style="margin:10px 0 0;white-space:pre-wrap;font:400 13px/1.7 Manrope;color:var(--ink)">${esc(m.body)}</pre>
          ${m.error ? `<p style="font-size:12px;color:#b45309;margin:8px 0 0">${esc(m.error)}</p>` : ''}
        </div>
      `).join('') : empty('Nothing has been sent about you.')}
    `);

    w().$$('.guardian-state').forEach(b => {
      b.onclick = async () => {
        b.disabled = true;
        try {
          await request(`/api/guardians/${encodeURIComponent(b.dataset.id)}/state`, {
            method: 'POST', body: JSON.stringify({ state: b.dataset.state })
          });
          toast('Changed.');
          renderStudentGuardians();
        } catch (err) { b.disabled = false; toast(err.message, 'error'); }
      };
    });
  } catch (err) { fail('Who hears about you', err); }
}

export async function renderFacultyGuardians() {
  try {
    const [{ links = [] }, run] = await Promise.all([
      request('/api/guardians'),
      request('/api/guardians/run').catch(() => ({}))
    ]);

    page(`
      ${header('FAMILY UPDATES', 'Parents and guardians',
        'Nothing is sent to anybody until they themselves agree to it.',
        '<button class="btn" id="guardian-add">Add a guardian</button>')}

      ${note('When you add someone, they get a confirmation link to send on. Until they use it, ' +
        'no message goes out — a number you have been given is a claim about whose number it is, ' +
        'not permission from the person holding it.')}

      ${run.channelsReady && Object.values(run.channelsReady).some(v => v === false) ? `
        <div class="panel" style="background:#fff8ec;border:1px solid #f3dfb8">
          <p style="margin:0;font-size:13px;line-height:1.6">
            Not every channel is set up on this server:
            ${Object.entries(run.channelsReady).map(([k, v]) =>
              `<strong>${esc(k)}</strong> ${v ? 'ready' : 'not configured'}`).join(', ')}.
            A run will say what it could not send rather than reporting success.
          </p>
        </div>
      ` : ''}

      ${(run.outbox || []).length ? `
        <h2 style="font:700 16px Manrope;margin:20px 0 10px">Due to go out (${run.outbox.length})</h2>
        ${run.outbox.map(o => `
          <div class="panel">
            <div style="font-size:12.5px;color:var(--muted)">
              To ${esc(o.guardianName)} about ${esc(o.studentName || o.studentId)} · ${esc(o.channel)} · ${esc(o.language)}
            </div>
            <pre style="margin:10px 0 0;white-space:pre-wrap;font:400 13px/1.7 Manrope">${esc(o.body)}</pre>
          </div>
        `).join('')}
        <button class="btn" id="guardian-run" style="margin-bottom:18px">Send these now</button>
      ` : ''}

      ${(run.held || []).length ? `
        <h2 style="font:700 16px Manrope;margin:20px 0 10px">Held back (${run.held.length})</h2>
        <div class="panel">
          ${run.held.map(h => `
            <div style="padding:8px 0;border-top:1px solid #eef2f3;font-size:13px">
              <strong>${esc(h.studentName || h.studentId)}</strong>
              <span style="color:var(--muted)"> — ${esc(h.reason)}</span>
            </div>
          `).join('')}
        </div>
      ` : ''}

      <h2 style="font:700 16px Manrope;margin:22px 0 10px">Everyone on the list (${links.length})</h2>
      ${links.length ? `
        <div class="panel">
          ${links.map(l => `
            <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:10px 0;border-top:1px solid #eef2f3">
              <div style="font-size:13px">
                <strong>${esc(l.guardianName)}</strong>
                <span style="color:var(--muted)"> — ${esc(l.relationship)} of ${esc(l.studentName || l.studentId)} · ${esc(l.sendTo)}</span>
              </div>
              <span class="pill ${LINK_PILL[l.state?.toUpperCase?.()] || 'blue'}">
                ${esc(LINK_WORDS[l.state?.toUpperCase?.()] || l.state)}
              </span>
            </div>
          `).join('')}
        </div>
      ` : empty('Nobody has been added yet.')}
    `);

    const add = w().$('#guardian-add');
    if (add) add.onclick = () => openAddGuardian();

    const runBtn = w().$('#guardian-run');
    if (runBtn) runBtn.onclick = async () => {
      runBtn.disabled = true;
      try {
        const out = await request('/api/guardians/run', { method: 'POST' });
        toast(out.sent ? `${out.sent} sent.` : `Nothing was sent. ${out.failures?.[0]?.error || ''}`);
        renderFacultyGuardians();
      } catch (err) { runBtn.disabled = false; toast(err.message, 'error'); }
    };
  } catch (err) { fail('Parents and guardians', err); }
}

function openAddGuardian() {
  w().showModal('Add a guardian', `
    <div class="field"><label>Student roll number or id</label>
      <input id="g-student" type="text" placeholder="usr-student-02 or CS2026-002"></div>
    <div class="field"><label>Their name</label>
      <input id="g-name" type="text" placeholder="Full name"></div>
    <div class="field"><label>Relationship</label>
      <input id="g-rel" type="text" placeholder="father, mother, guardian"></div>
    <div class="field"><label>How to reach them</label>
      <select id="g-channel">
        <option value="whatsapp">WhatsApp</option>
        <option value="sms">SMS</option>
        <option value="email">Email</option>
      </select></div>
    <div class="field"><label>Number or address</label>
      <input id="g-to" type="text" placeholder="+919000000000"></div>
    <div class="field"><label>Language</label>
      <select id="g-lang">
        <option value="te">Telugu</option>
        <option value="hi">Hindi</option>
        <option value="en">English</option>
      </select></div>
    <p style="font-size:12px;color:var(--muted);line-height:1.5;margin:0 0 12px">
      They will not receive anything until they confirm. You will get a link to send them.
    </p>
    <button class="btn" id="g-save" style="width:100%">Add, and get the confirmation link</button>
  `);

  w().$('#g-save').onclick = async () => {
    const body = {
      studentId: w().$('#g-student').value.trim(),
      guardianName: w().$('#g-name').value.trim(),
      relationship: w().$('#g-rel').value.trim(),
      channel: w().$('#g-channel').value,
      sendTo: w().$('#g-to').value.trim(),
      language: w().$('#g-lang').value
    };
    try {
      const out = await request('/api/guardians', { method: 'POST', body: JSON.stringify(body) });
      w().closeModal();
      w().showModal('Send them this link', `
        <p style="font-size:13px;line-height:1.6">
          ${esc(body.guardianName)} has been added, but will receive nothing until they open this:
        </p>
        <pre style="white-space:pre-wrap;word-break:break-all;background:#f4f8f8;padding:12px;
                    border-radius:8px;font:400 12px/1.6 monospace">${esc(out.confirmUrl)}</pre>
        <p style="font-size:12px;color:var(--muted);line-height:1.5">
          Send it however the college already contacts them. It works once.
        </p>
      `);
      renderFacultyGuardians();
    } catch (err) { toast(err.message, 'error'); }
  };
}

// ===========================================================================
// The live lab view
// ===========================================================================

const LAB_PILL = {
  'stuck': 'red', 'idle': 'orange', 'not-started': 'blue',
  'working': 'green', 'passing': 'green', 'done': 'purple'
};
const LAB_WORDS = {
  'stuck': 'Stuck', 'idle': 'Gone quiet', 'not-started': 'Not started',
  'working': 'Working', 'passing': 'Passing', 'done': 'Finished'
};

let labViewTimer = null;

export async function renderFacultyLiveLab(labId) {
  if (labViewTimer) { clearInterval(labViewTimer); labViewTimer = null; }
  try {
    if (!labId) {
      const { labs = [] } = await request('/api/labs').catch(() => ({ labs: [] }));
      const mine = labs.filter(l => l.facultyId === state().user?.id);
      const list = mine.length ? mine : labs;
      if (list.length === 1) return renderFacultyLiveLab(list[0].id);
      page(`
        <div class="lv-home">
          <div class="lv-home-head"><div>
            <h1 class="lv-title">Live monitor</h1>
            <p class="lv-sub">Which lab are you taking? The live view is only open while a lab is in session.</p>
          </div></div>
          ${list.length ? `
            <div class="lv-cards">
              ${list.map(l => {
                const tile = tileColour(l.code || l.name);
                return `
                <article class="lv-tile-card">
                  <div class="lv-tile" style="height:90px;background:${tile}"><span class="lv-abbr" style="color:${tile}">${esc(abbreviation(l.name || l.code))}</span></div>
                  <div class="lv-tile-head"><h2>${esc(l.name)}</h2>${l.code ? `<span class="pill purple">${esc(l.code)}</span>` : ''}</div>
                  <button class="btn btn-sm lab-open" data-id="${esc(l.id)}">Open the live view</button>
                </article>`;
              }).join('')}
            </div>
          ` : empty('No labs are assigned to you.')}
        </div>
      `);
      w().$$('.lab-open').forEach(b => { b.onclick = () => renderFacultyLiveLab(b.dataset.id); });
      return;
    }

    const draw = async () => {
      const room = await request(`/api/labs/${encodeURIComponent(labId)}/live`);
      const c = room.counts || {};
      const students = room.students || [];
      const total = students.length;
      const ahead = (c.passing ?? 0) + (c.done ?? 0);
      const pct = total ? Math.round((ahead / total) * 100) : null;
      const order = ['stuck', 'idle', 'not-started', 'working', 'passing', 'done'];
      page(`
        <div class="lv-home">
          <div class="lv-home-head">
            <div>
              <h1 class="lv-title">Live monitor</h1>
              <p class="lv-sub">${esc(room.labName || 'Live lab')}</p>
            </div>
            <button class="btn btn-sm btn-light" id="lab-back">Other labs</button>
          </div>

          <article class="lv-deep">
            ${ringMarkup(pct, { size: 80, dark: true, label: pct === null ? 'Nobody enrolled' : pct + '% passing or finished' })}
            <div class="lv-deep-body">
              <p class="lv-deep-tag">LIVE NOW</p>
              <p class="lv-deep-title">${esc(room.labName || 'Live lab')}</p>
              <p class="lv-deep-meta">${esc(room.headline || '')}</p>
              <p class="lv-deep-meta">${esc(plural(total, 'student'))} · ${esc(String(ahead))} passing or finished · refreshes every 20 seconds</p>
            </div>
          </article>

          <div class="lv-states">
            ${order.map(st => `
              <div class="lv-card lv-state"><i class="lv-state-dot ${st}"></i><span>${esc(LAB_WORDS[st])}</span><strong>${esc(c[st] ?? 0)}</strong></div>
            `).join('')}
          </div>

          <article class="lv-card">
            <div class="lv-card-head"><h2 class="lv-h2">Seats</h2><span class="lv-muted">Stuck and quiet students first</span></div>
            ${total ? `
              <div class="lv-seats">
                ${[...students].sort((x, y) => order.indexOf(x.state) - order.indexOf(y.state)).map(r => `
                  <div class="lv-seat ${esc(r.state)}" title="${esc(r.because || '')}">
                    <div class="lv-seat-top"><span class="lv-initials">${esc(initials(r.name))}</span><span class="pill ${LAB_PILL[r.state] || 'blue'}">${esc(LAB_WORDS[r.state] || r.state)}</span></div>
                    <strong>${esc(r.name)}</strong>
                    <small>${esc([r.rollNumber, r.bestTests ? `${r.bestTests.passed} of ${r.bestTests.of} tests` : null].filter(Boolean).join(' · '))}</small>
                    <p>${esc(r.because || '')}</p>
                  </div>
                `).join('')}
              </div>
            ` : empty('Nobody is enrolled in this lab.')}
          </article>

          ${note('<strong>What your students are told:</strong> ' + esc(room.studentsAreToldThis || '') +
            '<br><br>This view covers work since ' + esc(when(room.sessionFrom)) +
            '. Earlier work is not part of this session.')}
        </div>
      `);

      const back = w().$('#lab-back');
      if (back) back.onclick = () => {
        if (labViewTimer) { clearInterval(labViewTimer); labViewTimer = null; }
        renderFacultyLiveLab();
      };
    };

    await draw();
    // A lab moves slowly. Every twenty seconds is live enough and does not hammer the server.
    labViewTimer = setInterval(() => {
      if (!w().$('#lab-back')) { clearInterval(labViewTimer); labViewTimer = null; return; }
      draw().catch(() => {});
    }, 20_000);
  } catch (err) { fail('Live lab', err); }
}

/**
 * The line a student sees in their own lab screen, so the observation is never silent.
 * Returns '' when nobody can see them, rather than a reassurance nobody asked for.
 */
export async function labObservationBanner(labId) {
  try {
    const out = await request(`/api/labs/${encodeURIComponent(labId)}/live/me`);
    if (!out.beingWatched) return '';
    // The notice already begins "Your lecturer can see...", so it needs no introduction.
    return `
      <div class="panel" style="background:#f4f8f8;border:1px solid #e1ebed;margin-bottom:14px">
        <p style="margin:0;font-size:12.5px;line-height:1.6">
          <strong>This lab is being watched.</strong> ${esc(out.notice)}
          ${out.row ? `<br>Right now you are shown as <strong>${esc(LAB_WORDS[out.row.state] || out.row.state)}</strong>
            — ${esc(out.row.because.replace(/^Has not/, 'you have not'))}` : ''}
        </p>
      </div>
    `;
  } catch { return ''; }
}
