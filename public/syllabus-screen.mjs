// Faculty: upload a syllabus PDF, review the experiments pulled out of it, confirm them.
//
// The PDF is read in the browser with pdf.js, so the file itself never has to be uploaded.
// Pages with no text layer (scans) are drawn to an image and sent one at a time for text
// recognition. The server extracts the experiments and checks every line word for word
// against the PDF text; anything that doesn't match is flagged here for faculty.
import { esc } from './view-helpers.mjs';

const w = () => (typeof window !== 'undefined' ? window : {});
const request = (...a) => w().request(...a);
const toast = (...a) => w().toast(...a);
const $ = s => document.querySelector(s);

const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
const PDFJS_WORKER = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

let pdfjsLoading = null;
function loadPdfJs() {
  if (w().pdfjsLib) return Promise.resolve(w().pdfjsLib);
  pdfjsLoading ||= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = PDFJS;
    s.onload = () => { w().pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER; resolve(w().pdfjsLib); };
    s.onerror = () => { pdfjsLoading = null; reject(Error('Could not load the PDF reader. Check the internet connection.')); };
    document.head.appendChild(s);
  });
  return pdfjsLoading;
}

/** Text per page, recognising scanned pages one at a time. */
async function readPdf(file, onProgress) {
  const pdfjsLib = await loadPdfJs();
  const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
  const pages = [];
  let ocrUsed = false;
  for (let n = 1; n <= pdf.numPages; n++) {
    onProgress(`Reading page ${n} of ${pdf.numPages}…`);
    const page = await pdf.getPage(n);
    const content = await page.getTextContent();
    // Keep line breaks: pdf.js marks the end of a line with hasEOL.
    let text = content.items.map(i => i.str + (i.hasEOL ? '\n' : ' ')).join('').replace(/[ ]+\n/g, '\n');
    if (text.replace(/\s/g, '').length < 40) {
      onProgress(`Page ${n} looks scanned. Recognising its text…`);
      const viewport = page.getViewport({ scale: 1.6 });
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
      const { text: ocr } = await request('/api/faculty/syllabus/ocr-page', {
        method: 'POST', body: JSON.stringify({ image: canvas.toDataURL('image/jpeg', 0.8) })
      });
      text = ocr || '';
      ocrUsed = true;
    }
    pages.push(text);
  }
  return { pages, ocrUsed };
}

const STATUS_PILL = { REVIEW: ['orange', 'Waiting for your review'], CONFIRMED: ['green', 'Confirmed'], SUPERSEDED: ['blue', 'Replaced by a newer syllabus'] };

export async function renderFacultySyllabus() {
  let labs = [];
  try {
    ({ labs = [] } = await request('/api/labs'));
  } catch (err) {
    toast(err.message, 'error');
  }
  const current = w().state.syllabusLabId && labs.some(l => l.id === w().state.syllabusLabId) ? w().state.syllabusLabId : labs[0]?.id;

  $('#page').innerHTML = `
    <div class="welcome">
      <div>
        <div class="eyebrow">LAB CURRICULUM</div>
        <h1 class="h1">Syllabus &amp; Experiments</h1>
        <p class="sub">Upload the university syllabus PDF. The experiments are taken from it word for word; you check the list and confirm it. You never write solutions.</p>
      </div>
    </div>
    ${labs.length ? `
      <div class="panel" style="display:grid;gap:12px">
        <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:flex-end">
          <label style="display:grid;gap:4px;font-size:12.5px">Lab
            <select id="syl-lab">${labs.map(l => `<option value="${esc(l.id)}" ${l.id === current ? 'selected' : ''}>${esc(l.code || '')} ${esc(l.name || l.id)}</option>`).join('')}</select>
          </label>
          <label style="display:grid;gap:4px;font-size:12.5px">University
            <select id="syl-uni"><option>JNTUK</option><option>Deemed university</option></select>
          </label>
          <label style="display:grid;gap:4px;font-size:12.5px">Regulation
            <input id="syl-reg" placeholder="e.g. R23" style="width:100px">
          </label>
          <label style="display:grid;gap:4px;font-size:12.5px">Syllabus PDF
            <input id="syl-file" type="file" accept="application/pdf">
          </label>
          <button class="btn" id="syl-go">Extract experiments</button>
        </div>
        <div id="syl-progress" style="font-size:12.5px;color:var(--muted)"></div>
      </div>
      <div id="syl-list" style="display:grid;gap:14px;margin-top:14px"></div>
    ` : '<div class="panel"><p style="margin:0;color:var(--muted)">You have no labs assigned yet, so there is nothing to upload a syllabus for.</p></div>'}
  `;
  if (!labs.length) return;

  $('#syl-lab').onchange = e => { w().state.syllabusLabId = e.target.value; loadList(e.target.value); };
  $('#syl-go').onclick = async () => {
    const file = $('#syl-file').files[0];
    if (!file) return toast('Choose the syllabus PDF first.', 'error');
    const btn = $('#syl-go');
    btn.disabled = true;
    const progress = msg => { $('#syl-progress').textContent = msg; };
    try {
      const { pages, ocrUsed } = await readPdf(file, progress);
      progress('Finding the lab experiments…');
      await request('/api/faculty/syllabus/extract', {
        method: 'POST',
        body: JSON.stringify({ labId: $('#syl-lab').value, pageTexts: pages, fileName: file.name, university: $('#syl-uni').value, regulation: $('#syl-reg').value.trim() || null, ocrUsed })
      });
      progress('');
      toast('Experiments extracted. Check them below and confirm.', 'success');
      await loadList($('#syl-lab').value);
    } catch (err) {
      progress('');
      toast(err.message, 'error');
    } finally {
      btn.disabled = false;
    }
  };
  await loadList(current);
}

async function loadList(labId) {
  const box = $('#syl-list');
  try {
    const { syllabi } = await request(`/api/faculty/labs/${encodeURIComponent(labId)}/syllabi`);
    box.innerHTML = syllabi.length ? syllabi.map(card).join('') : '<div class="panel"><p style="margin:0;color:var(--muted)">No syllabus uploaded for this lab yet.</p></div>';
    for (const s of syllabi.filter(x => x.status === 'REVIEW')) wire(s, labId);
  } catch (err) {
    box.innerHTML = `<div class="panel"><p style="margin:0;color:var(--muted)">${esc(err.message)}</p></div>`;
  }
}

function card(s) {
  const [colour, words] = STATUS_PILL[s.status] || ['blue', s.status];
  const editable = s.status === 'REVIEW';
  const flagged = s.experiments.filter(e => !e.verbatim || e.reviewReasons?.length).length;
  return `
    <div class="panel" data-syl="${esc(s.id)}">
      <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-start">
        <div>
          <div style="font:700 15px Manrope">${esc(s.fileName)}</div>
          <div style="color:var(--muted);font-size:12.5px;margin-top:2px">
            ${esc(s.university)}${s.regulation ? ' · ' + esc(s.regulation) : ''} · ${esc(s.experiments.length)} experiments${s.ocrUsed ? ' · scanned pages recognised' : ''}${flagged ? ` · <strong style="color:#b45309">${flagged} to check</strong>` : ''}
          </div>
        </div>
        <span class="pill ${colour}">${esc(words)}</span>
      </div>
      ${(s.warnings || []).map(wn => `<div style="margin-top:10px;font-size:12.5px;color:#92400e;background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:8px 10px">${esc(wn)}</div>`).join('')}
      <ol class="syl-items" style="margin:14px 0 0;padding-left:20px;display:grid;gap:10px">
        ${s.experiments.map((e, i) => item(e, i, editable)).join('')}
      </ol>
      ${editable ? `
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
          <button class="btn btn-sm btn-light syl-add">＋ Add an experiment</button>
          <button class="btn btn-sm btn-light syl-save">Save changes</button>
          <button class="btn btn-sm syl-confirm">Confirm ${esc(s.experiments.length)} experiments</button>
        </div>` : ''}
    </div>`;
}

function item(e, i, editable) {
  const flag = !e.verbatim || e.reviewReasons?.length;
  const body = editable
    ? `<textarea class="syl-text" rows="${Math.min(8, 2 + e.statement.split('\n').length + (e.parts?.length || 0))}" style="width:100%;font:13px/1.5 inherit">${esc(e.statement)}</textarea>`
    : `<div style="white-space:pre-wrap;font-size:13px;line-height:1.5">${esc(e.statement)}</div>`;
  return `
    <li data-key="${esc(e.key)}" data-label="${esc(e.label || '')}" data-parts="${esc(JSON.stringify(e.parts || []))}" data-latex="${esc(e.latex || '')}" style="${flag ? 'background:#fffbeb;border-radius:8px;padding:6px 8px' : ''}">
      <div style="display:flex;gap:8px;align-items:center;font-size:12px;color:var(--muted);margin-bottom:4px">
        ${e.label ? `<span>${esc(e.label)}</span>` : ''}
        ${flag ? '<span class="pill orange" style="font-size:10.5px">Check against the PDF</span>' : '<span class="pill green" style="font-size:10.5px">Word for word</span>'}
        ${e.editedByFaculty ? '<span class="pill blue" style="font-size:10.5px">Edited by you</span>' : ''}
        ${editable ? `<span style="margin-left:auto;display:flex;gap:4px">
          <button class="btn btn-sm btn-light syl-up" ${i === 0 ? 'disabled' : ''} title="Move up">↑</button>
          <button class="btn btn-sm btn-light syl-down" title="Move down">↓</button>
          <button class="btn btn-sm btn-light syl-remove" title="Remove">✕</button>
        </span>` : ''}
      </div>
      ${body}
      ${(e.reviewReasons || []).map(r => `<div style="font-size:11.5px;color:#92400e;margin-top:4px">${esc(r)}</div>`).join('')}
    </li>`;
}

function collect(panel) {
  return [...panel.querySelectorAll('.syl-items > li')].map(li => {
    const box = li.querySelector('.syl-text');
    // The sub-parts are already lines of the statement. Once the text is edited they are
    // checked as part of it, so the old list is dropped rather than checked stale.
    const edited = box.value !== box.defaultValue;
    return {
      key: li.dataset.key,
      label: li.dataset.label,
      statement: box.value,
      parts: edited ? [] : JSON.parse(li.dataset.parts || '[]'),
      latex: li.dataset.latex
    };
  });
}

function wire(s, labId) {
  const panel = document.querySelector(`[data-syl="${CSS.escape(s.id)}"]`);
  const list = panel.querySelector('.syl-items');
  list.onclick = e => {
    const li = e.target.closest('li[data-key]');
    if (!li) return;
    if (e.target.closest('.syl-up') && li.previousElementSibling) list.insertBefore(li, li.previousElementSibling);
    if (e.target.closest('.syl-down') && li.nextElementSibling) list.insertBefore(li.nextElementSibling, li);
    if (e.target.closest('.syl-remove')) li.remove();
  };
  panel.querySelector('.syl-add').onclick = () => {
    list.insertAdjacentHTML('beforeend', item({ key: '', label: '', statement: '', parts: [], verbatim: true, reviewReasons: [] }, list.children.length, true));
  };
  const save = async () => request(`/api/faculty/syllabus/${encodeURIComponent(s.id)}`, { method: 'PUT', body: JSON.stringify({ experiments: collect(panel) }) });
  panel.querySelector('.syl-save').onclick = async () => {
    try { await save(); toast('Saved.', 'success'); await loadList(labId); } catch (err) { toast(err.message, 'error'); }
  };
  panel.querySelector('.syl-confirm').onclick = async () => {
    try {
      await save();
      const r = await request(`/api/faculty/syllabus/${encodeURIComponent(s.id)}/confirm`, { method: 'POST', body: '{}' });
      toast(`${r.experiments} experiments confirmed. Each opens for students in its timetabled lab session.`, 'success');
      await loadList(labId);
    } catch (err) { toast(err.message, 'error'); }
  };
}
