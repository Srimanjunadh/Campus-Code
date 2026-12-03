// A sweep over the routes the last round of fixes touched, checking that nothing hands the
// browser a credential, a hash, or a figure that nothing stands behind.
//
// Run against a running server: node scripts/verify-fixes.mjs
const BASE = process.env.BASE || 'http://localhost:3101';

const login = async (email, password) => {
  const r = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const d = await r.json();
  if (!d.token) throw new Error(`${email}: ${d.error || 'no token'}`);
  return d.token;
};

const get = async (path, token) => {
  const r = await fetch(BASE + path, { headers: token ? { authorization: `Bearer ${token}` } : {} });
  return { status: r.status, text: await r.text() };
};

let problems = 0;
const check = (ok, label, detail = '') => {
  console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${label}${ok || !detail ? '' : ' -- ' + detail}`);
  if (!ok) problems += 1;
};

const admin = await login('smn@gmail.com', '1122');
const hod = await login('hod@gmail.com', '1122');
const student = await login('CS2026-002', '1122');

// --- 1. nothing ships a credential or a hash -------------------------------------------
console.log('\nCredentials never reach the browser');
const credentialRoutes = [
  ['/api/users', admin],
  ['/api/faculty/students', admin],
  ['/api/faculty/students/credentials', admin],
  ['/api/faculty/students/credentials', hod],
  ['/api/auth/me', student],
  ['/api/departments', admin]
];
for (const [path, token] of credentialRoutes) {
  const { text } = await get(path, token);
  const hash = /"passwordHash"|\$2[aby]\$/.test(text);
  // "password" alone is fine -- mustChangePassword and passwordPending are both flags.
  const plain = /"password"\s*:/.test(text);
  check(!hash && !plain, `${path} carries no password`, hash ? 'a bcrypt hash is in the response' : 'a password field is in the response');
}

// --- 2. no figure is asserted without something behind it ------------------------------
console.log('\nFigures are measured or absent, never invented');

const { text: usersText } = await get('/api/users', admin);
const users = JSON.parse(usersText).users || [];
const students = users.filter(u => u.role === 'STUDENT');
check(students.length > 0, 'there are students to check');

// The old code gave every unmeasured student the same profile: 10 of 16 labs, a five day
// streak and 70%. If those exact values appear across most of the cohort, it is back.
const seventy = students.filter(s => s.overallAvgScore === 70).length;
const tenOfSixteen = students.filter(s => s.labsCompleted === 10 && s.totalLabs === 16).length;
const fiveDay = students.filter(s => s.streakDays === 5).length;
check(seventy < students.length / 2, 'not half the cohort averages exactly 70%', `${seventy} of ${students.length} do`);
check(tenOfSixteen === 0, 'nobody is on the old 10-of-16 lab default', `${tenOfSixteen} are`);
check(fiveDay < students.length / 2, 'not half the cohort has a five day streak', `${fiveDay} do`);

const nullAvg = students.filter(s => s.overallAvgScore === null).length;
check(nullAvg > 0, 'students with no graded work report no average', 'every student has an average, which is suspicious');

const { text: facultyText } = await get('/api/faculty/students', admin);
const perf = JSON.parse(facultyText).students || [];
check(!/topicStrengths|topicNeedsImprovement/.test(facultyText), 'the invented per-topic verdicts are gone');
check(perf.every(s => s.rollNumber === null || /\d/.test(s.rollNumber)), 'no roll number is invented from a row index');
const examEqualsMinusFour = perf.filter(s =>
  Number.isFinite(s.examAvgScore) && Number.isFinite(s.assignmentAvgScore) &&
  Math.abs(s.examAvgScore - (s.assignmentAvgScore - 4)) < 0.001
).length;
check(examEqualsMinusFour < Math.max(1, perf.length / 2),
  'the exam average is not just the assignment average minus four', `${examEqualsMinusFour} of ${perf.length} are`);

// --- 3. labs count what is set ---------------------------------------------------------
console.log('\nLabs report the experiments they actually have');
const { text: labsText } = await get('/api/student/labs', student);
const labs = JSON.parse(labsText).labs || [];
check(labs.every(l => Number.isFinite(l.totalExperiments)), 'every lab reports a counted total');
check(labs.every(l => l.completedExperiments <= l.totalExperiments), 'nobody has completed more than exists');
const claimsSix = labs.filter(l => l.experimentsCount === 6 && l.totalExperiments === 0).length;
check(claimsSix === 0, 'no lab claims six experiments while having none', `${claimsSix} do`);
for (const l of labs) console.log(`        ${l.code}: ${l.completedExperiments} of ${l.totalExperiments}`);

// --- 4. a lab that is not there is not some other lab ----------------------------------
console.log('\nA missing record is a missing record');
const missing = await get('/api/student/labs/lab-does-not-exist', student);
check(missing.status === 404, 'asking for a lab that does not exist gives 404', `got ${missing.status}`);

// --- 5. certificates --------------------------------------------------------------------
console.log('\nCertificates');
const { text: certText } = await get('/api/certificates', admin);
const certs = JSON.parse(certText).certificates || [];
check(certs.every(c => c.gradeCheck && c.gradeCheck.status), 'every certificate carries a check');
check(certs.every(c => !/Prof\. Alistair Vance|Dr\. Radhakrishnan/.test(JSON.stringify(c))), 'the invented signatories are gone');
const unconfirmed = certs.filter(c => c.gradeCheck.status !== 'confirmed').length;
console.log(`        ${certs.length} on record, ${unconfirmed} not borne out by the work`);

// --- 6. the tutor does not invent a review ---------------------------------------------
console.log('\nThe tutor answers or says it cannot');
const tutor = await fetch(`${BASE}/api/ai/chat`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', authorization: `Bearer ${student}` },
  body: JSON.stringify({ prompt: 'hint please', context: 'def f(): pass' })
});
const tutorBody = await tutor.text();
check(tutor.status === 200 || (tutor.status === 503 && /tutorUnavailable/.test(tutorBody)),
  'the tutor either answers or reports itself unavailable', `status ${tutor.status}`);
check(!/Your approach is promising/.test(tutorBody), 'the canned review is gone');

// --- 7. the portal address is not a hardcoded loopback ---------------------------------
console.log('\nThe portal address comes from configuration');
const { text: credText } = await get('/api/faculty/students/credentials', admin);
check(!/127\.0\.0\.1:3101/.test(credText) || process.env.BASE === undefined,
  'loginUrl is derived rather than hardcoded');

console.log(`\n${problems === 0 ? 'All checks passed.' : problems + ' problem(s).'}`);
process.exit(problems === 0 ? 0 : 1);
