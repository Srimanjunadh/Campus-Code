// Lab-experiment extraction from university syllabus text.
//
// Pipeline (all pure functions except `extractExperiments`, which takes an
// injected `ai` callback so it can be tested without network access):
//
//   1. normalizeSyllabusText  - undo PDF artefacts (hyphenation, ligatures, page footers)
//   2. findLabSections        - locate "List of Experiments" / "Laboratory" blocks
//   3. parseExperimentsHeuristic - deterministic parser for numbered / Week-N / Exercise-N lists
//   4. AI extraction (optional) - LLM returns the experiments as JSON, copied verbatim
//   5. verifyVerbatim         - every AI line must appear in the source text, otherwise it
//                                is flagged for faculty review (guards against paraphrase)
//
// Faculty always confirm the final list; nothing here publishes experiments.

const LIGATURES = { 'ﬀ': 'ff', 'ﬁ': 'fi', 'ﬂ': 'fl', 'ﬃ': 'ffi', 'ﬄ': 'ffl' };

export function normalizeSyllabusText(raw = '') {
  let t = String(raw).replace(/\r\n?/g, '\n');
  t = t.replace(/[ﬀ-ﬄ]/g, ch => LIGATURES[ch]);
  t = t.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-');
  t = t.replace(/ /g, ' ').replace(/\t/g, ' ');
  // Words hyphenated across a line break: "algo-\nrithm" -> "algorithm"
  t = t.replace(/([a-z])-\n\s*([a-z])/g, '$1$2');
  // Page footers such as "Page 3 of 12" or a bare page number line
  t = t.split('\n').filter(l => !/^\s*(page\s+\d+(\s+of\s+\d+)?|\d{1,3})\s*$/i.test(l)).join('\n');
  t = t.replace(/[ ]{2,}/g, ' ');
  return t.replace(/\n{3,}/g, '\n\n').trim();
}

// Strong headings name the list itself; weak ones are course titles such as "DATA STRUCTURES LAB".
const STRONG_HEADING = /\b(?:list\s+of\s+(?:experiments|exercises|practicals|programs)|lab(?:oratory)?\s+(?:experiments|exercises|programs|list)|practical\s+(?:list|component)|suggested\s+experiments)\b/i;
const WEAK_HEADING = /^\s*[A-Z][A-Z &,/()-]{3,}\b(?:LAB|LABORATORY|PRACTICALS?)\s*$/;
const SECTION_END = /^\s*(?:text\s*books?|reference\s*books?|references|web\s*resources|course\s+outcomes|e-?resources|online\s+learning\s+resources)\b/i;

function collectSections(lines, isHeading) {
  const sections = [];
  for (let i = 0; i < lines.length; i++) {
    if (!isHeading(lines[i])) continue;
    let end = i + 1;
    while (end < lines.length && !SECTION_END.test(lines[end]) && !WEAK_HEADING.test(lines[end])) end++;
    const body = lines.slice(i + 1, end).join('\n').trim();
    if (body.length > 20) sections.push({ heading: lines[i].trim(), text: body, startLine: i });
    i = end - 1;
  }
  return sections;
}

/** Return the blocks of text that look like lab-experiment lists. */
export function findLabSections(text) {
  const lines = text.split('\n');
  const strong = collectSections(lines, l => STRONG_HEADING.test(l));
  return strong.length ? strong : collectSections(lines, l => WEAK_HEADING.test(l));
}

// "1.", "1)", "(1)", "Exp 1:", "Experiment-1", "Exercise 1", "Week 1:", "Week-1", "S.No 1"
const ITEM_START = /^\s*(?:(?:experiment|exp|exercise|ex|week|program|practical|lab)\s*[-.:#]?\s*(\d{1,2})\s*[-.:)]?|\(?(\d{1,2})\s*[.)]|(\d{1,2})\s+(?=[A-Z]))\s*(.*)$/i;
const SUB_ITEM = /^\s*(?:\(?[a-h]\)|\(?[a-h]\.|\(?(?:i|ii|iii|iv|v|vi|vii|viii|ix|x)\)|[-•*])\s+/i;

/** Deterministic parser. Keeps statements verbatim (only whitespace is joined). */
export function parseExperimentsHeuristic(sectionText) {
  const lines = sectionText.split('\n').map(l => l.replace(/\s+$/, ''));
  const items = [];
  let current = null;
  for (const line of lines) {
    if (!line.trim()) continue;
    const m = line.match(ITEM_START);
    const num = m && Number(m[1] || m[2] || m[3]);
    const expectedNext = current ? current.number + 1 : null;
    const isNewItem = m && num > 0 && (current === null ? num <= 2 : num === expectedNext || (/week|exercise|experiment/i.test(line) && num > current.number));
    if (isNewItem) {
      current = { number: num, label: line.slice(0, line.length - m[4].length).trim(), lines: m[4].trim() ? [m[4].trim()] : [] };
      items.push(current);
    } else if (current) {
      current.lines.push(line.trim());
    }
  }
  return items
    .map(it => {
      // continuation lines after a sub-item belong to that sub-item
      const parts = [];
      for (const l of it.lines) {
        if (SUB_ITEM.test(l) || !parts.length) parts.push(l);
        else parts[parts.length - 1] += ' ' + l;
      }
      return {
        number: it.number,
        label: it.label,
        statement: it.lines.join('\n').trim(),
        parts: parts.length > 1 ? parts : [],
        source: 'parser',
      };
    })
    .filter(e => e.statement.length >= 8);
}

export function buildExtractionPrompt(labText, { university = 'JNTUK', courseTitle = '' } = {}) {
  return [
    {
      role: 'system',
      content:
        'You extract lab experiments from Indian university syllabi (' + university + '). ' +
        'Copy every experiment statement EXACTLY as written: same words, same order, same numbers and symbols. ' +
        'Do not paraphrase, summarise, fix grammar, merge or invent experiments. ' +
        'If an experiment has sub-parts like a), b), i), ii), keep them in "parts" verbatim. ' +
        'Wrap mathematical expressions you see (formulas, equations, subscripts, exponents) in "latex" as a KaTeX string; leave "latex" empty if there are none. ' +
        'Reply with JSON only: {"experiments":[{"number":1,"label":"Week 1","statement":"...","parts":["..."],"latex":""}]}',
    },
    {
      role: 'user',
      content: (courseTitle ? `Course: ${courseTitle}\n\n` : '') + 'Syllabus lab section:\n"""\n' + labText.slice(0, 24000) + '\n"""',
    },
  ];
}

export function parseAiResponse(content) {
  if (!content) return [];
  const raw = String(content).trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start < 0 || end < start) return [];
  let parsed;
  try { parsed = JSON.parse(raw.slice(start, end + 1)); } catch { return []; }
  const list = Array.isArray(parsed) ? parsed : parsed.experiments;
  if (!Array.isArray(list)) return [];
  return list
    .filter(e => e && typeof e.statement === 'string' && e.statement.trim())
    .map((e, i) => ({
      number: Number.isInteger(e.number) && e.number > 0 ? e.number : i + 1,
      label: typeof e.label === 'string' ? e.label.trim() : '',
      statement: e.statement.trim(),
      parts: Array.isArray(e.parts) ? e.parts.filter(p => typeof p === 'string' && p.trim()).map(p => p.trim()) : [],
      latex: typeof e.latex === 'string' ? e.latex.trim() : '',
      source: 'ai',
    }));
}

const squash = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '');

/**
 * Check that an experiment's text occurs in the source. Comparison ignores case,
 * whitespace and punctuation (PDF extraction mangles those), nothing else.
 * Returns the experiment with `verbatim` and `reviewReasons` added.
 */
export function verifyVerbatim(experiment, sourceText) {
  const haystack = squash(sourceText);
  const reasons = [];
  const pieces = experiment.parts?.length ? [experiment.statement.split('\n')[0], ...experiment.parts] : [experiment.statement];
  for (const piece of pieces) {
    const needle = squash(piece.replace(SUB_ITEM, ''));
    if (needle.length && !haystack.includes(needle)) reasons.push(`Not found word-for-word in the PDF: "${piece.slice(0, 80)}"`);
  }
  return { ...experiment, verbatim: reasons.length === 0, reviewReasons: reasons };
}

function sequenceGaps(experiments) {
  const nums = experiments.map(e => e.number).sort((a, b) => a - b);
  const gaps = [];
  for (let i = 1; i < nums.length; i++) for (let n = nums[i - 1] + 1; n < nums[i]; n++) gaps.push(n);
  return gaps;
}

/**
 * Full extraction. `ai(messages)` must resolve to the model's text reply, or be
 * omitted/null to run parser-only (no API key, or offline).
 */
export async function extractExperiments(rawText, { ai = null, university, courseTitle } = {}) {
  const text = normalizeSyllabusText(rawText);
  const sections = findLabSections(text);
  const labText = sections.length ? sections.map(s => s.heading + '\n' + s.text).join('\n\n') : text;

  const parsed = sections.flatMap(s => parseExperimentsHeuristic(s.text));
  let aiItems = [];
  let aiError = null;
  if (ai) {
    try { aiItems = parseAiResponse(await ai(buildExtractionPrompt(labText, { university, courseTitle }))); }
    catch (err) { aiError = err?.message || String(err); }
  }

  // Prefer AI items that survive the verbatim check; fall back to the parser item with the same number.
  const byNumber = new Map(parsed.map(p => [p.number, p]));
  const verifiedAi = aiItems.map(e => verifyVerbatim(e, text));
  let experiments;
  if (verifiedAi.length) {
    experiments = verifiedAi.map(e => {
      if (e.verbatim) return e;
      const p = byNumber.get(e.number);
      return p ? { ...verifyVerbatim(p, text), latex: e.latex, reviewReasons: ['AI text differed from the PDF; using the text exactly as printed.'] } : e;
    });
  } else {
    experiments = parsed.map(p => verifyVerbatim(p, text));
  }

  const warnings = [];
  if (!sections.length) warnings.push('No "List of Experiments" heading found; searched the whole document. Check the list carefully.');
  if (!experiments.length) warnings.push('No experiments found. If this is a scanned PDF, the text layer may be empty; run OCR first.');
  const gaps = sequenceGaps(experiments);
  if (gaps.length) warnings.push(`Experiment numbers missing from the list: ${gaps.join(', ')}.`);
  if (aiError) warnings.push(`AI extraction failed (${aiError}); showing parser results only.`);
  if (ai && verifiedAi.length && parsed.length && Math.abs(verifiedAi.length - parsed.length) > 1) {
    warnings.push(`The AI found ${verifiedAi.length} experiments and the parser found ${parsed.length}. Check for missing or merged items.`);
  }

  return {
    experiments: experiments.map((e, i) => ({ ...e, order: i + 1, needsReview: !e.verbatim || !!e.reviewReasons?.length })),
    sections: sections.map(s => ({ heading: s.heading, startLine: s.startLine })),
    warnings,
    method: verifiedAi.length ? 'ai+verify' : 'parser',
  };
}

/** Heuristic: is the PDF text layer too thin to trust (likely scanned)? */
export function looksScanned(pageTexts) {
  if (!Array.isArray(pageTexts) || !pageTexts.length) return true;
  const chars = pageTexts.map(t => (t || '').replace(/\s/g, '').length);
  const thin = chars.filter(c => c < 40).length;
  return thin / chars.length > 0.5;
}

export const OCR_PROMPT =
  'Transcribe all text on this syllabus page exactly as printed, line by line, keeping numbering such as 1., a), Week-1. ' +
  'Do not summarise or correct anything. Output plain text only.';
