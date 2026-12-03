// Unit tests for lib/certificates.mjs, the public verification of a certificate.
// Run: node --test scripts/test-certificates.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normaliseNumber, findCertificate, publicView, verifyUrl, verifyPage, backfillNumbers } from '../lib/certificates.mjs';

// The fixture now carries the work behind the grade. It did not before, and the public page
// was happy to verify a certificate with nothing standing behind it -- which is the whole
// finding, so the fixture had to stop representing that case by accident.
const store = () => ({
  courses: [{ id: 'crs1', title: 'Programming Fundamentals', code: 'CS101' }],
  questions: [{ id: 'q1', courseId: 'crs1' }],
  assessments: [{ id: 'a1', courseId: 'crs1' }],
  submissions: [{ userId: 'u1', questionId: 'q1', scorePct: 82 }],
  certificates: [{
    id: 'cert-1',
    certificateId: 'CERT-CC-2026-A1B2C3D4',
    userId: 'u1',
    userName: 'A. Student',
    rollNumber: '22CS001',
    courseId: 'crs1',
    courseName: 'Programming Fundamentals',
    grade: 'First class (82%)',
    completionScorePct: 82,
    issuedAt: '2026-11-20T06:00:00.000Z',
    email: 'student@example.edu',
    tenantId: 't1'
  }]
});

test('a number is matched however it was typed in', () => {
  const s = store();
  assert.equal(normaliseNumber('  cert-cc-2026-a1b2c3d4 '), 'CERT-CC-2026-A1B2C3D4');
  assert.ok(findCertificate(s, ' cert-cc-2026-a1b2c3d4 '), 'case and spaces are forgiven');
  assert.equal(findCertificate(s, 'CERT-CC-2026-NOPE'), null);
  assert.equal(findCertificate(s, ''), null);
  assert.equal(findCertificate(s, undefined), null);
});

test('a real number verifies, with the course code filled in from the course', () => {
  const view = publicView(store(), findCertificate(store(), 'CERT-CC-2026-A1B2C3D4'));
  assert.equal(view.found, true);
  assert.equal(view.status, 'VALID');
  assert.equal(view.certificate.holderName, 'A. Student');
  assert.equal(view.certificate.rollNumber, '22CS001');
  assert.equal(view.certificate.courseCode, 'CS101');
  assert.equal(view.certificate.grade, 'First class (82%)');
  assert.equal(view.certificate.completionScorePct, 82);
});

test('verification never shows more than the certificate prints', () => {
  const view = publicView(store(), findCertificate(store(), 'CERT-CC-2026-A1B2C3D4'));
  const shown = JSON.stringify(view);
  for (const secret of ['student@example.edu', '"u1"', 't1']) {
    assert.equal(shown.includes(secret), false, `${secret} must not reach a page anyone can open`);
  }
  assert.deepEqual(Object.keys(view.certificate).sort(), [
    'certificateId', 'completionScorePct', 'courseCode', 'courseName', 'grade',
    'holderName', 'issuedAt', 'revokedAt', 'revokedReason', 'rollNumber'
  ]);
});

test('a certificate from before the rewrite, which names the holder differently, still verifies', () => {
  const s = store();
  delete s.certificates[0].userName;
  s.certificates[0].studentName = 'Arjun Sharma';
  assert.equal(publicView(s, findCertificate(s, 'CERT-CC-2026-A1B2C3D4')).certificate.holderName, 'Arjun Sharma');
});

test('an unknown number says so rather than failing', () => {
  const view = publicView(store(), null);
  assert.equal(view.found, false);
  assert.equal(view.status, 'NOT_FOUND');
  assert.equal(view.certificate, undefined);
});

test('a withdrawn certificate still answers, and says it was withdrawn', () => {
  const s = store();
  s.certificates[0].revokedAt = '2026-12-01T00:00:00.000Z';
  s.certificates[0].revokedReason = 'Issued against the wrong course.';
  const view = publicView(s, findCertificate(s, 'CERT-CC-2026-A1B2C3D4'));
  assert.equal(view.status, 'REVOKED');
  assert.match(view.message, /withdrawn/);
  assert.equal(view.certificate.revokedReason, 'Issued against the wrong course.');
});

test('the address in the QR code is absolute and ends at the number', () => {
  assert.equal(
    verifyUrl('cert-cc-2026-a1b2c3d4', { baseUrl: 'https://code.vignan.ac.in/' }),
    'https://code.vignan.ac.in/verify/CERT-CC-2026-A1B2C3D4'
  );
});

test('the page shows the result and escapes what it was given', () => {
  const s = store();
  s.certificates[0].userName = 'Mallory <script>alert(1)</script>';
  const view = publicView(s, findCertificate(s, 'CERT-CC-2026-A1B2C3D4'));
  const html = verifyPage(view, { qrPath: '/api/certificates/X/qr.svg', number: 'CERT-CC-2026-A1B2C3D4' });
  assert.match(html, /Certificate verified/);
  assert.match(html, /22CS001/);
  assert.equal(html.includes('<script>'), false, 'a name cannot become a script');
  assert.match(html, /&lt;script&gt;/);
});

test('the page for an unknown number carries no details and no QR code', () => {
  const html = verifyPage(publicView(store(), null), { qrPath: '/api/certificates/X/qr.svg', number: 'CERT-CC-2026-NOPE' });
  assert.match(html, /Certificate not found/);
  assert.equal(html.includes('<dl>'), false);
  assert.equal(html.includes('qr.svg'), false);
});

test('a certificate with no number is given one, and a number already held is left alone', () => {
  let n = 0;
  const suffix = () => ['AAAA1111', 'BBBB2222', 'CCCC3333'][n++];
  const s = {
    certificates: [
      { certificateId: 'CERT-CC-2026-AAAA1111', issuedAt: '2026-03-01T00:00:00Z' },
      { certificateId: '', issuedAt: '2026-07-15T00:00:00Z' },
      { issuedAt: '2025-05-05T00:00:00Z' }
    ]
  };
  assert.equal(backfillNumbers(s, suffix), 2);
  assert.equal(s.certificates[0].certificateId, 'CERT-CC-2026-AAAA1111', 'a number already printed never changes');
  assert.equal(s.certificates[1].certificateId, 'CERT-CC-2026-BBBB2222', 'a number already in use is skipped, not reissued');
  assert.equal(s.certificates[2].certificateId, 'CERT-CC-2025-CCCC3333', 'the year comes from when it was issued');
  assert.equal(backfillNumbers(s, suffix), 0, 'running again changes nothing');
});

// ---------------------------------------------------------------------------
// A grade the work does not bear out
// ---------------------------------------------------------------------------

test('a certificate with no graded work behind it is not verified', () => {
  // Two of the certificates on record are like this: a percentage for a student who has
  // submitted nothing that was ever marked. The page used to assert both as valid to
  // anybody who scanned the code.
  const s = store();
  s.submissions = [];
  const view = publicView(s, findCertificate(s, 'CERT-CC-2026-A1B2C3D4'));
  assert.equal(view.found, true, 'the number was genuinely issued');
  assert.equal(view.status, 'UNVERIFIED');
  assert.equal(view.gradeCheck.status, 'unsupported');
  assert.match(view.message, /not borne out by the work on record/);
  assert.doesNotMatch(view.message, /and is valid/);
});

test('a certificate the work contradicts is not verified, and both figures are given', () => {
  const s = store();
  s.submissions = [{ userId: 'u1', questionId: 'q1', scorePct: 41 }];
  const view = publicView(s, findCertificate(s, 'CERT-CC-2026-A1B2C3D4'));
  assert.equal(view.status, 'UNVERIFIED');
  assert.equal(view.gradeCheck.status, 'differs');
  assert.equal(view.gradeCheck.fromWorkPct, 41);
});

test('an unverified grade is still not an excuse to leak anything extra', () => {
  const s = store();
  s.submissions = [];
  const view = publicView(s, findCertificate(s, 'CERT-CC-2026-A1B2C3D4'));
  const shown = JSON.stringify(view);
  for (const secret of ['student@example.edu', '"u1"', 't1']) {
    assert.equal(shown.includes(secret), false, secret + ' must not reach a page anyone can open');
  }
});

test('a withdrawn certificate is reported as withdrawn, not merely unconfirmed', () => {
  // Withdrawal is the stronger statement and the one the reader needs first.
  const s = store();
  s.submissions = [];
  s.certificates[0].revokedAt = '2026-11-28T00:00:00.000Z';
  const view = publicView(s, findCertificate(s, 'CERT-CC-2026-A1B2C3D4'));
  assert.equal(view.status, 'REVOKED');
  assert.match(view.message, /withdrawn/);
});

test('the page labels an unconfirmed result as issued, and gives what the work comes to', () => {
  const s = store();
  s.submissions = [{ userId: 'u1', questionId: 'q1', scorePct: 41 }];
  const view = publicView(s, findCertificate(s, 'CERT-CC-2026-A1B2C3D4'));
  const html = verifyPage(view, { qrPath: '/api/certificates/X/qr.svg', number: 'X' });
  assert.match(html, /Issued, but the grade could not be confirmed/);
  assert.match(html, /Result as issued/);
  assert.match(html, /Work on record comes to/);
  assert.match(html, /41%/);
});

test('a confirmed certificate is not hedged', () => {
  const view = publicView(store(), findCertificate(store(), 'CERT-CC-2026-A1B2C3D4'));
  const html = verifyPage(view, { qrPath: '/api/certificates/X/qr.svg', number: 'X' });
  assert.match(html, /Certificate verified/);
  assert.doesNotMatch(html, /could not be confirmed/);
  assert.doesNotMatch(html, /Result as issued/);
});
