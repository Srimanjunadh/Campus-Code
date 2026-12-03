// Thin Groq chat client for syllabus extraction and OCR. Reads the key from the
// environment only; returns null when no key is set so callers fall back to the parser.
// Model choice lives in lib/ai-models.mjs.

import { mainModel, visionModel as defaultVisionModel, requestExtras } from './ai-models.mjs';

const ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';

export function createGroqChat({ apiKey = process.env.GROQ_API_KEY, model = mainModel(), fetchImpl = fetch, timeoutMs = 60000, maxTokens = 8192 } = {}) {
  if (!apiKey || /^your_|mock/i.test(apiKey)) return null;
  return async function chat(messages, { json = true, modelOverride } = {}) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetchImpl(process.env.GROQ_API_URL || ENDPOINT, {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'content-type': 'application/json', authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: modelOverride || model,
          messages,
          temperature: 0,
          ...requestExtras(modelOverride || model, { maxTokens: maxTokens, effort: 'medium' }),
          ...(json ? { response_format: { type: 'json_object' } } : {}),
        }),
      });
      if (!res.ok) throw new Error(`Groq HTTP ${res.status}`);
      const data = await res.json();
      return data.choices?.[0]?.message?.content || '';
    } finally {
      clearTimeout(timer);
    }
  };
}

/** OCR one scanned page (PNG/JPEG data URL rendered in the browser by pdf.js). */
export async function ocrPage(chat, imageDataUrl, prompt, visionModel = defaultVisionModel()) {
  if (!chat) return '';
  return chat([{ role: 'user', content: [{ type: 'text', text: prompt }, { type: 'image_url', image_url: { url: imageDataUrl } }] }], { json: false, modelOverride: visionModel });
}
