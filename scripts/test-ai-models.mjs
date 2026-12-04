import test from 'node:test';
import assert from 'node:assert/strict';
import { mainModel, fastModel, visionModel, requestExtras, RETIRED_MODELS, DEFAULT_MAIN_MODEL, DEFAULT_FAST_MODEL, DEFAULT_VISION_MODEL } from '../lib/ai-models.mjs';
import { createGroqChat, ocrPage } from '../lib/groq-chat.mjs';

test('defaults are generally available Groq models, not enterprise-only Llama', () => {
  assert.equal(mainModel(undefined, {}), 'openai/gpt-oss-120b');
  assert.equal(fastModel({}), 'openai/gpt-oss-20b');
  assert.equal(visionModel({}), 'qwen/qwen3.8-27b');
  for (const id of [DEFAULT_MAIN_MODEL, DEFAULT_FAST_MODEL, DEFAULT_VISION_MODEL]) assert.equal(RETIRED_MODELS.has(id), false);
});

test('env overrides win, and a retired id from env or the database is ignored', () => {
  assert.equal(mainModel('openai/gpt-oss-20b', { GROQ_MODEL: 'some/new-model' }), 'some/new-model');
  assert.equal(mainModel('openai/gpt-oss-20b', {}), 'openai/gpt-oss-20b');
  assert.equal(mainModel('llama-3.3-70b-versatile', {}), DEFAULT_MAIN_MODEL);
  assert.equal(mainModel(undefined, { GROQ_MODEL: 'llama-3.3-70b-versatile' }), DEFAULT_MAIN_MODEL);
  assert.equal(fastModel({ GROQ_FAST_MODEL: 'llama-3.1-8b-instant' }), DEFAULT_FAST_MODEL);
  assert.equal(fastModel({ GROQ_FAST_MODEL: 'x/y' }), 'x/y');
  assert.equal(visionModel({ GROQ_VISION_MODEL: 'meta-llama/llama-4-scout-17b-16e-instruct' }), DEFAULT_VISION_MODEL);
});

test('gpt-oss requests keep reasoning short and leave room for the answer', () => {
  assert.deepEqual(requestExtras('openai/gpt-oss-20b', { maxTokens: 220, minTokens: 800 }), { reasoning_effort: 'low', include_reasoning: false, max_tokens: 800 });
  assert.deepEqual(requestExtras('openai/gpt-oss-120b'), { reasoning_effort: 'low', include_reasoning: false });
  assert.deepEqual(requestExtras('qwen/qwen3.8-27b', { maxTokens: 300 }), { max_tokens: 300 });
});

test('groq client sends the configured model and the vision model for OCR', async () => {
  const sent = [];
  const fetchImpl = async (_u, init) => { sent.push(JSON.parse(init.body)); return { ok: true, json: async () => ({ choices: [{ message: { content: '{}' } }] }) }; };
  const chat = createGroqChat({ apiKey: 'k', fetchImpl });
  await chat([{ role: 'user', content: 'x' }]);
  assert.equal(sent[0].model, process.env.GROQ_MODEL || DEFAULT_MAIN_MODEL);
  assert.equal(sent[0].include_reasoning, false);
  assert.ok(sent[0].max_tokens >= 4096);
  await ocrPage(chat, 'data:image/png;base64,AA==', 'read', 'qwen/qwen3.8-27b');
  assert.equal(sent[1].model, 'qwen/qwen3.8-27b');
  assert.equal(sent[1].include_reasoning, undefined);
});
