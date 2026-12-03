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

// A template literal does not stop interpolating inside an HTML comment. Two things in a
// comment are therefore live code: a backtick, which closes the literal outright, and a
// ${...}, which is evaluated. The second one is how `<!-- Was ${s.operational ? green :
// red} -->` turned a note about the previous version of a line into a ReferenceError that
// replaced the whole platform health page with the words "green is not defined".
//
// One function so the check and its self-test cannot drift apart.
const LIVE_IN_COMMENT = /`|\$\{/;

function liveCodeInComments(lines) {
  const hits = [];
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
      if (LIVE_IN_COMMENT.test(segment)) hits.push({ line: i + 1, text: line.trim().slice(0, 90) });
      if (close === -1) break;
      inComment = false;
      rest = rest.slice(close + 3);
    }
  });

  return hits;
}

test('no backtick or ${...} inside an HTML comment in browser source', () => {
  // A backtick closes the literal: everything after it is parsed as code, the markup is cut
  // off, and the page below it silently disappears with no exception and no failing test --
  // the suite stayed green while the bottom half of the faculty dashboard rendered as the
  // text "These four read". A ${...} is worse in one way: it runs, so a comment describing
  // what a line used to say becomes the thing that throws.
  //
  // I have made both mistakes in this codebase. If this fails, reword the comment in prose.
  const offences = [];

  for (const rel of BROWSER_SOURCES) {
    const lines = readFileSync(join(root, rel), 'utf8').split('\n');
    for (const hit of liveCodeInComments(lines)) {
      offences.push(`${rel}:${hit.line}: ${hit.text}`);
    }
  }

  assert.deepEqual(offences, [],
    'a backtick or ${...} in an HTML comment is live code, not a note');
});

test('the check above can actually fail, on both shapes', () => {
  // A hygiene check that cannot fail is worse than none, because it reads as a guarantee.
  // Both shapes are injected, because the ${...} half was added after the backtick half had
  // been passing for a while -- and a check that only ever sees one of the two defects it
  // claims to cover is the vacuous sweep again.
  assert.equal(liveCodeInComments(['  <!-- mentions `|| 78.4` and breaks the page -->']).length, 1,
    'a backtick inside a comment');

  assert.equal(liveCodeInComments(['  <!-- Was ${s.operational ? green : red} -->']).length, 1,
    'an interpolation inside a comment');

  assert.equal(liveCodeInComments([
    '  <!-- a comment opened here,',
    '       mentioning ${bad} on the next line -->'
  ]).length, 1, 'and across a comment that spans lines');

  assert.deepEqual(liveCodeInComments(['  <!-- an ordinary note about the code -->']), [],
    'prose is not a finding');

  assert.deepEqual(liveCodeInComments([
    '  <!-- note --> ${realCode} <!-- another note -->'
  ]), [], 'and interpolation outside the comment is the page working as intended');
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
  const FALLBACK = /(\|\||\?\?|(?<![=!<>])=(?!=))\s*'(ten-1|dept-cs|cls-1|cls-2|usr-[a-z0-9-]+|crs-\d+|q-\d+|lab-\d+|asm-[a-z0-9-]+)'/;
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
  const FALLBACK = /(\|\||\?\?|(?<![=!<>])=(?!=))\s*'(ten-1|dept-cs|cls-1|cls-2|usr-[a-z0-9-]+|crs-\d+|q-\d+|lab-\d+|asm-[a-z0-9-]+)'/;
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

// ---------------------------------------------------------------------------------------
// A dangling reference must not be given a plausible name.
//
// A record whose parent could not be found was handed a made-up name for that parent, and
// not consistently: a missing university came back as 'CodeLab Campus System',
// 'CampusCode University', 'University', 'Unknown University', 'All Campuses' or 'Platform
// Wide' depending on the route, so one absence read as six different institutions. The worse
// ones named something specific that exists -- a submission whose course was missing came
// back as CS101 "Programming Lab", class "CS Section A" -- so somebody reading that screen
// was reading a course code this system invented for them.
//
// No runtime test reaches these: in the seeded campus every record's parent is present, so
// the branch never runs. This is a source-level check for the same reason the demo-id
// fallback check is.
//
// `absent` describes an absence rather than inventing an identity, which is the distinction
// that matters. 'Unassigned' is allowed; 'Prof. Unassigned' was not, because it invents a
// person with a title.
// Describing an absence is allowed; inventing an identity is not. 'Unassigned' says a post is
// vacant. 'Prof. Unassigned' invents a person, and 'CS Section A' names a class that exists.
const ABSENCE_WORDS = new Set(['Unassigned', 'Not recorded', 'None', 'A student', 'work']);

const NAME_FIELD =
  /\b(tenantName|tenantCode|courseTitle|courseCode|className|departmentName|facultyName|assessmentTitle|subjectName|labName)\s*:/;

/**
 * Lines with the carriage return taken off first.
 *
 * `.` does not match `\r` in a JavaScript regex, so on a CRLF line `//.*$` never matches and
 * the comment is not stripped. Every check in this file strips comments that way, so a file
 * saved with CRLF endings quietly turned its own prose into findings -- which is how this
 * check first reported one of its own explanatory comments.
 */
function sourceLines(source) {
  return source.split('\n').map(l => l.replace(/\r$/, ''));
}

/**
 * The first version of this matched only `? 'Literal'`, which is the one shape these defects
 * did not take: in a ternary the invented name sits in the else branch, after the colon. The
 * self-test below caught it. So rather than guess at the shape, look at every string literal
 * on a line that assigns one of these fields.
 */
function nameFallbackLines(source) {
  const flagged = [];
  sourceLines(source).forEach((raw, i) => {
    const line = raw.replace(/\/\/.*$/, '');
    if (!NAME_FIELD.test(line)) return;
    for (const literal of line.match(/'[^']*'/g) || []) {
      const text = literal.slice(1, -1);
      // A capital and some length: an id like 'ten-1' is the other check's business, and a
      // separator like ' ' or ', ' is not a name at all.
      if (text.length < 3 || !/^[A-Z]/.test(text)) continue;
      if (ABSENCE_WORDS.has(text)) continue;
      flagged.push(`${i + 1}: ${line.trim()}`);
      break;
    }
  });
  return flagged;
}

test('a missing related record is not given a plausible name', () => {
  for (const file of ['server.mjs', 'public/app.js']) {
    const source = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    const flagged = nameFallbackLines(source);
    assert.deepEqual(flagged, [],
      `${file} names a related record that may not exist:\n  ${flagged.join('\n  ')}\n`
      + 'Return null and let the screen say so -- nameText() in public/view-helpers.mjs.');
  }
});

test('the invented-name check above can actually fail', () => {
  const bad = [
    "        tenantName: tenant ? tenant.name : 'Unknown University',",
    "        courseTitle: course ? course.title : 'General Coding',",
    "        className: cls ? cls.name : 'CS Section A',",
    "          tenantName: tenant?.name || 'University',",
    "        departmentName: dept ? dept.name : 'Engineering',",
    "        facultyName: faculty ? faculty.fullName : 'Prof. Unassigned'",
    "                tenantName: 'CampusCode University'".replace('tenantName:', 'tenantName: x ??'),
    "        assessmentTitle: asm ? asm.title : 'Coding Evaluation',"
  ];
  for (const line of bad) {
    assert.ok(nameFallbackLines(line).length === 1, `the check recognises: ${line.trim()}`);
  }

  const fine = [
    "        tenantName: tenant ? tenant.name : null,",
    "        courseTitle: course ? course.title : null,",
    "      tenantName: hodUser ? hodUser.fullName : 'Unassigned',",
    "        className: cls ? cls.name : null,",
    "  { id: 'ten-1', name: 'CampusCode University' },",
    "        tenantName: user.tenant_name ?? null,"
  ];
  for (const line of fine) {
    assert.deepEqual(nameFallbackLines(line), [], `and does not flag: ${line.trim()}`);
  }
});

// ---------------------------------------------------------------------------------------
// A counted figure must not fall back to a stored one.
//
// `depts.length || t.departmentsCount || 1` cannot tell "I counted nothing" from "I counted
// zero", so a university with no departments reported one, and an assessment nobody had
// submitted to reported whatever the stale denormalised field last held. The counted value
// is the answer; the stored field is a cache of it, not a better source for it.
function countFallbackLines(source) {
  const flagged = [];
  sourceLines(source).forEach((raw, i) => {
    const line = raw.replace(/\/\/.*$/, '');
    if (/\.length\s*\|\|\s*[A-Za-z_$][\w$.]*/.test(line)) flagged.push(`${i + 1}: ${line.trim()}`);
  });
  return flagged;
}

test('a counted figure is not discarded when it comes to zero', () => {
  for (const file of ['server.mjs', 'public/app.js']) {
    const source = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    const flagged = countFallbackLines(source);
    assert.deepEqual(flagged, [],
      `${file} throws away a counted zero:\n  ${flagged.join('\n  ')}\n`
      + 'Use the counted value; a real 0 is an answer.');
  }
});

test('the counted-zero check above can actually fail', () => {
  const bad = [
    "        departmentsCount: depts.length || t.departmentsCount || 1,",
    "        submissionsCount: subs.length || a.submissionsCount || 0,",
    "        facultyCount: faculty.length || tenant.facultyCount || 0,"
  ];
  for (const line of bad) {
    assert.equal(countFallbackLines(line).length, 1, `the check recognises: ${line.trim()}`);
  }

  const fine = [
    "        departmentsCount: depts.length,",
    "        total: rows.length || 0,",
    "  if (!list.length) return null;"
  ];
  for (const line of fine) {
    assert.deepEqual(countFallbackLines(line), [], `and does not flag: ${line.trim()}`);
  }
});

test('a comment is stripped on a CRLF line as well as an LF one', () => {
  // This is not hypothetical. The invented-name check above reported one of its own
  // explanatory comments as a finding, because `.` does not match `\r` in a JavaScript
  // regex: on a CRLF line `//.*$` never matches, the comment survives the strip, and prose
  // about a defect is indistinguishable from the defect.
  //
  // The failure mode that matters is the other direction. These checks scan for text, so a
  // comment that is not stripped can only ever ADD findings -- but the same `\r` would
  // defeat any check written as `^...$` over a line, and every check in this file strips
  // comments the same way. So the strip is tested on both endings.
  const defect = "        tenantName: tenant ? tenant.name : 'Unknown University',";
  const prose = "        // tenantName was 'Unknown University' here, which invented an institution.";
  const counted = '        submissionsCount: subs.length || a.submissionsCount || 0,';
  const countProse = '        // was `subs.length || a.submissionsCount`, which discarded a real zero';

  for (const [label, eol] of [['LF', '\n'], ['CRLF', '\r\n']]) {
    assert.equal(nameFallbackLines(defect + eol).length, 1,
      `${label}: the defect is still found`);
    assert.deepEqual(nameFallbackLines(prose + eol), [],
      `${label}: a comment describing the defect is not a finding`);
    assert.equal(countFallbackLines(counted + eol).length, 1,
      `${label}: the discarded count is still found`);
    assert.deepEqual(countFallbackLines(countProse + eol), [],
      `${label}: nor is a comment describing that one`);
  }
});
