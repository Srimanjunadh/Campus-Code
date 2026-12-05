// Text with maths in it, shown with the maths typeset (KaTeX).
//
// Questions, test cases and viva questions may hold formulas written as LaTeX between
// $...$ (inline), $$...$$ (on its own line), \(...\) or \[...\]. Everything else in the
// text is escaped as plain text, so this is safe to put straight into innerHTML.
// The stylesheet and fonts are in public/katex (copied from the katex package).
import katex from 'katex';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// $$..$$ and \[..\] first, so a $$ is not read as two empty $..$.
const MATH = /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|\$([^$\n]+?)\$/g;

function render(tex, displayMode) {
  try {
    return katex.renderToString(tex, { displayMode, throwOnError: false, output: 'html', trust: false, strict: 'ignore' });
  } catch {
    return esc(displayMode ? `$$${tex}$$` : `$${tex}$`);
  }
}

/** Plain text with any LaTeX in it typeset, as HTML. */
export function mathText(text) {
  const s = String(text ?? '');
  let out = '';
  let last = 0;
  for (const m of s.matchAll(MATH)) {
    // "$5 and $10" is money, not maths: an inline $..$ must not start or end with a space.
    const inline = m[4];
    if (inline !== undefined && (/^\s|\s$/.test(inline))) continue;
    out += esc(s.slice(last, m.index));
    out += m[1] !== undefined ? render(m[1], true)
      : m[2] !== undefined ? render(m[2], true)
      : render(m[3] !== undefined ? m[3] : inline, false);
    last = m.index + m[0].length;
  }
  return out + esc(s.slice(last));
}

/** A whole formula (a syllabus "latex" field), typeset on its own line. */
export function mathBlock(tex) {
  return tex && String(tex).trim() ? render(String(tex).trim(), true) : '';
}
