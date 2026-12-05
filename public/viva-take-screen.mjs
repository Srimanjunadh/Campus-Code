// Student: the lab viva, one question at a time, typed or spoken.
// The mark is suggested by the AI and shown to the student only after faculty confirm it.
import { mathText } from './math.mjs';
import { esc } from './view-helpers.mjs';

const w = () => (typeof window !== 'undefined' ? window : {});
const request = (...a) => w().request(...a);
const toast = (...a) => w().toast(...a);
const $ = s => document.querySelector(s);

export async function renderVivaTake({ submissionId, vivaId, onDone }) {
  let viva;
  try {
    viva = vivaId
      ? (await request(`/api/viva/${encodeURIComponent(vivaId)}`)).viva
      : (await request('/api/viva/start', { method: 'POST', body: JSON.stringify({ submissionId }) })).viva;
  } catch (err) {
    toast(err.message, 'error');
    return;
  }
  if (viva.summary) return showDone(viva.marking?.feedback, onDone);

  const answered = new Set((viva.answers || []).map(a => a.questionId));
  let i = viva.questions.findIndex(q => !answered.has(q.id));
  if (i < 0) i = viva.questions.length - 1;
  const Speech = w().SpeechRecognition || w().webkitSpeechRecognition;

  const show = () => {
    const q = viva.questions[i];
    $('#page').innerHTML = `
      <div class="welcome"><div>
        <div class="eyebrow">LAB VIVA</div>
        <h1 class="h1">Question ${i + 1} of ${viva.questions.length}</h1>
        <p class="sub">Take your time. Answer in your own words; there are no trick questions. You can type, or press the microphone and speak.</p>
      </div></div>
      <div class="panel" style="display:grid;gap:12px">
        <div style="font-size:16px;font-weight:700;line-height:1.5">${mathText(q.text)}</div>
        <textarea id="vt-answer" rows="5" style="width:100%;font-size:14px;padding:10px" placeholder="Your answer…"></textarea>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          ${Speech ? '<button class="btn btn-sm btn-light" id="vt-mic">🎤 Speak</button>' : ''}
          <button class="btn" id="vt-next">${i === viva.questions.length - 1 ? 'Finish viva' : 'Next question'}</button>
          <small id="vt-status" style="color:var(--muted)"></small>
        </div>
      </div>`;
    const started = Date.now();
    if (Speech) {
      $('#vt-mic').onclick = () => {
        const rec = new Speech();
        rec.lang = viva.speechLanguage || 'en-IN';
        rec.interimResults = false;
        rec.onresult = e => { $('#vt-answer').value = `${$('#vt-answer').value} ${e.results[0][0].transcript}`.trim(); };
        rec.onend = () => { $('#vt-status').textContent = ''; };
        rec.onerror = () => { $('#vt-status').textContent = 'Could not hear you. You can type instead.'; };
        $('#vt-status').textContent = 'Listening…';
        rec.start();
      };
    }
    $('#vt-next').onclick = async () => {
      const text = $('#vt-answer').value.trim();
      if (!text && !confirm('Skip this question without an answer?')) return;
      $('#vt-next').disabled = true;
      try {
        await request(`/api/viva/${encodeURIComponent(viva.id)}/answer`, { method: 'POST', body: JSON.stringify({ questionId: q.id, text, seconds: Math.round((Date.now() - started) / 1000) }) });
        if (i < viva.questions.length - 1) { i++; show(); return; }
        $('#vt-status').textContent = 'Reading your answers…';
        const { feedback } = await request(`/api/viva/${encodeURIComponent(viva.id)}/finish`, { method: 'POST' });
        showDone(feedback, onDone);
      } catch (err) {
        toast(err.message, 'error');
        $('#vt-next').disabled = false;
      }
    };
  };
  show();
}

function showDone(feedback, onDone) {
  $('#page').innerHTML = `
    <div class="welcome"><div>
      <div class="eyebrow">LAB VIVA</div>
      <h1 class="h1">Well done, your viva is complete</h1>
      <p class="sub">Your faculty will look at it and confirm your mark out of 5. You will see it next to the experiment.</p>
    </div></div>
    ${feedback ? `<div class="panel"><div class="panel-title">Feedback</div><p style="margin:0;line-height:1.6">${esc(feedback)}</p></div>` : ''}
    <button class="btn" id="vt-back" style="margin-top:14px">Back to the lab</button>`;
  $('#vt-back').onclick = () => onDone && onDone();
}
