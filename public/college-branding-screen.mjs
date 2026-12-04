// Lab record settings: the college name and logo printed on each student's lab record (one
// per university; faculty, heads of department and platform admins can change them), and,
// for a faculty member, their own signature, which only they can upload.
import { esc } from './view-helpers.mjs';

const w = () => (typeof window !== 'undefined' ? window : {});
const request = (...a) => w().request(...a);
const toast = (...a) => w().toast(...a);
const $ = s => document.querySelector(s);

const MAX_LOGO_BYTES = 300 * 1024;
const MAX_BADGES_BYTES = 300 * 1024;
const MAX_SIGNATURE_BYTES = 150 * 1024;

/** Reads a chosen PNG or JPG file as a data URL, or tells the person why not. */
function readImage(input, maxBytes, what, done) {
  const file = input.files[0];
  if (!file) return;
  if (!['image/png', 'image/jpeg'].includes(file.type)) { input.value = ''; return toast(`Choose a PNG or JPG image for the ${what}.`, 'error'); }
  if (file.size > maxBytes) { input.value = ''; return toast(`The ${what} must be smaller than ${Math.round(maxBytes / 1024)} KB.`, 'error'); }
  const reader = new FileReader();
  reader.onload = () => done(String(reader.result));
  reader.readAsDataURL(file);
}

export async function renderCollegeBranding(tenantId = '') {
  const app = $('#page');
  let data;
  try {
    data = await request(`/api/college-branding${tenantId ? `?tenantId=${encodeURIComponent(tenantId)}` : ''}`);
  } catch (err) {
    app.innerHTML = `<div class="panel"><div class="error">${esc(err.message)}</div></div>`;
    return;
  }
  let logo = data.logo || null;
  let logoChanged = false;
  let badges = data.badges || null;
  let badgesChanged = false;
  const badgesPreview = () => (badges
    ? `<img src="${esc(badges)}" alt="Accreditation badges" style="max-width:260px;max-height:90px;object-fit:contain;border:1px solid var(--line);border-radius:8px;padding:6px;background:#fff">`
    : '<div style="width:200px;height:60px;border:1px dashed var(--line);border-radius:8px;display:grid;place-items:center;color:var(--muted);font-size:12px">No badges</div>');
  const preview = () => (logo
    ? `<img src="${esc(logo)}" alt="College logo" style="max-width:160px;max-height:120px;object-fit:contain;border:1px solid var(--line);border-radius:8px;padding:6px;background:#fff">`
    : '<div style="width:120px;height:90px;border:1px dashed var(--line);border-radius:8px;display:grid;place-items:center;color:var(--muted);font-size:12px">No logo</div>');

  app.innerHTML = `
    <div class="panel" style="display:grid;gap:16px;max-width:640px">
      <div>
        <div class="panel-title">College name, logo and badges</div>
        <p style="margin:4px 0 0;color:var(--muted);font-size:13px">These are printed on the cover page of every student's lab record.</p>
      </div>
      ${data.tenants && data.tenants.length ? `
        <label style="display:grid;gap:6px;font-size:13px;font-weight:600">University
          <select id="cb-tenant">${data.tenants.map(t => `<option value="${esc(t.id)}"${t.id === data.tenantId ? ' selected' : ''}>${esc(t.name)}</option>`).join('')}</select>
        </label>` : ''}
      <label style="display:grid;gap:6px;font-size:13px;font-weight:600">College name, as it should be printed
        <input id="cb-name" value="${esc(data.name)}" maxlength="150" style="padding:10px 12px;border:1px solid var(--line);border-radius:8px;font-size:14px" placeholder="For example ABC College of Engineering">
      </label>
      <div style="display:grid;gap:8px">
        <span style="font-size:13px;font-weight:600">Logo (PNG or JPG, smaller than 300 KB)</span>
        <div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">
          <div id="cb-preview">${preview()}</div>
          <div style="display:grid;gap:8px">
            <input id="cb-file" type="file" accept="image/png,image/jpeg">
            <button type="button" class="btn btn-light btn-sm" id="cb-remove" style="display:${logo ? 'inline-flex' : 'none'}">Remove logo</button>
          </div>
        </div>
      </div>
      <div style="display:grid;gap:8px">
        <span style="font-size:13px;font-weight:600">Accreditation badges (optional; PNG or JPG, smaller than 300 KB)</span>
        <span style="font-size:12px;color:var(--muted)">For example NAAC, NBA or UGC badges, in one image. Printed under the college name on the record's certificate page. Leave empty if you don't want any.</span>
        <div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">
          <div id="cb-badges-preview">${badgesPreview()}</div>
          <div style="display:grid;gap:8px">
            <input id="cb-badges-file" type="file" accept="image/png,image/jpeg">
            <button type="button" class="btn btn-light btn-sm" id="cb-badges-remove" style="display:${badges ? 'inline-flex' : 'none'}">Remove badges</button>
          </div>
        </div>
      </div>
      <div><button type="button" class="btn" id="cb-save">Save</button></div>
    </div>
    ${data.canSign ? `
    <div class="panel" style="display:grid;gap:14px;max-width:640px;margin-top:16px">
      <div>
        <div class="panel-title">My signature</div>
        <p style="margin:4px 0 0;color:var(--muted);font-size:13px">Printed on the lab record pages you mark Completed, and on the cover page. Only you can upload or change it. Sign on white paper, take a photo or scan, and upload it as PNG or JPG (smaller than 150 KB).</p>
      </div>
      <div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">
        <div id="sg-preview"></div>
        <div style="display:grid;gap:8px">
          <input id="sg-file" type="file" accept="image/png,image/jpeg">
          <button type="button" class="btn btn-light btn-sm" id="sg-remove">Remove my signature</button>
        </div>
      </div>
    </div>` : ''}`;

  const showPreview = () => {
    $('#cb-preview').innerHTML = preview();
    $('#cb-remove').style.display = logo ? 'inline-flex' : 'none';
  };
  if ($('#cb-tenant')) $('#cb-tenant').onchange = e => renderCollegeBranding(e.target.value);
  $('#cb-file').onchange = e => readImage(e.target, MAX_LOGO_BYTES, 'logo', url => { logo = url; logoChanged = true; showPreview(); });
  $('#cb-remove').onclick = () => { logo = null; logoChanged = true; $('#cb-file').value = ''; showPreview(); };
  const showBadges = () => {
    $('#cb-badges-preview').innerHTML = badgesPreview();
    $('#cb-badges-remove').style.display = badges ? 'inline-flex' : 'none';
  };
  $('#cb-badges-file').onchange = e => readImage(e.target, MAX_BADGES_BYTES, 'accreditation badges', url => { badges = url; badgesChanged = true; showBadges(); });
  $('#cb-badges-remove').onclick = () => { badges = null; badgesChanged = true; $('#cb-badges-file').value = ''; showBadges(); };
  $('#cb-save').onclick = async () => {
    const body = { tenantId: data.tenantId, name: $('#cb-name').value };
    if (logoChanged) body.logo = logo;
    if (badgesChanged) body.badges = badges;
    try {
      await request('/api/college-branding', { method: 'PUT', body: JSON.stringify(body) });
      logoChanged = false;
      badgesChanged = false;
      toast('Saved. Lab records will show these.');
    } catch (err) { toast(err.message, 'error'); }
  };

  if (!data.canSign) return;
  let signature = data.signature || null;
  const showSignature = () => {
    $('#sg-preview').innerHTML = signature
      ? `<img src="${esc(signature)}" alt="Your signature" style="max-width:220px;max-height:90px;object-fit:contain;border:1px solid var(--line);border-radius:8px;padding:6px;background:#fff">`
      : '<div style="width:200px;height:70px;border:1px dashed var(--line);border-radius:8px;display:grid;place-items:center;color:var(--muted);font-size:12px">No signature yet</div>';
    $('#sg-remove').style.display = signature ? 'inline-flex' : 'none';
  };
  const saveSignature = async value => {
    try {
      const r = await request('/api/faculty/signature', { method: 'PUT', body: JSON.stringify({ signature: value }) });
      signature = r.signature;
      showSignature();
      toast(signature ? 'Signature saved.' : 'Signature removed.');
    } catch (err) { toast(err.message, 'error'); }
  };
  showSignature();
  $('#sg-file').onchange = e => readImage(e.target, MAX_SIGNATURE_BYTES, 'signature', url => { e.target.value = ''; saveSignature(url); });
  $('#sg-remove').onclick = () => saveSignature(null);
}
