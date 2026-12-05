// Which Groq models SmartCompile uses, in one place.
//
// Groq moved llama-3.3-70b-versatile and llama-3.1-8b-instant to enterprise-only pricing
// in August 2026, and shut down meta-llama/llama-4-scout-17b-16e-instruct on 2026-07-17.
// The generally available text models are openai/gpt-oss-120b and openai/gpt-oss-20b, so
// those are the defaults. Every choice can be overridden from the environment:
//
//   GROQ_MODEL         main work: syllabus extraction, solutions, test cases, viva,
//                      insights, weekly challenges, roster parsing, the AI mentor chat
//   GROQ_FAST_MODEL    short, frequent student hints (live hint, voice hint)
//   GROQ_VISION_MODEL  OCR of scanned syllabus pages (needs image input)
//
// A model id stored in the database (Integrations screen) is honoured unless it is one of
// the retired ids below, which would only ever return an error on a normal Groq plan.

export const DEFAULT_MAIN_MODEL = 'openai/gpt-oss-120b';
export const DEFAULT_FAST_MODEL = 'openai/gpt-oss-20b';
export const DEFAULT_VISION_MODEL = 'qwen/qwen3.8-27b';

/** Ids Groq no longer serves to non-enterprise accounts (or has shut down entirely). */
export const RETIRED_MODELS = new Set([
  'llama-3.3-70b-versatile',
  'llama-3.1-8b-instant',
  'meta-llama/llama-4-scout-17b-16e-instruct',
  'meta-llama/llama-4-maverick-17b-128e-instruct',
  'qwen/qwen3.6-27b',
  'mixtral-8x7b-32768',
]);

/** Models offered on the Integrations screen. */
export const SELECTABLE_MODELS = [
  { id: DEFAULT_MAIN_MODEL, label: 'GPT-OSS 120B (Recommended)' },
  { id: DEFAULT_FAST_MODEL, label: 'GPT-OSS 20B (Fast, lower cost)' },
];

function usable(id) {
  const v = typeof id === 'string' ? id.trim() : '';
  return v && !RETIRED_MODELS.has(v) ? v : '';
}

/** Model for the main AI work. `stored` is the id saved on the Integrations screen, if any. */
export function mainModel(stored, env = process.env) {
  return usable(env.GROQ_MODEL) || usable(stored) || DEFAULT_MAIN_MODEL;
}

/** Model for short student hints. */
export function fastModel(env = process.env) {
  return usable(env.GROQ_FAST_MODEL) || DEFAULT_FAST_MODEL;
}

/** Model for reading scanned pages. */
export function visionModel(env = process.env) {
  return usable(env.GROQ_VISION_MODEL) || DEFAULT_VISION_MODEL;
}

/** True for the gpt-oss family, which reasons before answering. */
export function isReasoningModel(id) {
  return /gpt-oss/i.test(String(id || ''));
}

/**
 * Extra request fields for a model. gpt-oss spends part of its completion budget on hidden
 * reasoning, so a small max_tokens can come back with empty content. For those models this
 * keeps the reasoning short, leaves it out of the reply, and raises the token ceiling to at
 * least `minTokens`.
 */
export function requestExtras(model, { maxTokens, minTokens = 1024, effort = 'low' } = {}) {
  if (!isReasoningModel(model)) return maxTokens ? { max_tokens: maxTokens } : {};
  const extras = { reasoning_effort: effort, include_reasoning: false };
  if (maxTokens) extras.max_tokens = Math.max(maxTokens, minTokens);
  return extras;
}
