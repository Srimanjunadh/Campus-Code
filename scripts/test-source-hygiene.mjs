// Checks on the source itself, for mistakes that produce no error and no failing test --
// the page simply stops rendering halfway down, and only a browser shows it.
// Run: node --test scripts/test-source-hygiene.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const BROWSER_SOURCES = ['public/app.js', 'public/screens.mjs', 'public/view-helpers.mjs'];

test('no backtick inside an HTML comment in browser source', () => {
  // The whole of app.js renders through template literals. A backtick inside an HTML comment
  // in one of those literals closes the literal: everything after it is parsed as code, the
  // markup is cut off at that point, and the page below it silently disappears. There is no
  // exception, no console error and no failing test -- the suite stayed green while the
  // bottom half of the faculty dashboard rendered as the text "These four read".
  //
  // I have made this mistake three times in this codebase, which is why it is now a test
  // rather than a note in a comment. If this fails, reword the comment without backticks.
  const offences = [];

  for (const rel of BROWSER_SOURCES) {
    const lines = readFileSync(join(root, rel), 'utf8').split('\n');
    let inComment = false;

    lines.forEach((line, i) => {
      let rest = line;

      while (rest.length) {
        if (!inComment) {
          const open = rest.indexOf('<!--');
          if (open === -1) break;
          inComment = true;
          rest = rest.slice(open + 4);
          continue;
        }
        const close = rest.indexOf('-->');
        const segment = close === -1 ? rest : rest.slice(0, close);
        if (segment.includes('`')) {
          offences.push(`${rel}:${i + 1}: ${line.trim().slice(0, 90)}`);
        }
        if (close === -1) break;
        inComment = false;
        rest = rest.slice(close + 3);
      }
    });
  }

  assert.deepEqual(offences, [],
    'a backtick in an HTML comment closes the template literal it sits in');
});

test('the check above can actually fail', () => {
  // A hygiene check that cannot fail is worse than none, because it reads as a guarantee.
  // This runs the same scan over a known-bad string.
  const bad = '  <!-- this comment mentions `|| 78.4` and breaks the page -->';
  let inComment = false, found = false, rest = bad;

  while (rest.length) {
    if (!inComment) {
      const open = rest.indexOf('<!--');
      if (open === -1) break;
      inComment = true;
      rest = rest.slice(open + 4);
      continue;
    }
    const close = rest.indexOf('-->');
    const segment = close === -1 ? rest : rest.slice(0, close);
    if (segment.includes('`')) found = true;
    if (close === -1) break;
    inComment = false;
    rest = rest.slice(close + 3);
  }

  assert.equal(found, true, 'the scan recognises a backtick inside a comment');
});

test('no invented fallback figures in browser source', () => {
  // The defect this whole body of work keeps turning up: a missing figure replaced by a
  // plausible one. `x || 70` reads as a default and behaves as a fabrication, and because
  // 0 || 70 is 70, it also replaces real zeros.
  //
  // Matches `|| <number>` where the number is not 0 or 1 -- a genuine 0 or 1 is usually a
  // count or a flag rather than an invented measurement.
  const offences = [];

  for (const rel of BROWSER_SOURCES) {
    readFileSync(join(root, rel), 'utf8').split('\n').forEach((line, i) => {
      // Strip a trailing comment before scanning, not just skip whole-line ones. Three
      // times in this work a check of this kind has matched the explanatory comment added
      // beside the very code it describes, and reported the note as the defect.
      //
      // The split is naive about a // inside a string or a URL. That is deliberate: it can
      // only ever drop part of a line from the scan, and no line in this file carries both
      // a literal // and a figure this check needs to see.
      const code = line.split('//')[0];
      const trimmed = code.trim();
      if (!trimmed || trimmed.startsWith('*')) return;

      // A fallback on a form field the person left blank is a genuine default, not an
      // invented measurement: Number($('#asm-dur').value) || 90 means "90 minutes unless
      // you say otherwise", which is a decision about a record being created rather than a
      // claim about one that exists. Encoded as a rule rather than a list of line numbers,
      // because line numbers rot and a list invites quietly adding to it.
      if (/\.value\s*\)?\s*\|\|/.test(code)) return;

      // A lookup table's default rank for an unrecognised key orders a list; it is not a
      // figure anybody reads.
      if (/diffRank\[/.test(code)) return;

      for (const m of code.matchAll(/\|\|\s*(\d+(?:\.\d+)?)\b/g)) {
        const n = Number(m[1]);
        if (n === 0 || n === 1) continue;
        offences.push(`${rel}:${i + 1}: ${trimmed.slice(0, 90)}`);
      }
    });
  }

  assert.deepEqual(offences, [],
    'a figure nobody measured must be shown as absent, not filled in');
});

test('no route defaults a record to one particular university, department or class', () => {
  // The defect this catches cannot be caught at runtime, which is why it is here.
  //
  // Routes that create records filled in the three ownership fields like this:
  //
  //   tenantId:     user.tenant_id || 'ten-1'
  //   departmentId: user.department_id || 'dept-cs'
  //   classId:      className.includes('Section B') ? 'cls-2' : 'cls-1'
  //
  // 'ten-1' is CampusCode, 'dept-cs' is its Computer Science department, and 'cls-1' and
  // 'cls-2' are two of its four sections. A lecturer at any other university registering a
  // student created a real person, with a real roll number and a real password, filed at
  // CampusCode and visible to its staff.
  //
  // I mutation-tested the fix by restoring the fallback, and every test still passed -- as it
  // must, because every account in the seeded data has a university, so `user.tenant_id`
  // is truthy and the `||` never fires. The fallback is only reachable for an actor whose
  // university is missing, and no account like that exists to test with. A defect that no
  // runtime test can reach needs a check on the source, or it comes back.
  const offences = [];
  const SOURCES = ['server.mjs', 'lib/seed-data.mjs'];

  // The ids of the demonstration campus. Harmless as data in lib/seed-data.mjs, which is
  // where they are supposed to live; a defect anywhere they are used as a fallback.
  const FALLBACK = /(\|\||\?\?)\s*'(ten-1|dept-cs|cls-1|cls-2|usr-[a-z0-9-]+|crs-\d+|q-\d+|lab-\d+|asm-[a-z0-9-]+)'/;
  // The two-way class mapping, in any order.
  const MAPPING = /\?\s*'cls-\d+'\s*:\s*'cls-\d+'/;

  for (const rel of SOURCES) {
    readFileSync(join(root, rel), 'utf8').split('\n').forEach((line, i) => {
      const code = line.split('//')[0];
      const trimmed = code.trim();
      if (!trimmed || trimmed.startsWith('*')) return;

      // lib/seed-data.mjs is allowed to *contain* these ids -- that is what it is for. It is
      // not allowed to fall back to them, which is a different shape.
      if (FALLBACK.test(code) || MAPPING.test(code)) {
        offences.push(`${rel}:${i + 1}: ${trimmed.slice(0, 95)}`);
      }
    });
  }

  assert.deepEqual(offences, [],
    'a record whose university, department or class is unknown must be refused, not filed '
    + 'at the demonstration campus');
});

test('the fallback check above can actually fail', () => {
  // Same reason as the backtick check's self-test: a hygiene check that cannot fail reads as
  // a guarantee. Run the same two patterns over known-bad lines.
  const FALLBACK = /(\|\||\?\?)\s*'(ten-1|dept-cs|cls-1|cls-2|usr-[a-z0-9-]+|crs-\d+|q-\d+|lab-\d+|asm-[a-z0-9-]+)'/;
  const MAPPING = /\?\s*'cls-\d+'\s*:\s*'cls-\d+'/;

  const bad = [
    "      tenantId: user.tenant_id || 'ten-1',",
    "      departmentId: user.department_id || 'dept-cs',",
    "      classId: className.includes('Section B') ? 'cls-2' : 'cls-1',",
    "      tenantId: user.tenant_id ?? 'ten-1',",
    "    const q = dbStore.questions.find(x => x.id === id) || 'q-1';"
  ];
  for (const line of bad) {
    assert.ok(FALLBACK.test(line) || MAPPING.test(line),
      `the check recognises: ${line.trim()}`);
  }

  const fine = [
    "    const place = ownershipFor(dbStore, { actor: user, className, classId });",
    "  { id: 'ten-1', name: 'CampusCode University' },",
    "    if (!tenant) return fail('Your account is not attached to a university.');"
  ];
  for (const line of fine) {
    assert.ok(!FALLBACK.test(line) && !MAPPING.test(line),
      `and does not flag: ${line.trim()}`);
  }
});
