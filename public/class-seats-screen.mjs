// Faculty: how many students each class takes, and who is waiting for a seat.
// Raising the seat count gives the new seats to the waitlist, first come first served.
import { esc } from './view-helpers.mjs';

const w = () => (typeof window !== 'undefined' ? window : {});
const request = (...a) => w().request(...a);
const toast = (...a) => w().toast(...a);
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

export async function renderFacultyClassSeats() {
  $('#page').innerHTML = `
    <div class="welcome">
      <div>
        <div class="eyebrow">CLASS STRENGTH</div>
        <h1 class="h1">Class Seats &amp; Waitlist</h1>
        <p class="sub">Set how many students each class takes. When a class is full, new students join its waitlist and get the next free seat automatically.</p>
      </div>
    </div>
    <div id="cs-list" style="display:grid;gap:14px"></div>
  `;
  await load();
}

async function load() {
  const box = $('#cs-list');
  let classes = [];
  try {
    ({ classes } = await request('/api/faculty/class-seats'));
  } catch (err) {
    box.innerHTML = `<div class="panel"><p style="margin:0;color:var(--muted)">${esc(err.message)}</p></div>`;
    return;
  }
  if (!classes.length) {
    box.innerHTML = '<div class="panel"><p style="margin:0;color:var(--muted)">No classes are assigned to you yet.</p></div>';
    return;
  }
  box.innerHTML = classes.map(c => `
    <div class="panel" style="display:grid;gap:10px">
      <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;justify-content:space-between">
        <div>
          <div class="panel-title" style="margin:0">${esc(c.name)}</div>
          <small style="color:var(--muted)">${c.capacity === null ? `${c.used} students, no seat limit set` : `${c.used} of ${c.capacity} seats taken${c.left === 0 ? ' (full)' : `, ${c.left} free`}`}${c.waiting ? ` · ${c.waiting} waiting` : ''}</small>
        </div>
        <div style="display:flex;gap:8px;align-items:center">
          <label style="font-size:12.5px">Seats <input type="number" min="1" max="500" class="cs-seats" data-id="${esc(c.id)}" value="${c.capacity ?? ''}" style="width:80px"></label>
          <button class="btn btn-sm cs-save" data-id="${esc(c.id)}">Save</button>
        </div>
      </div>
      ${c.waitlist.length ? `<table class="table" style="width:100%"><thead><tr><th>#</th><th>Student</th><th>Waiting since</th></tr></thead><tbody>
        ${c.waitlist.map(s => `<tr><td>${s.position}</td><td>${esc(s.rollNumber || '')} ${esc(s.name || '')}</td><td>${esc(new Date(s.since).toLocaleString())}</td></tr>`).join('')}
      </tbody></table>` : ''}
    </div>
  `).join('');

  $$('.cs-save').forEach(b => { b.onclick = async () => {
    const input = $$('.cs-seats').find(i => i.dataset.id === b.dataset.id);
    try {
      const { admitted } = await request(`/api/faculty/classes/${encodeURIComponent(b.dataset.id)}/seats`, { method: 'PUT', body: JSON.stringify({ seats: Number(input.value) }) });
      toast(admitted ? `Saved. ${admitted} student${admitted === 1 ? '' : 's'} from the waitlist got a seat.` : 'Seats saved.', 'success');
      load();
    } catch (err) { toast(err.message, 'error'); }
  }; });
}
