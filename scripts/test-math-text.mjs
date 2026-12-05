// Maths in questions is typeset with KaTeX; everything else stays escaped text.
// Run: node --test scripts/test-math-text.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mathText, mathBlock } from '../public/math.mjs';

test('inline and display formulas are typeset', () => {
  const html = mathText('Find $x^2 + y^2$ for each pair. $$\\sum_{i=1}^{n} i$$');
  assert.match(html, /^Find <span class="katex">/);
  assert.match(html, /katex-display/);
  assert.ok(!html.includes('$'), html);
  assert.match(mathText('Use \\(a_i\\) here'), /class="katex"/);
});

test('plain text is escaped, so the result is safe for innerHTML', () => {
  assert.equal(mathText('<script>alert(1)</script> & "x"'), '&lt;script&gt;alert(1)&lt;/script&gt; &amp; &quot;x&quot;');
  assert.ok(!mathText('$<img src=x onerror=alert(1)>$').includes('<img'));
});

test('money and broken LaTeX do not break the text', () => {
  assert.equal(mathText('It costs $5 and $10 today'), 'It costs $5 and $10 today');
  assert.match(mathText('Bad $\\frac{1$ here'), /katex|\$/);
  assert.equal(mathText(''), '');
  assert.equal(mathText(null), '');
});

test('a syllabus formula field is shown on its own line', () => {
  assert.match(mathBlock('E = mc^2'), /katex-display/);
  assert.equal(mathBlock('  '), '');
});
