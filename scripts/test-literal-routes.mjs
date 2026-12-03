// A route that never reads the store yet returns several quoted name fields is serving text
// somebody typed into it.
//
// This sweep found four: GET /api/faculty/classes, GET /api/faculty/calendar,
// GET /api/platform/health-live and GET /api/faculty/analytics. Between them they invented
// named student representatives, a mid-term examination that does not exist, a healthy worker
// queue for a component this system does not have, and a whole analytics screen -- 184
// students, 78.4% average, five units, a week of submission counts -- shown identically to
// every lecturer at every university.
//
// It is a test rather than a note because I ran it, got "clean", and nearly stopped. It was
// vacuous: rewritten from memory, it looked for routes declared `'/api/...'` when they are
// declared `'GET /api/...'`, so it matched nothing at all. The last test in this file is the
// one that matters -- it runs the sweep over source that is known to contain the defect.
//
// Run: node --test scripts/test-literal-routes.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const NAME_FIELD = /\b(name|title|code|label|status|details|section|student|faculty|teacher|subject|course|room|representative|department)\s*:\s*'[^']{3,}'/;

// Reading the store in any of these ways means the route is answering from records.
const READS_RECORDS = /dbStore|pool\.query|stateStore|collection/;

const ROUTE_KEY = /^\s*'((?:GET|POST|PUT|PATCH|DELETE) \/[^']+)'\s*:/;

export function literalRoutes(source) {
  const lines = source.split('\n').map(l => l.replace(/\r$/, ''));
  const hits = [];
  let start = null, depth = 0, header = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (start === null) {
      const m = line.match(ROUTE_KEY);
      if (m) { start = i; header = m[1]; depth = 0; }
    }
    if (start === null) continue;

    depth += (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length;
    if (i > start && depth <= 0) {
      // Comments are excluded from both halves. A comment recording what a route used to
      // invent would otherwise be read as the invention itself -- several of the routes this
      // found now carry exactly such a comment.
      const body = lines.slice(start, i + 1).filter(l => !/^\s*\/\//.test(l));
      const literals = body.filter(l => NAME_FIELD.test(l)).length;
      if (!READS_RECORDS.test(body.join('\n')) && literals >= 3) {
        hits.push({ route: header, line: start + 1, literals });
      }
      start = null;
    }
  }
  return hits;
}

// The one route whose literal strings are legitimate: they are the names of the things being
// probed -- 'Application Server (Node.js)', 'Authentication Engine (JWT & Jose)' -- which are
// the identity of each check, not data about a university. Its figures are measured; what it
// could not measure it returns as null with probed: false.
const ALLOWED = new Set(['GET /api/platform/health-live']);

test('no route serves typed-in name fields without reading the records', () => {
  const found = literalRoutes(readFileSync(join(root, 'server.mjs'), 'utf8'))
    .filter(h => !ALLOWED.has(h.route))
    .map(h => `${h.route} (line ${h.line}, ${h.literals} typed-in name fields)`);

  assert.deepEqual(found, []);
});

test('the allowed route is still there, so the allowance cannot go stale', () => {
  // An allowlist entry for a route that no longer matches is an allowance nobody is watching.
  // If health-live stops matching, this fails and the entry should be removed.
  const all = literalRoutes(readFileSync(join(root, 'server.mjs'), 'utf8')).map(h => h.route);
  for (const route of ALLOWED) {
    assert.ok(all.includes(route),
      `${route} is allowed but no longer matches; remove it from ALLOWED`);
  }
});

test('the sweep actually finds a literal route', () => {
  // This is the test that stops the file being decorative. The sweep above returned "clean"
  // against source that definitely contained three literal routes, because its route pattern
  // was wrong. Nothing about a passing sweep revealed that.
  const planted = [
    "  'GET /api/faculty/calendar': async (req, res) => {",
    "    return json(res, 200, { events: [",
    "      { title: 'CS201 Mid-Term Proctored Coding Examination', section: 'All Sections' },",
    "      { title: 'Lab 03 Submission Window', room: 'Lab 402' },",
    "      { title: 'Practice Deadline', faculty: 'Prof. Anjali Singh' }",
    '    ] });',
    '  },'
  ].join('\n');

  const hits = literalRoutes(planted);
  assert.equal(hits.length, 1, 'the planted route is found');
  assert.equal(hits[0].route, 'GET /api/faculty/calendar');
  assert.equal(hits[0].literals, 3);
});

test('a route that reads the records is not a finding, however many names it formats', () => {
  const honest = [
    "  'GET /api/faculty/calendar': async (req, res) => {",
    '    const rows = dbStore.assessments.map(a => ({',
    "      title: a.title, section: 'unused literal one', code: 'unused literal two',",
    "      name: 'unused literal three'",
    '    }));',
    '    return json(res, 200, { rows });',
    '  },'
  ].join('\n');

  assert.deepEqual(literalRoutes(honest), [],
    'reading the store is what distinguishes the two');
});

test('a comment describing a removed invention is not read as the invention', () => {
  // Every route this found now carries a comment quoting what it used to serve. If those
  // counted, each fix would leave the check failing and the natural response would be to
  // delete the evidence.
  const fixed = [
    "  'GET /api/faculty/calendar': async (req, res) => {",
    "    // Was: { title: 'CS201 Mid-Term Proctored Coding Examination', section: 'All Sections' },",
    "    //      { title: 'Lab 03 Submission Window', room: 'Lab 402' },",
    "    //      { title: 'Practice Deadline', faculty: 'Prof. Anjali Singh' }",
    '    return json(res, 200, { events: [] });',
    '  },'
  ].join('\n');

  assert.deepEqual(literalRoutes(fixed), []);
});
