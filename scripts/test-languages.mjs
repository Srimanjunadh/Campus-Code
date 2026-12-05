// The language list the coding screen and the runner share (lib/languages.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { LANGUAGE_CATALOGUE, findLanguage, languageGroups, labLanguage } from '../lib/languages.mjs';
import { canonicalLanguage, judge0LanguageIds } from '../lib/runner.mjs';

test('every language has a name, a Judge0 id, an editor mode and a starter, with no clashes', () => {
  const keys = new Set(); const names = new Set(); const ids = new Set();
  for (const l of LANGUAGE_CATALOGUE) {
    assert.ok(l.key && l.name && l.editor && typeof l.starter === 'string', l.key);
    assert.ok(Number.isInteger(l.judge0) && l.judge0 > 0, `${l.key} needs a Judge0 id`);
    assert.ok(!keys.has(l.key) && !names.has(l.name) && !ids.has(l.judge0), `duplicate ${l.key}`);
    keys.add(l.key); names.add(l.name); ids.add(l.judge0);
  }
  assert.ok(LANGUAGE_CATALOGUE.length >= 35, 'every general-purpose Judge0 CE language is offered');
});

test('the languages the platform always had keep their names and Judge0 ids', () => {
  const ids = judge0LanguageIds({});
  assert.deepEqual(
    { c: ids.c, cpp: ids.cpp, java: ids.java, python: ids.python, javascript: ids.javascript, typescript: ids.typescript, sql: ids.sql, bash: ids.bash },
    { c: 50, cpp: 54, java: 62, python: 71, javascript: 63, typescript: 74, sql: 82, bash: 46 }
  );
  for (const name of ['Python', 'C', 'C++', 'Java', 'SQL', 'Bash']) assert.equal(findLanguage(name)?.name, name);
});

test('every name the picker sends reaches a Judge0 id', () => {
  const ids = judge0LanguageIds({});
  for (const l of LANGUAGE_CATALOGUE) assert.equal(ids[canonicalLanguage(l.name)], l.judge0, l.name);
  for (const [spelling, key] of [['C#', 'csharp'], ['golang', 'go'], ['F#', 'fsharp'], ['vb.net', 'vbnet'], ['Objective-C', 'objectivec'], ['Kotlin', 'kotlin']]) {
    assert.equal(canonicalLanguage(spelling), key);
  }
});

test('the picker lists every language once', () => {
  const listed = languageGroups().flatMap(g => g.languages.map(l => l.key));
  assert.equal(listed.length, LANGUAGE_CATALOGUE.length);
  assert.equal(new Set(listed).size, listed.length);
  assert.equal(languageGroups()[0].languages[0].name, 'Python');
});

test('a lab opens in its own language, or the one its name says', () => {
  assert.equal(labLanguage({ name: 'Python Programming Lab' }), 'Python');
  assert.equal(labLanguage({ name: 'C Programming & System Architecture Lab' }), 'C');
  assert.equal(labLanguage({ name: 'OOP through C++ Lab' }), 'C++');
  assert.equal(labLanguage({ name: 'Programming in C# Lab' }), 'C#');
  assert.equal(labLanguage({ name: 'Java Programming Lab' }), 'Java');
  assert.equal(labLanguage({ name: 'Data Structures Lab' }), null, 'no guess when the name does not say');
  assert.equal(labLanguage({ name: 'Data Structures Lab', language: 'java' }), 'Java', 'its own language wins');
  assert.equal(labLanguage(null), null);
});
