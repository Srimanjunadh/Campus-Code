// Autosave for the coding workspace: a student's code is kept every few seconds, so a
// closed tab, a power cut or a crashed browser does not cost them their work.
//
// Two copies: one in this browser (instant, works offline) and one on the server (survives
// a change of computer). On opening a question, the newer copy comes back. A saved draft is
// never an answer: only a run the student submits is marked.

const LOCAL_MS = 1000;
const SERVER_MS = 5000;
const localKey = k => `campus-draft:${k.questionId}:${k.labExamId || ''}:${k.language}`;

function readLocal(k) {
  try { return JSON.parse(localStorage.getItem(localKey(k)) || 'null'); } catch { return null; }
}
function writeLocal(k, code, savedAt) {
  try { localStorage.setItem(localKey(k), JSON.stringify({ code, savedAt })); } catch { /* storage full or blocked: the server copy still works */ }
}

/**
 * `keyOf()` gives { questionId, labExamId, language } for what is open now; `isBlank(code)`
 * says the editor holds only the starting template. `onStatus(text)` shows "Saved" etc.
 */
export function startAutosave({ textarea, request, keyOf, isBlank, onStatus = () => {}, notify = () => {} }) {
  let lastSent = null;
  let localTimer = null;
  let serverTimer = null;
  let stopped = false;

  const query = k => `questionId=${encodeURIComponent(k.questionId)}&language=${encodeURIComponent(k.language)}${k.labExamId ? `&labExamId=${encodeURIComponent(k.labExamId)}` : ''}`;

  async function restore() {
    const k = keyOf();
    if (!k.questionId) return;
    let server = null;
    try { server = (await request(`/api/drafts?${query(k)}`)).draft; } catch { /* offline: use the local copy */ }
    const local = readLocal(k);
    const best = [server, local].filter(d => d && d.code).sort((a, b) => Date.parse(b.savedAt) - Date.parse(a.savedAt))[0];
    if (stopped || !best || !isBlank(textarea.value) || best.code === textarea.value) return;
    textarea.value = best.code;
    textarea.dispatchEvent(new Event('input', { bubbles: false }));
    lastSent = best.code;
    notify('Your saved code is back where you left it.');
  }

  async function sendNow() {
    if (stopped || !textarea.isConnected) return stop();
    const code = textarea.value;
    if (code === lastSent || isBlank(code)) return;
    const k = keyOf();
    try {
      const { savedAt } = await request('/api/drafts', { method: 'PUT', body: JSON.stringify({ ...k, code }) });
      lastSent = code;
      onStatus(`Saved ${new Date(savedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
    } catch {
      onStatus('Saved on this computer');
    }
  }

  function onInput() {
    if (stopped) return;
    clearTimeout(localTimer);
    localTimer = setTimeout(() => {
      if (!isBlank(textarea.value)) writeLocal(keyOf(), textarea.value, new Date().toISOString());
    }, LOCAL_MS);
  }

  function stop() {
    stopped = true;
    clearTimeout(localTimer);
    clearInterval(serverTimer);
    textarea.removeEventListener('input', onInput);
  }

  textarea.addEventListener('input', onInput);
  serverTimer = setInterval(sendNow, SERVER_MS);
  restore();
  return { restore, stop, flush: sendNow };
}
