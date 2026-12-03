// Every form sends what the route it posts to insists on.
//
// Two primary actions were dead on arrival and nothing noticed. "Publish Assessment" posted
// title, kind and durationMinutes; POST /api/assessments has required a courseId since it
// stopped defaulting to crs-1. "Publish & Notify Students" posted title, message, priority and
// a fixed targetSections; POST /api/faculty/announcements has required a courseId or a classId
// since it stopped defaulting to one university's subject. Both answered 400 every single
// time they were used.
//
// That is the cost of tightening a route without re-reading its callers, and it is invisible
// to everything else in this suite: the routes are correct, their own tests pass, the client
// parses, the bundle builds, and no sweep that sends its own request bodies can see what the
// interface sends. Only a person clicking the button finds it -- which is how it was found.
//
// So this reads both sides of the contract out of the source. From server.mjs, the fields a
// route refuses to work without. From public/app.js, the keys each `request(path, { method,
// body: JSON.stringify({...}) })` call site actually sends. Then it compares them.
//
// Two guard shapes are understood, because both are used:
//
//   if (!title || !kind || !courseId)        every one of them is required
//   if (!annCourse && !annClass)            at least one of them is required
//
// The second reads derived variables rather than body fields, so a derived name is resolved
// back to the body field named on the line that declares it.
//
// Run: node --test scripts/test-request-shapes.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const lines = (src) => src.split('\n').map(l => l.replace(/\r$/, ''));

const ROUTE_KEY = /^\s*'((?:GET|POST|PUT|PATCH|DELETE) \/[^']+)'\s*:/;
// Two shapes, because both are used: destructuring straight off readBody, and reading the
// body into a variable and destructuring from that one line later.
const BODY_DESTRUCTURE = /(?:const|let)\s*\{([^}]*)\}\s*=\s*(?:(?:await\s+)?readBody\(req\)|body)\s*;/s;

/** The identifiers a destructuring pattern binds, ignoring defaults and renames. */
function boundNames(pattern) {
  return pattern.split(',')
    .map(part => part.split(/[:=]/)[0].trim().replace(/^\.\.\./, ''))
    .filter(name => /^[A-Za-z_$][\w$]*$/.test(name));
}

/**
 * For each write route: `all` (every field required) and `any` (at least one required),
 * expressed in terms of the route's own body fields.
 */
export function serverRequirements(src) {
  const ls = lines(src);
  const out = new Map();
  let start = null, depth = 0, header = '';

  for (let i = 0; i < ls.length; i++) {
    if (start === null) {
      const m = ls[i].match(ROUTE_KEY);
      if (m) { start = i; header = m[1]; depth = 0; }
    }
    if (start === null) continue;
    depth += (ls[i].match(/\{/g) || []).length - (ls[i].match(/\}/g) || []).length;
    if (i <= start || depth > 0) continue;

    const bodyLines = ls.slice(start, i + 1).filter(l => !/^\s*\/\//.test(l));
    const body = bodyLines.join('\n');
    start = null;

    const destructured = body.match(BODY_DESTRUCTURE);
    if (!destructured) continue;
    const fields = new Set(boundNames(destructured[1]));
    if (!fields.size) continue;

    // A field given a default in the destructuring is optional by construction, whatever a
    // later guard says about the variable.
    const defaulted = new Set(
      destructured[1].split(',')
        .filter(part => part.includes('='))
        .map(part => part.split('=')[0].trim())
    );

    // A derived name counts as the body field its declaration reads, so a guard written
    // against the lookup result still names a field the caller has to send.
    const derived = new Map();
    for (const line of bodyLines) {
      const d = line.match(/^\s*const\s+([A-Za-z_$][\w$]*)\s*=\s*(.+)$/);
      if (!d || fields.has(d[1])) continue;
      const seen = [...fields].filter(f => new RegExp(`\\b${f}\\b`).test(d[2]));
      if (seen.length === 1) derived.set(d[1], seen[0]);
    }

    const resolve = (name) => (fields.has(name) ? name : derived.get(name));
    const all = new Set();
    const any = [];

    for (const guard of body.matchAll(/if\s*\(([^;{]*?)\)\s*(?:\{\s*)?return json\(res,\s*400/g)) {
      const cond = guard[1];
      if (/&&/.test(cond) && /\|\|/.test(cond)) continue;   // too tangled to read confidently

      const named = [...cond.matchAll(/!\s*([A-Za-z_$][\w$.]*)/g)]
        .map(m => resolve(m[1].split('.')[0]))
        .filter(Boolean);
      if (!named.length) continue;

      if (/&&/.test(cond)) {
        // At least one of the group. A default does not excuse a field here: the
        // announcement route defaults courseId and classId to null and still refuses a
        // request carrying neither.
        if (named.length > 1) any.push([...new Set(named)]);
      } else {
        // Every one of them, and here a default genuinely does mean optional.
        named.filter(n => !defaulted.has(n)).forEach(n => all.add(n));
      }
    }

    if (all.size || any.length) out.set(header, { all: [...all], any });
  }
  return out;
}

/** Each `request('<literal path>', { method: 'POST', body: JSON.stringify({...}) })` site. */
export function clientCalls(src) {
  const calls = [];
  const re = /request\(\s*'(\/api\/[^']*)'\s*,\s*\{/g;

  for (const m of src.matchAll(re)) {
    // Walk the options object to its matching brace, so a nested body object cannot end it.
    let i = m.index + m[0].length - 1, depth = 0, end = -1;
    for (; i < src.length; i++) {
      if (src[i] === '{') depth++;
      else if (src[i] === '}' && --depth === 0) { end = i; break; }
    }
    if (end === -1) continue;

    const opts = src.slice(m.index, end + 1);
    const method = opts.match(/method:\s*'([A-Z]+)'/)?.[1] ?? 'GET';
    if (method === 'GET' || method === 'DELETE') continue;

    const stringify = opts.indexOf('JSON.stringify({');
    let keys = null;
    if (stringify !== -1) {
      let j = stringify + 'JSON.stringify('.length, d = 0, close = -1;
      for (; j < opts.length; j++) {
        if (opts[j] === '{') d++;
        else if (opts[j] === '}' && --d === 0) { close = j; break; }
      }
      if (close !== -1) {
        const literal = opts.slice(stringify + 'JSON.stringify({'.length, close);
        // Top-level keys only: a nested object's keys are not fields of this body.
        let d2 = 0;
        keys = [];
        for (const part of literal.split(/,(?![^[{(]*[\]})])/)) {
          const name = part.trim().match(/^(?:\.\.\.)?([A-Za-z_$][\w$]*)\s*(?::|$)/);
          if (name) keys.push(name[1]);
          d2 += 0;
        }
      }
    }

    const line = src.slice(0, m.index).split('\n').length;
    calls.push({ path: m[1], method, keys, line });
  }
  return calls;
}

/** The route key a client path matches, parameterised routes included. */
function routeFor(requirements, method, path) {
  const clean = path.split('?')[0];
  if (requirements.has(`${method} ${clean}`)) return `${method} ${clean}`;
  for (const key of requirements.keys()) {
    const [m, pattern] = key.split(' ');
    if (m !== method || !pattern.includes(':')) continue;
    const re = new RegExp('^' + pattern.replace(/:[^/]+/g, '[^/]+') + '$');
    if (re.test(clean)) return key;
  }
  return null;
}

export function unsatisfied(serverSrc, clientSrc) {
  const requirements = serverRequirements(serverSrc);
  const problems = [];
  let compared = 0;

  for (const call of clientCalls(clientSrc)) {
    const key = routeFor(requirements, call.method, call.path);
    if (!key || call.keys === null) continue;
    const { all, any } = requirements.get(key);
    compared++;

    const sent = new Set(call.keys);
    const missing = all.filter(f => !sent.has(f));
    if (missing.length) {
      problems.push(`app.js:${call.line} posts to ${key} without ${missing.join(', ')}`);
    }
    for (const group of any) {
      if (!group.some(f => sent.has(f))) {
        problems.push(`app.js:${call.line} posts to ${key} with none of ${group.join(' or ')}`);
      }
    }
  }
  return { problems, compared };
}

const serverSrc = () => readFileSync(join(root, 'server.mjs'), 'utf8');
const clientSrc = () => readFileSync(join(root, 'public', 'app.js'), 'utf8');

test('every form sends the fields its route requires', () => {
  const { problems, compared } = unsatisfied(serverSrc(), clientSrc());
  assert.deepEqual(problems, []);
  assert.ok(compared >= 25,
    `only ${compared} call sites were matched to a route, so this proves little`);
});

test('the two routes this test was written for are read correctly', () => {
  const requirements = serverRequirements(serverSrc());

  const asm = requirements.get('POST /api/assessments');
  assert.ok(asm, 'POST /api/assessments declares required fields');
  assert.deepEqual([...asm.all].sort(), ['courseId', 'kind', 'title']);

  const ann = requirements.get('POST /api/faculty/announcements');
  assert.ok(ann, 'POST /api/faculty/announcements declares required fields');
  assert.deepEqual([...ann.all].sort(), ['message', 'title']);
  assert.deepEqual(ann.any.map(g => [...g].sort()), [['classId', 'courseId']],
    'an announcement needs a subject or a class -- the either-or shape');
});

test('the client side is read correctly', () => {
  const calls = clientCalls(clientSrc());
  // Two screens post an assessment. This is the lecturer's Schedule New Assessment form,
  // the one that sends a class; the other is the platform administrator's.
  const asm = calls.find(c =>
    c.path === '/api/assessments' && c.method === 'POST' && c.keys.includes('classId'));
  assert.ok(asm, "the lecturer's assessment form was found");
  for (const field of ['title', 'kind', 'courseId', 'classId', 'durationMinutes']) {
    assert.ok(asm.keys.includes(field), `the assessment form sends ${field}`);
  }

  // Both question forms, which the comparison found dead for the same reason.
  const questions = calls.filter(c => c.path === '/api/questions' && c.method === 'POST');
  assert.equal(questions.length, 2, 'both question forms were found');
  for (const q of questions) {
    assert.ok(q.keys.includes('courseId'), `app.js:${q.line} sends the subject`);
  }

  const ann = calls.find(c => c.path === '/api/faculty/announcements' && c.method === 'POST');
  assert.ok(ann, 'the announcement form was found');
  assert.ok(ann.keys.includes('courseId') && ann.keys.includes('classId'));
});

test('a form that stops sending a required field is caught', () => {
  // The check on the check, in both shapes. Put each defect back and the comparison must
  // fail. Without this a pattern that quietly matched nothing -- a changed route key, a
  // reworded guard, a body built somewhere other than JSON.stringify -- would report every
  // form correct, which is indistinguishable from every form being correct.
  const server = serverSrc();

  const noCourse = clientSrc().replace(
    'body: JSON.stringify({ title, kind, courseId, classId, durationMinutes })',
    'body: JSON.stringify({ title, kind, durationMinutes })'
  );
  assert.notEqual(noCourse, clientSrc(), 'the assessment form still posts courseId');
  const a = unsatisfied(server, noCourse);
  assert.ok(a.problems.some(p => p.includes('/api/assessments') && p.includes('courseId')),
    `expected the missing courseId to be reported; saw ${JSON.stringify(a.problems)}`);

  const noAudience = clientSrc().replace(
    'body: JSON.stringify({ title, message, priority, courseId, classId })',
    "body: JSON.stringify({ title, message, priority, targetSections: ['Section A'] })"
  );
  assert.notEqual(noAudience, clientSrc(), 'the announcement form still posts an audience');
  const b = unsatisfied(server, noAudience);
  assert.ok(b.problems.some(p => p.includes('/api/faculty/announcements') && p.includes('none of')),
    `expected the missing audience to be reported; saw ${JSON.stringify(b.problems)}`);
});

test('an optional field is not reported as required', () => {
  // A field with a default in the destructuring is optional however a later guard reads. The
  // announcement route destructures priority = 'NORMAL'; a form omitting it is correct.
  const requirements = serverRequirements(serverSrc());
  for (const [route, { all, any }] of requirements) {
    assert.equal(all.includes('priority'), false, `${route} treats priority as required`);
    for (const group of any) {
      assert.equal(group.includes('priority'), false, `${route} treats priority as required`);
    }
  }
});
