// Public certificate verification.
//
// A certificate is only worth something if the person reading a CV can check it without an
// account on this platform. Every certificate carries a number and a QR code; both lead to
// one public page that says whether the number was really issued, to whom, for what, and
// whether it has since been withdrawn.
//
// Nothing here needs a session, so nothing here may leak more than a certificate prints:
// the holder's name and roll number, the course, the grade and the dates. No email address,
// no internal user id, no campus id, no submission history.

import { substantiate, safeToAssert } from './certificate-check.mjs';

export function normaliseNumber(value) {
  return String(value ?? '').trim().toUpperCase();
}

// Finds a certificate by its printed number. Case and surrounding spaces are forgiven,
// because the number is usually typed in by hand from a printout.
export function findCertificate(store, certificateId) {
  const wanted = normaliseNumber(certificateId);
  if (!wanted) return null;
  return (store.certificates || []).find(c => normaliseNumber(c.certificateId) === wanted) || null;
}

// A certificate with no number cannot be verified by anyone, which defeats the point of
// issuing it. Three of the seeded certificates had none, so any certificate that turns up
// without one is given a number of the usual shape, once, at startup.
export function backfillNumbers(store, suffix) {
  const taken = new Set((store.certificates || []).map(c => normaliseNumber(c.certificateId)).filter(Boolean));
  let filled = 0;
  for (const cert of store.certificates || []) {
    if (normaliseNumber(cert.certificateId)) continue;
    const year = new Date(Date.parse(cert.issuedAt) || Date.now()).getFullYear();
    let number;
    do { number = `CERT-CC-${year}-${suffix()}`; } while (taken.has(number));
    taken.add(number);
    cert.certificateId = number;
    filled++;
  }
  return filled;
}

// What the public page is allowed to show. The grade is split back into its parts so the
// page can show a figure without parsing the display string.
export function publicView(store, cert) {
  if (!cert) return { found: false, status: 'NOT_FOUND', message: 'No certificate with that number has been issued.' };

  const course = (store.courses || []).find(c => c.id === cert.courseId);
  const revoked = Boolean(cert.revokedAt);

  // This page takes no session, because an employer reading a CV has no account here. That
  // makes it the one place a stored grade is asserted to a stranger as fact, so the grade is
  // checked against the holder's own work rather than printed on trust. Where it does not
  // hold up the page says so: a verification that verifies nothing is worse than none, since
  // the reader has been told the opposite.
  const check = substantiate(store, cert);
  const unverified = !revoked && !safeToAssert(check);

  return {
    found: true,
    status: revoked ? 'REVOKED' : (unverified ? 'UNVERIFIED' : 'VALID'),
    message: revoked
      ? 'This certificate was withdrawn by the issuing institution and is no longer valid.'
      : unverified
        ? 'This certificate was issued by SmartCompile, but the grade it records is not borne '
          + 'out by the work on record. Ask the issuing institution before relying on it.'
        : 'This certificate was issued by SmartCompile and is valid.',
    gradeCheck: {
      status: check.status,
      note: check.note,
      fromWorkPct: check.fromWork ? check.fromWork.pct : null,
      fromWorkGrade: check.fromWork ? check.fromWork.grade : null
    },
    certificate: {
      certificateId: normaliseNumber(cert.certificateId),
      // Certificates issued before and after the grading rewrite name the holder in
      // different fields, and both have to verify.
      holderName: cert.userName || cert.studentName || null,
      rollNumber: cert.rollNumber || null,
      courseName: cert.courseName || (course ? course.title : null),
      courseCode: course ? (course.code || null) : null,
      grade: cert.grade || null,
      completionScorePct: Number.isFinite(cert.completionScorePct) ? cert.completionScorePct : null,
      issuedAt: cert.issuedAt || null,
      revokedAt: cert.revokedAt || null,
      revokedReason: cert.revokedReason || null
    }
  };
}

// The address the QR code points at. An absolute URL, because a phone scanning a printed
// certificate has no page to resolve a relative path against.
export function verifyUrl(certificateId, { baseUrl }) {
  const root = String(baseUrl || '').replace(/\/+$/, '');
  return `${root}/verify/${encodeURIComponent(normaliseNumber(certificateId))}`;
}

const escapeHtml = text => String(text ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const showDate = value => {
  const at = Date.parse(value);
  return Number.isFinite(at)
    ? new Date(at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' })
    : null;
};

// The public page itself. It is served without a session and without the application
// bundle, so that a verifier with a phone and a slow connection gets an answer in one
// request, and so that nothing about the signed-in product is exposed here.
export function verifyPage(view, { qrPath, number }) {
  const c = view.certificate;
  // Amber, not green and not red. The number was genuinely issued, so calling it not found
  // would be wrong; the grade is not borne out, so calling it verified would be worse. The
  // reader is told exactly which of those two things is true.
  const colour = view.status === 'VALID' ? '#1f9d55'
    : view.status === 'REVOKED' ? '#c2410c'
    : view.status === 'UNVERIFIED' ? '#a16207' : '#9b1c1c';
  const heading = view.status === 'VALID' ? 'Certificate verified'
    : view.status === 'REVOKED' ? 'Certificate withdrawn'
    : view.status === 'UNVERIFIED' ? 'Issued, but the grade could not be confirmed'
    : 'Certificate not found';

  const check = view.gradeCheck || null;
  const restated = check && view.status === 'UNVERIFIED'
    ? (check.status === 'unsupported'
        ? 'No graded work on record'
        : check.fromWorkPct === null ? 'Could not be worked out'
        : `${check.fromWorkPct}%${check.fromWorkGrade ? ` (${check.fromWorkGrade})` : ''}`)
    : null;

  const rows = c ? [
    ['Certificate number', c.certificateId],
    ['Awarded to', c.holderName],
    ['Roll number', c.rollNumber],
    ['Course', c.courseCode ? `${c.courseName} (${c.courseCode})` : c.courseName],
    // Labelled "as issued" where it is not borne out, so the reader is never shown a figure
    // under a bare heading that implies this system stands behind it.
    [restated ? 'Result as issued' : 'Result', c.grade],
    ...(restated ? [['Work on record comes to', restated]] : []),
    ['Issued on', showDate(c.issuedAt)],
    ['Withdrawn on', showDate(c.revokedAt)],
    ['Reason', c.revokedReason]
  ].filter(([, value]) => value !== null && value !== undefined && value !== '') : [];

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${escapeHtml(heading)} &middot; SmartCompile</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center;
    padding: 24px; background: #efedf7; font: 400 14px/1.5 Inter, system-ui, -apple-system, "Segoe UI", sans-serif; color: #1f1b2e; }
  .card { width: 100%; max-width: 560px; background: #fff; border-radius: 16px; padding: 28px;
    box-shadow: 0 1px 2px rgba(31,27,46,.06), 0 12px 32px rgba(31,27,46,.08); }
  .brand { font-size: 12px; letter-spacing: .08em; text-transform: uppercase; color: #7c5ce0; font-weight: 600; }
  h1 { margin: 10px 0 4px; font-size: 22px; font-weight: 650; color: ${colour}; }
  p.lede { margin: 0 0 22px; color: #5b5570; }
  dl { display: grid; grid-template-columns: minmax(130px, auto) 1fr; gap: 10px 20px; margin: 0; }
  dt { color: #6d6687; }
  dd { margin: 0; font-weight: 550; overflow-wrap: anywhere; }
  .qr { margin-top: 24px; padding-top: 22px; border-top: 1px solid #e7e3f3; display: flex; gap: 18px; align-items: center; }
  .qr img { width: 104px; height: 104px; }
  .qr span { color: #6d6687; font-size: 13px; }
  footer { margin-top: 22px; color: #8b85a3; font-size: 12px; }
  @media (max-width: 440px) { .card { padding: 20px; } dl { grid-template-columns: 1fr; gap: 2px 0; } dt { margin-top: 10px; } }
</style>
</head>
<body>
  <main class="card">
    <div class="brand">SmartCompile</div>
    <h1>${escapeHtml(heading)}</h1>
    <p class="lede">${escapeHtml(view.message)}</p>
    ${rows.length ? `<dl>${rows.map(([label, value]) =>
      `<dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd>`).join('\n    ')}</dl>` : ''}
    ${c ? `<div class="qr"><img src="${escapeHtml(qrPath)}" alt="QR code for this verification page" width="104" height="104">
      <span>Scan this code, or type the certificate number at the verification page, to reach this result again.</span></div>` : ''}
    <footer>Checked ${escapeHtml(showDate(new Date().toISOString()))}. Number as entered: ${escapeHtml(number)}.</footer>
  </main>
</body>
</html>`;
}
