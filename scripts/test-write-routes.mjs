// A POST/PUT/PATCH/DELETE that answers 200 without ever touching the store has discarded
// whatever the user just did, while telling them it worked.
//
// This sweep found two:
//
//   POST /api/faculty/students/:id/remarks read a confidential academic remark out of the
//   body, stored nothing, wrote an audit entry reading "Faculty saved confidential academic
//   remark", and answered "Academic remark and recommendation saved." The textarea is filled
//   from the student's remark, so the lecturer reopened the student and found it empty -- and
//   the audit trail, the one place you would look to check, said it had been saved.
//
//   POST /api/faculty/resources/:id/approve answered "Extracted curriculum approved and
//   synchronized with Subject Syllabus." and changed no document's status.
//
// Known limit: a route that stores only through a helper it calls has nothing in its own
// body to match on, so this sweep reads it as a route that writes nothing. That is a false
// positive rather than a miss, which is the safe direction -- but it means a clean result
// here is not a promise that every route writes, only that every route can be seen to.
//
// Run: node --test scripts/test-write-routes.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const WRITE_KEY = /^\s*'((?:POST|PUT|PATCH|DELETE) \/[^']+)'\s*:/;
const TOUCHES_STORE = /dbStore|pool\.query|stateStore|collectionStore|writeFile/;
const ANSWERS_OK = /json\(res,\s*20\d/;

export function writesNothing(source) {
  const lines = source.split('\n').map(l => l.replace(/\r$/, ''));
  const hits = [];
  let start = null, depth = 0, header = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (start === null) {
      const m = line.match(WRITE_KEY);
      if (m) { start = i; header = m[1]; depth = 0; }
    }
    if (start === null) continue;

    depth += (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length;
    if (i > start && depth <= 0) {
      const body = lines.slice(start, i + 1).filter(l => !/^\s*\/\//.test(l)).join('\n');
      // A route that only ever refuses has nothing to store, so it is not a finding.
      if (!TOUCHES_STORE.test(body) && ANSWERS_OK.test(body)) {
        hits.push({ route: header, line: start + 1 });
      }
      start = null;
    }
  }
  return hits;
}

// Routes that legitimately store nothing, each with the reason, so that an entry cannot be
// added later without one.
const ALLOWED = new Map([
  ['POST /api/integrations/test-compiler', 'probes the compiler and reports the result; stores no setting'],
  ['POST /api/integrations/test-database', 'probes the database connection; stores no setting'],
  ['POST /api/execute', 'runs a snippet and returns its output; a run is not a submission'],
  ['POST /api/ai/tts', 'returns synthesised audio for text it was given'],
  ['POST /api/faculty/syllabus/ocr-page', 'reads text off an image and returns it; the syllabus is stored by a later step'],
  ['POST /api/lab-dashboard/ai-report', 'writes a report from records it reads and returns it; nothing about it is kept']
]);

test('no write route answers success without storing anything', () => {
  const found = writesNothing(readFileSync(join(root, 'server.mjs'), 'utf8'))
    .filter(h => !ALLOWED.has(h.route))
    .map(h => `${h.route} (line ${h.line})`);

  assert.deepEqual(found, []);
});

test('each allowed route is still there, so no allowance goes stale', () => {
  const all = writesNothing(readFileSync(join(root, 'server.mjs'), 'utf8')).map(h => h.route);
  for (const route of ALLOWED.keys()) {
    assert.ok(all.includes(route), `${route} is allowed but no longer matches; remove it`);
  }
});

test('the sweep actually finds a write route that stores nothing', () => {
  // Without this the file is decorative. The literal-route sweep in this suite returned
  // "clean" over source that definitely contained the defect, because its route pattern was
  // wrong, and nothing about it passing revealed that.
  const planted = [
    "  'POST /api/faculty/students/:id/remarks': async (req, res, { params }) => {",
    '    const { remarks } = await readBody(req);',
    '    recordAuditLog({ action: \'STUDENT_REMARK_ADDED\', entityId: params.id });',
    "    return json(res, 200, { success: true, message: 'Academic remark saved.' });",
    '  },'
  ].join('\n');

  const hits = writesNothing(planted);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].route, 'POST /api/faculty/students/:id/remarks');
});

test('a route that stores is not a finding', () => {
  const honest = [
    "  'POST /api/faculty/students/:id/remarks': async (req, res, { params }) => {",
    '    const { remarks } = await readBody(req);',
    '    dbStore.studentRemarks.push({ studentId: params.id, remarks });',
    '    return json(res, 200, { success: true });',
    '  },'
  ].join('\n');

  assert.deepEqual(writesNothing(honest), []);
});

test('a route that only ever refuses is not a finding', () => {
  const refuses = [
    "  'DELETE /api/platform/tenants/:id': async (req, res) => {",
    "    return json(res, 501, { error: 'Deleting a university is not supported.' });",
    '  },'
  ].join('\n');

  assert.deepEqual(writesNothing(refuses), [],
    'nothing was promised, so nothing was discarded');
});

test('an audit entry is not a store', () => {
  // This is the specific trap the remarks route set. It called recordAuditLog, so a sweep
  // keyed on "does this route call any function that writes" would have passed it -- while
  // the only thing written was a claim that something else had been written.
  const auditOnly = [
    "  'POST /api/faculty/resources/:id/approve': async (req, res, { params }) => {",
    "    recordAuditLog({ action: 'RESOURCE_APPROVED', entityId: params.id });",
    "    return json(res, 200, { success: true, message: 'Approved and synchronized.' });",
    '  },'
  ].join('\n');

  assert.equal(writesNothing(auditOnly).length, 1,
    'writing an audit entry saying you saved something is not saving it');
});
