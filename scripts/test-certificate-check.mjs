// Whether a certificate's grade is borne out by the work it was issued for.
//
// The case that matters most is 'unsupported': a certificate recording a percentage for a
// student with no graded work at all. Two of the ten on record are like that, and the public
// verification page was asserting both to anybody who scanned the code.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { substantiate, safeToAssert, substantiateAll } from '../lib/certificate-check.mjs';
import { PASS_MARK } from '../lib/grading-scale.mjs';

const store = (submissions = []) => ({
  courses: [{ id: 'c1', code: 'CS101', title: 'Programming' }],
  questions: [{ id: 'q1', courseId: 'c1' }],
  assessments: [{ id: 'a1', courseId: 'c1' }],
  submissions
});

const cert = extra => ({ userId: 'u1', courseId: 'c1', ...extra });

test('a grade the work bears out is confirmed', () => {
  const s = store([{ userId: 'u1', questionId: 'q1', scorePct: 92 }]);
  const check = substantiate(s, cert({ completionScorePct: 92, grade: 'Distinction (92%)' }));
  assert.equal(check.status, 'confirmed');
  assert.equal(safeToAssert(check), true);
  assert.match(check.note, /1 graded submission/);
});

test('rounding to a tenth is not disagreement', () => {
  const s = store([{ userId: 'u1', questionId: 'q1', scorePct: 90.4 }]);
  const check = substantiate(s, cert({ completionScorePct: 90.4, grade: 'Distinction' }));
  assert.equal(check.status, 'confirmed');
});

test('a percentage for a student with no graded work is unsupported', () => {
  // This is the finding. Two certificates on record record 60.5% and 58% for students who
  // have submitted nothing that was ever marked.
  const check = substantiate(store([]), cert({ completionScorePct: 60.5, grade: 'Ineligible (< 70%)' }));
  assert.equal(check.status, 'unsupported');
  assert.equal(safeToAssert(check), false);
  assert.match(check.note, /nothing that percentage is a percentage of/);
  assert.equal(check.fromWork.pct, null);
  assert.equal(check.fromWork.attempts, 0);
});

test('no graded work and no stated percentage is still unsupported, and says so plainly', () => {
  const check = substantiate(store([]), cert({}));
  assert.equal(check.status, 'unsupported');
  assert.match(check.note, /no graded work/i);
});

test('a grade the work contradicts is reported with both figures', () => {
  const s = store([{ userId: 'u1', questionId: 'q1', scorePct: 40 }]);
  const check = substantiate(s, cert({ completionScorePct: 94, grade: 'Distinction (94%)' }));
  assert.equal(check.status, 'differs');
  assert.equal(check.asIssued.pct, 94);
  assert.equal(check.fromWork.pct, 40);
  assert.match(check.note, /records 94%/);
  assert.match(check.note, /comes to 40%/, 'one submission takes the singular verb');
});

test('a certificate on a scale this system does not use is caught even where the figure is close', () => {
  // "Distinction (85%)" -- but 85% is First class on this system's ladder, so the certificate
  // and the system disagree about what was earned even though they agree on the number.
  const s = store([{ userId: 'u1', questionId: 'q1', scorePct: 85 }]);
  const check = substantiate(s, cert({ completionScorePct: 85, grade: 'Distinction (85%)' }));
  assert.equal(check.asIssued.bandNow, 'First class');
  assert.equal(check.fromWork.grade, 'First class');
  assert.equal(check.status, 'confirmed', 'the figure and the band both match the work');
  assert.match(check.note, /Borne out/);
});

test('the band the stored percentage falls in now is reported, whatever the certificate printed', () => {
  const check = substantiate(store([]), cert({ completionScorePct: 85, grade: 'Honors' }));
  assert.equal(check.asIssued.bandNow, 'First class');
});

test('a percentage below the pass mark falls in no band', () => {
  const check = substantiate(store([]), cert({ completionScorePct: PASS_MARK - 1 }));
  assert.equal(check.asIssued.bandNow, null);
});

test('work on another course does not substantiate this certificate', () => {
  const s = store([{ userId: 'u1', questionId: 'q-other', scorePct: 95 }]);
  const check = substantiate(s, cert({ completionScorePct: 95 }));
  assert.equal(check.status, 'unsupported');
});

test('another student’s work does not substantiate this certificate', () => {
  const s = store([{ userId: 'u2', questionId: 'q1', scorePct: 95 }]);
  const check = substantiate(s, cert({ completionScorePct: 95 }));
  assert.equal(check.status, 'unsupported');
});

test('an unmarked attempt is not graded work', () => {
  const s = store([{ userId: 'u1', questionId: 'q1', sourceCode: 'print(1)' }]);
  const check = substantiate(s, cert({ completionScorePct: 95 }));
  assert.equal(check.status, 'unsupported');
});

test('a certificate naming no course is unknown rather than unsupported', () => {
  const check = substantiate(store([]), { userId: 'u1', completionScorePct: 90 });
  assert.equal(check.status, 'unknown');
  assert.equal(safeToAssert(check), false);
  assert.match(check.note, /names no course/);
});

test('only a confirmed grade is safe for a public page to assert', () => {
  for (const status of ['differs', 'unsupported', 'unknown']) {
    assert.equal(safeToAssert({ status }), false, status);
  }
  assert.equal(safeToAssert({ status: 'confirmed' }), true);
  assert.equal(safeToAssert(null), false);
});

test('the average is over the work done, not over the work set', () => {
  const s = store([
    { userId: 'u1', questionId: 'q1', scorePct: 100 },
    { userId: 'u1', questionId: 'q1', scorePct: 80 }
  ]);
  const check = substantiate(s, cert({ completionScorePct: 90, grade: 'Distinction' }));
  assert.equal(check.fromWork.pct, 90);
  assert.equal(check.fromWork.attempts, 2);
  assert.equal(check.status, 'confirmed');
});

// --- over a list ----------------------------------------------------------------------

test('a list leads with how many do not match', () => {
  const s = store([{ userId: 'u1', questionId: 'q1', scorePct: 92 }]);
  const all = substantiateAll(s, [
    cert({ completionScorePct: 92, grade: 'Distinction (92%)' }),
    cert({ completionScorePct: 50, grade: 'Pass (50%)' }),
    { userId: 'u9', courseId: 'c1', completionScorePct: 58 }
  ]);
  assert.equal(all.counts.confirmed, 1);
  assert.equal(all.counts.differs, 1);
  assert.equal(all.counts.unsupported, 1);
  assert.equal(all.allConfirmed, false);
  assert.match(all.text, /2 of 3 do not match/);
});

test('a clean set says so rather than staying silent', () => {
  const s = store([{ userId: 'u1', questionId: 'q1', scorePct: 92 }]);
  const all = substantiateAll(s, [cert({ completionScorePct: 92, grade: 'Distinction' })]);
  assert.equal(all.allConfirmed, true);
  assert.match(all.text, /All 1 borne out/);
});

test('no certificates is not a problem to report', () => {
  const all = substantiateAll(store([]), []);
  assert.equal(all.allConfirmed, true);
  assert.match(all.text, /No certificates issued yet/);
  assert.deepEqual(all.counts, { confirmed: 0, differs: 0, unsupported: 0, unknown: 0 });
});

test('every certificate in the list is checked, not just the first', () => {
  const all = substantiateAll(store([]), [cert({}), cert({}), cert({})]);
  assert.equal(all.checked.length, 3);
  assert.equal(all.counts.unsupported, 3);
});

// --- the two checks are both load-bearing ---------------------------------------------
//
// A mutation run showed these were missing: the "differs" case above disagrees on both the
// band and the percentage at once, so dropping either check still produced the right answer
// and the tests could not tell. These two separate them.

test('a grade in the right band but several points out is a disagreement', () => {
  // 95% and 91% are both Distinction, so the band check alone would pass this.
  const s = store([{ userId: 'u1', questionId: 'q1', scorePct: 91 }]);
  const check = substantiate(s, cert({ completionScorePct: 95, grade: 'Distinction (95%)' }));
  assert.equal(check.asIssued.bandNow, 'Distinction');
  assert.equal(check.fromWork.grade, 'Distinction');
  assert.equal(check.status, 'differs', 'the same band is not the same result');
  assert.match(check.note, /comes to 91%/, 'one submission takes the singular verb');
});

test('a point either side of a band boundary is a disagreement, not rounding', () => {
  // 60% is Second class and 59% is a Pass. One point apart, so the percentage check alone
  // would wave this through as rounding; it is a different grade on the certificate.
  const s = store([{ userId: 'u1', questionId: 'q1', scorePct: 59 }]);
  const check = substantiate(s, cert({ completionScorePct: 60, grade: 'Second class (60%)' }));
  assert.equal(check.asIssued.bandNow, 'Second class');
  assert.equal(check.fromWork.grade, 'Pass');
  assert.equal(check.status, 'differs');
});

test('a tenth of a point inside the same band is rounding, and is confirmed', () => {
  const s = store([{ userId: 'u1', questionId: 'q1', scorePct: 91 }]);
  const check = substantiate(s, cert({ completionScorePct: 91.4, grade: 'Distinction' }));
  assert.equal(check.status, 'confirmed');
});

test('the verb agrees with the number of submissions', () => {
  // "The 1 graded submission on record come to 90%" was on the certificate screen until a
  // browser walk showed it. The plural was handled on the noun and not on the verb.
  const one = substantiate(
    store([{ userId: 'u1', questionId: 'q1', scorePct: 40 }]),
    cert({ completionScorePct: 94, grade: 'Distinction' })
  );
  assert.match(one.note, /1 graded submission on record comes to/);

  const many = substantiate(
    store([
      { userId: 'u1', questionId: 'q1', scorePct: 40 },
      { userId: 'u1', questionId: 'q1', scorePct: 44 }
    ]),
    cert({ completionScorePct: 94, grade: 'Distinction' })
  );
  assert.match(many.note, /2 graded submissions on record come to/);
});
