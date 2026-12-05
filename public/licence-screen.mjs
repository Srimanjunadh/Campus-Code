// Platform admin: the college's SmartCompile licence. Shows what it covers, warns before it
// ends, and lets the admin paste in a new key (renewal or more students).
import { esc } from './view-helpers.mjs';

const w = () => (typeof window !== 'undefined' ? window : {});
const request = (...a) => w().request(...a);
const toast = (...a) => w().toast?.(...a);
const $ = s => document.querySelector(s);

const TONE = {
  ACTIVE: ['#e7f6ec', '#1d6b3a', 'Active'],
  EXPIRING: ['#fff4e0', '#8a5300', 'Ending soon'],
  GRACE: ['#fde8e8', '#8e1b1b', 'Grace period'],
  EXPIRED: ['#fde8e8', '#8e1b1b', 'Renewal needed'],
  MISSING: ['#fff4e0', '#8a5300', 'Not activated'],
  INVALID: ['#fde8e8', '#8e1b1b', 'Key not valid'],
  UNENFORCED: ['#eef0f5', '#4a5168', 'Checks off']
};
const dateText = d => (d ? new Date(d.length === 10 ? `${d}T12:00:00+05:30` : d)
  .toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '—');

/** A one-line banner for the admin overview, or '' when there is nothing to warn about. */
export function licenceBannerHtml(l) {
  if (!l || ['ACTIVE', 'UNENFORCED'].includes(l.state) && l.canRegister) return '';
  const [bg, fg] = TONE[l.state] || TONE.MISSING;
  return `<div class="panel" id="licence-banner" style="background:${bg};color:${fg};border:1px solid ${fg}33;margin-bottom:14px;display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap">
    <span><strong>Licence:</strong> ${esc(l.message)}</span>
    <button class="btn btn-sm" data-go-licence>Open licence</button>
  </div>`;
}

/** Puts the banner at the top of whatever page is showing. Quietly does nothing on failure. */
export async function prependLicenceBanner() {
  try {
    const { licence } = await request('/api/licence');
    const html = licenceBannerHtml(licence);
    const page = $('#page');
    if (!html || !page || $('#licence-banner')) return;
    page.insertAdjacentHTML('afterbegin', html);
    const go = page.querySelector('[data-go-licence]');
    if (go) go.onclick = () => { w().state.view = 'Licence'; w().render?.(); };
  } catch { /* the banner is a courtesy; the page itself is what matters */ }
}

export async function renderLicence() {
  let l = null;
  let error = '';
  try { ({ licence: l } = await request('/api/licence')); } catch (err) { error = err.message; }
  const [bg, fg, label] = TONE[l?.state] || TONE.MISSING;
  const used = l ? `${l.studentsUsed}${l.studentCap ? ` of ${l.studentCap}` : ''}` : '—';
  const pct = l?.studentCap ? Math.min(100, Math.round(100 * l.studentsUsed / l.studentCap)) : 0;

  $('#page').innerHTML = `
    <div class="welcome"><div>
      <div class="eyebrow">PLATFORM</div>
      <h1 class="h1">Licence</h1>
      <p class="sub">This college's SmartCompile licence: the institution, how many students it covers, and until when. Paste a new key here to renew or add students.</p>
    </div></div>
    ${error ? `<div class="panel"><p style="margin:0;color:var(--muted)">${esc(error)}</p></div>` : `
    <div class="panel" style="display:grid;gap:14px">
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
        <span class="pill" style="background:${bg};color:${fg}">${esc(label)}</span>
        <span>${esc(l.message)}</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px">
        <div><div class="eyebrow">Institution</div><div>${esc(l.institution || '—')}</div></div>
        <div><div class="eyebrow">Students</div><div>${esc(used)}</div></div>
        <div><div class="eyebrow">Places left</div><div>${l.seatsLeft ?? 'No limit'}</div></div>
        <div><div class="eyebrow">Valid until</div><div>${esc(dateText(l.expiresAt))}</div></div>
        ${l.graceEndsAt ? `<div><div class="eyebrow">Grace period ends</div><div>${esc(dateText(l.graceEndsAt))}</div></div>` : ''}
        ${l.fingerprint ? `<div><div class="eyebrow">Key fingerprint</div><div><code>${esc(l.fingerprint)}</code></div></div>` : ''}
      </div>
      ${l.studentCap ? `<div style="height:8px;border-radius:6px;background:var(--line,#e5e7ef);overflow:hidden" aria-label="${pct}% of student places used"><div style="height:100%;width:${pct}%;background:${pct >= 90 ? '#c0392b' : 'var(--accent,#6c5ce7)'}"></div></div>` : ''}
      <p style="margin:0;color:var(--muted);font-size:13px">The licence only controls new student registrations. It never signs anyone out or stops a lab or exam that is running.</p>
    </div>
    <div class="panel" style="display:grid;gap:10px">
      <h3 style="margin:0">${l.fingerprint ? 'Replace the licence key' : 'Enter the licence key'}</h3>
      <textarea id="lic-key" rows="4" placeholder="CCL1...." style="font-family:monospace;width:100%"></textarea>
      <div><button class="btn" id="lic-save">Save key</button></div>
    </div>`}`;

  const save = $('#lic-save');
  if (save) save.onclick = async () => {
    const key = $('#lic-key').value.trim();
    if (!key) return toast('Please paste the licence key.', 'error');
    save.disabled = true;
    try {
      const out = await request('/api/licence', { method: 'PUT', body: JSON.stringify({ key }) });
      toast(`Licence saved for ${out.licence.institution}.`);
      renderLicence();
    } catch (err) {
      toast(err.message, 'error');
      save.disabled = false;
    }
  };
}
