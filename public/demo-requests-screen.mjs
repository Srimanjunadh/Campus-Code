// Platform admin: the "Book a demo" requests sent from the landing page's contact form.
import { esc } from './view-helpers.mjs';

const w = () => (typeof window !== 'undefined' ? window : {});
const request = (...a) => w().request(...a);
const toast = (...a) => w().toast?.(...a);
const $ = s => document.querySelector(s);

const LABEL = { NEW: 'New', CONTACTED: 'Contacted', CLOSED: 'Closed' };
const TONE = { NEW: ['#efeafe', '#5b3fc4'], CONTACTED: ['#e7f6ec', '#1d6b3a'], CLOSED: ['#eef0f5', '#4a5168'] };
const when = d => new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

/** One request as a table row. Exported for the tests. */
export function demoRequestRow(r, statuses = Object.keys(LABEL)) {
  const [bg, fg] = TONE[r.status] || TONE.NEW;
  return `<tr>
    <td style="white-space:nowrap">${esc(when(r.createdAt))}</td>
    <td><strong>${esc(r.name)}</strong>${r.role ? `<br><small style="color:var(--muted)">${esc(r.role)}</small>` : ''}</td>
    <td>${esc(r.college)}${r.students ? `<br><small style="color:var(--muted)">${esc(r.students)} students</small>` : ''}</td>
    <td><a href="mailto:${esc(r.email)}">${esc(r.email)}</a>${r.phone ? `<br><a href="tel:${esc(r.phone.replace(/[^+\d]/g, ''))}">${esc(r.phone)}</a>` : ''}</td>
    <td style="max-width:320px;white-space:pre-wrap">${esc(r.message || '—')}</td>
    <td><select class="input" data-demo-status="${esc(r.id)}" aria-label="Status" style="background:${bg};color:${fg};font-weight:600">
      ${statuses.map(s => `<option value="${s}"${s === r.status ? ' selected' : ''}>${LABEL[s] || s}</option>`).join('')}
    </select></td>
  </tr>`;
}

export async function renderDemoRequests() {
  let list = [];
  let statuses;
  let error = '';
  try { ({ requests: list, statuses } = await request('/api/demo-requests')); } catch (err) { error = err.message; }
  const fresh = list.filter(r => r.status === 'NEW').length;

  $('#page').innerHTML = `
    <div class="welcome"><div>
      <h1 class="h1">Demo requests</h1>
      <p class="sub">Colleges that asked for a demo from the landing page's contact form. ${list.length ? `${fresh} new of ${list.length}.` : ''}</p>
    </div></div>
    <div class="panel">
      ${error ? `<p style="margin:0;color:var(--muted)">${esc(error)}</p>`
        : !list.length ? '<p style="margin:0;color:var(--muted)">No requests yet. They appear here when someone sends the "Book a demo" form.</p>'
        : `<div class="table-wrap"><table class="table">
          <thead><tr><th>Sent</th><th>Name</th><th>College</th><th>Contact</th><th>Message</th><th>Status</th></tr></thead>
          <tbody>${list.map(r => demoRequestRow(r, statuses)).join('')}</tbody>
        </table></div>`}
    </div>`;

  document.querySelectorAll('[data-demo-status]').forEach(sel => sel.addEventListener('change', async () => {
    try {
      await request(`/api/demo-requests/${encodeURIComponent(sel.dataset.demoStatus)}`, { method: 'PUT', body: JSON.stringify({ status: sel.value }) });
      toast('Status saved.', 'success');
      renderDemoRequests();
    } catch (err) { toast(err.message, 'error'); }
  }));
}
