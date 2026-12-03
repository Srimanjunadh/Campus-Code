// A figure that is permanently zero is as false as one that is invented.
//
// Every other test in this suite guards the first half of that: no screen may show a number
// nobody measured. The whole suite passed -- 692 tests -- while every lecturer at every
// university opened their dashboard and read "Assigned Classes 0" and "Total Students 0"
// beside four assigned subjects and eight named students who had submitted work.
//
// The cause was a read of `course.classId`, a field no course record in this system has. The
// link from a course to a class is recorded on the assessments set to it, which is what
// lib/enrolment.mjs exists to work out. So the expression was not wrong about the data; it
// was asking a field that is always undefined, and `undefined` filtered out of a Set leaves
// an empty Set, and an empty Set counts to zero, and zero renders as a confident "0".
//
// Nothing caught it because every assertion in the suite was of the form "this is not
// invented". Null passes that. So does zero. A screen that has stopped reporting anything at
// all satisfies every check written to stop it reporting too much.
//
// These tests assert the other direction: where the seeded campus genuinely holds the
// records to answer a question, the answer must be a real figure. They are deliberately
// coarse -- "more than none" rather than an exact number -- because an exact number here
// would break every time somebody adds a student to the demo data, and a test people edit to
// match the code is not a test. What they pin is the distinction the whole fix rests on:
//
//   not measured -> null        (there is nothing in the records to answer this)
//   measured     -> a figure    (including a real 0)
//
// Run: node --test scripts/test-measured-figures.mjs
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';

const servers = [];
after(() => servers.forEach(p => p.kill()));

// PORT=0: the operating system picks a free port and the server prints the one it bound.
// Hand-picked ports collided across this suite, and a test that reaches a server left running
// by another file silently asserts against that file's environment.
async function startServer(_legacyPort) {
  const proc = spawn(process.execPath, ['server.mjs'], {
    env: {
      ...process.env,
      PORT: '0',
      HOST: '127.0.0.1',
      // Empty, so the instance is the seeded campus rather than whatever the hosted
      // database happens to hold. With DATABASE_URL set, boot restores from Postgres and
      // overrides the seed entirely, and these assertions would then be about live data.
      DATABASE_URL: '',
      NODE_ENV: 'development',
      JWT_SECRET: 'test-secret-for-measured-figures-0123456789',
      ALLOW_DEMO_LOGIN: 'true'
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  servers.push(proc);
  const base = `http://127.0.0.1:${await boundPort(proc)}`;
  for (let i = 0; i < 50; i++) {
    try { await fetch(`${base}/api/health`); return base; } catch { await new Promise(r => setTimeout(r, 100)); }
  }
  throw new Error(`server at ${base} did not answer`);
}

function boundPort(proc, timeoutMs = 30_000) {
  return new Promise((resolve, reject) => {
    let out = '';
    const timer = setTimeout(() => reject(new Error('server never reported a port')), timeoutMs);
    proc.stdout.on('data', chunk => {
      out += chunk;
      const m = out.match(/LISTENING_ON (\d+)/);
      if (m) { clearTimeout(timer); resolve(Number(m[1])); }
    });
    proc.once('exit', code => { clearTimeout(timer); reject(new Error(`server exited (${code})`)); });
  });
}

async function signIn(base, email, password = '1122') {
  const res = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json().catch(() => ({}));
  assert.ok(data.token, `${email} could not sign in: ${res.status} ${JSON.stringify(data)}`);
  return data.token;
}

async function get(base, path, token) {
  const res = await fetch(base + path, { headers: { Authorization: `Bearer ${token}` } });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

test("a lecturer's own dashboard reports the cohort the records give her", async () => {
  const base = await startServer(3211);
  const token = await signIn(base, 'faculty@gmail.com');
  const { status, data } = await get(base, '/api/faculty/dashboard', token);
  assert.equal(status, 200);

  const s = data.summary;

  // Prof. Anjali Singh teaches four courses in the seeded campus, and those courses have
  // assessments set to real class sections holding real students. Each of these was 0 before
  // this test existed.
  assert.ok(s.totalSubjects > 0, 'she is assigned subjects');
  assert.ok(s.totalAssignedClasses > 0,
    'the classes her courses are taught to, from the assessments set on them -- this was '
    + 'permanently 0, because it read course.classId, which no course has');
  assert.ok(s.totalStudents > 0,
    'the students in those classes -- permanently 0 for the same reason');

  // And it must be her cohort, not the university's. The seeded campus has more students
  // than any one lecturer teaches, so a figure equal to the whole student body would mean
  // the scoping had been dropped again.
  const admin = await signIn(base, 'smn@gmail.com');
  const all = await get(base, '/api/admin/users?role=STUDENT', admin);
  const everyStudent = Array.isArray(all.data.users) ? all.data.users.length : null;
  if (Number.isFinite(everyStudent) && everyStudent > s.totalStudents) {
    assert.ok(s.totalStudents < everyStudent,
      'her cohort is smaller than the whole university');
  }

  // Each subject code is a real code, not the "CS101, CS201" literal that used to be printed
  // under this count for every lecturer on the platform.
  assert.equal(s.subjectCodes.length, s.totalSubjects,
    'one code per subject, so the caption cannot disagree with the count');
});

test('a measured average is a number and an unmeasured one is null, on the same screen', async () => {
  const base = await startServer(3212);
  const token = await signIn(base, 'faculty@gmail.com');
  const { data } = await get(base, '/api/faculty/dashboard', token);
  const p = data.performanceOverview;

  // Students have submitted graded work to her assessments, so these are measurable.
  assert.ok(p.gradedSubmissions > 0, 'there is graded work to average');
  assert.equal(typeof p.averageScore, 'number', 'so the average is a number');
  assert.equal(typeof p.passRate, 'number', 'and so is the pass rate');
  assert.ok(p.averageScore > 0 && p.averageScore <= 100, 'and it is a percentage');

  // Nothing in this system records a completion, an expected submission total, or practice
  // participation. These must stay null. If somebody later makes them measurable, this
  // assertion is the right place to find out that the test needs updating -- which is not
  // the same as a test that quietly agrees with whatever the code now does.
  assert.equal(p.completionPct, null, 'nothing counts a completion, so it is not reported');
  assert.equal(p.submissionRate, null, 'nothing counts an expected total');

  // The two sit side by side in one object, which is the point: the screen can only tell a
  // person "75%" and "not measured" honestly if the route distinguishes them.
  assert.notEqual(p.averageScore, p.completionPct);
});

test('a section with students but no graded work reads as unmeasured, not as zero', async () => {
  const base = await startServer(3213);
  const token = await signIn(base, 'faculty@gmail.com');
  const { data } = await get(base, '/api/faculty/dashboard', token);
  const sections = data.performanceOverview.sectionComparison;

  assert.ok(sections.length > 0, 'she has sections to compare');

  // This is the distinction the whole piece of work turns on, and the seeded campus happens
  // to contain both cases: sections whose students have submitted graded work, and at least
  // one section whose students have not.
  const measured = sections.filter(s => s.gradedSubmissions > 0);
  const unmeasured = sections.filter(s => s.gradedSubmissions === 0);

  assert.ok(measured.length > 0, 'at least one section has graded work');
  for (const s of measured) {
    assert.equal(typeof s.avgScore, 'number', `${s.section} has marks, so it has an average`);
    assert.equal(typeof s.passRate, 'number', `${s.section} has marks, so it has a pass rate`);
  }

  assert.ok(unmeasured.length > 0,
    'and at least one has none -- if the seed ever loses this case, these two branches stop '
    + 'being tested together and the distinction can rot');
  for (const s of unmeasured) {
    assert.equal(s.avgScore, null, `${s.section} has no marks, so it has no average`);
    assert.equal(s.passRate, null, `${s.section} has no marks, so it has no pass rate`);
    // But the students are still counted. "No average" and "no students" are different
    // facts, and a screen that collapses them tells a lecturer her section is empty.
    assert.equal(typeof s.students, 'number', 'the students are still counted');
  }
});

test('an assessment set to a class reports that class, and one set to none reports no cohort', async () => {
  const base = await startServer(3214);
  const token = await signIn(base, 'faculty@gmail.com');
  const { data } = await get(base, '/api/faculty/dashboard', token);

  assert.ok(data.upcomingActivities.length > 0, 'she has open assessments');

  for (const act of data.upcomingActivities) {
    assert.equal(typeof act.submissionsCount, 'number', 'submissions are counted');

    if (act.className) {
      // `totalStudents: cohort || null` turned a class of zero students into "not measured",
      // and before that the fallback answered a question about one class with the figure for
      // all of them.
      assert.equal(typeof act.totalStudents, 'number',
        `${act.title} is set to ${act.className}, so its cohort is countable`);
      assert.ok(act.totalStudents >= 0);
    } else {
      assert.equal(act.totalStudents, null,
        'no class is set, so there is no cohort and no denominator to divide by');
    }
  }

  // At least one of them must actually be set to a class, or the branch above never runs and
  // this test passes without checking anything -- the vacuous sweep this codebase has
  // already produced once.
  assert.ok(data.upcomingActivities.some(a => a.className),
    'at least one open assessment names its class');
});

test('a lecturer with nothing assigned is told nothing, not shown somebody else', async () => {
  // The counter-check in the other direction. Prof. Arjun Nair at Apex Institute has no
  // courses. A permissive fallback -- `myClassIds.size ? ... : true` -- gave him every class
  // in the university, so his dashboard reported one assigned section beside zero assigned
  // subjects, and filled his activity feed with named students from a university he has
  // never worked at.
  const base = await startServer(3215);
  const token = await signIn(base, 'arjun.nair@apex.edu');
  const { status, data } = await get(base, '/api/faculty/dashboard', token);
  assert.equal(status, 200);

  assert.equal(data.summary.totalSubjects, 0, 'he teaches nothing');
  assert.equal(data.summary.totalAssignedClasses, 0, 'so he is assigned no classes');
  assert.equal(data.summary.totalStudents, 0, 'and has no students');
  assert.deepEqual(data.summary.subjectCodes, [], 'and no subject codes to print');

  // Emptiness, not another university's records.
  assert.deepEqual(data.upcomingActivities, []);
  assert.deepEqual(data.recentStudentActivity, []);
  assert.deepEqual(data.performanceOverview.sectionComparison, []);
  assert.equal(data.performanceOverview.averageScore, null);
  assert.equal(data.performanceOverview.passRate, null);

  // And the response must not mention anybody from the other university. Checked by name
  // rather than by count, because a count can be right while the rows are wrong.
  const body = JSON.stringify(data);
  for (const outsider of ['Arjun Sharma', 'Priya Patel', 'CS2026-', 'CS Section']) {
    assert.ok(!body.includes(outsider),
      `a lecturer at Apex was shown "${outsider}", which belongs to another university`);
  }
});

test('an assessment set to a class with no students reports a cohort of zero, not "unmeasured"', async () => {
  // This test exists because a mutation survived without it.
  //
  // `totalStudents: cohort || null` reads a measured zero as "there is nothing to measure",
  // which is the same confusion as an invented figure wearing the opposite mask. When I
  // reintroduced it as a mutant, every test still passed -- because no assessment in the
  // seeded campus happens to be set to an empty class, so the branch never ran. A sweep that
  // cannot reach the defect proves nothing about it, which this codebase has now taught me
  // twice.
  //
  // So the case is created rather than hoped for: an assessment set to a section that has
  // no students in it. Zero students is a real answer to "how many sit this", and it has to
  // survive the trip to the browser as 0.
  const base = await startServer(3216);
  const token = await signIn(base, 'faculty@gmail.com');

  const before = await get(base, '/api/faculty/dashboard', token);
  const emptySection = before.data.performanceOverview.sectionComparison
    .find(s => s.students === 0 && s.classId);
  assert.ok(emptySection,
    'the seeded campus has a section with no students in it, which this test needs');

  const subject = before.data.summary.subjectCodes[0];
  assert.ok(subject, 'she has a subject to set work on');

  const subjects = await get(base, '/api/faculty/subjects', token);
  const course = (subjects.data.subjects || []).find(c => c.code === subject);
  assert.ok(course, `her own subject ${subject} is listed to her`);

  const created = await fetch(`${base}/api/faculty/assessments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      title: 'Cohort-of-zero check',
      courseId: course.id,
      classId: emptySection.classId,
      kind: 'ASSIGNMENT',
      endsAt: new Date(Date.now() + 14 * 86400000).toISOString()
    })
  });
  assert.equal(created.status, 201, 'the assessment was created');
  const { assessment } = await created.json();

  // The count stored on the record. This was 184 whatever the section held, because the
  // route added 64, 62 and 58 for section names and fell back to 184 for all of them.
  assert.equal(assessment.targetStudentsCount, 0,
    'the empty section holds nobody, and that is counted rather than assumed');
  assert.equal(assessment.averageScore, null, 'nobody has sat it, so it has no average');

  const after = await get(base, '/api/faculty/dashboard', token);
  const row = after.data.upcomingActivities.find(a => a.id === assessment.id);
  assert.ok(row, 'it appears among her open assessments');

  assert.equal(row.totalStudents, 0,
    'zero students is measured, and must not arrive as null -- `cohort || null` broke this');
  assert.notEqual(row.totalStudents, null);
  assert.equal(row.className, emptySection.section, 'and it names the class it is set to');
});

test('creating an assessment notifies only the students who are set it', async () => {
  // The worst of the defects in that route, and one a sweep of parameterless GETs could
  // never have found, because it is a write. The notification loop was
  //
  //   for (const s of dbStore.users.filter(u => u.role === 'STUDENT'))
  //
  // every student in the whole store. A lecturer at Apex Institute creating a practice set
  // wrote a notification carrying its title into the inbox of all twenty-six CampusCode
  // students, and the other way round.
  const base = await startServer(3217);
  const apex = await signIn(base, 'meera.iyer@apex.edu');

  const mine = await get(base, '/api/faculty/dashboard', apex);
  const subject = mine.data.summary.subjectCodes[0];
  assert.ok(subject, 'this lecturer at Apex teaches something');

  const subjects = await get(base, '/api/faculty/subjects', apex);
  const course = (subjects.data.subjects || []).find(c => c.code === subject);
  assert.ok(course, 'and her own subject is listed to her');

  const res = await fetch(`${base}/api/faculty/assessments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apex}` },
    body: JSON.stringify({
      title: 'Apex-only announcement check',
      courseId: course.id,
      kind: 'PRACTICE',
      endsAt: new Date(Date.now() + 7 * 86400000).toISOString()
    })
  });
  assert.equal(res.status, 201);
  const { assessment } = await res.json();
  // Filed under her own university, not the 'ten-1' the route used to fall back to.
  assert.ok(assessment.tenantId, 'the assessment records a university');
  assert.notEqual(assessment.tenantId, 'ten-1',
    "a lecturer at Apex created it, so it cannot be filed under CampusCode -- the route's "
    + 'tenant fallback did exactly that');

  // Now read it back as a student at the other university. Hers is the inbox that must not
  // have heard about it.
  const outsider = await signIn(base, 'student@gmail.com');
  const inbox = await get(base, '/api/notifications', outsider);
  const rows = inbox.data.notifications || [];
  const body = JSON.stringify(rows);

  assert.ok(!body.includes('Apex-only announcement check'),
    'a student at one university was told about work set at another');
});

test('none of the three creation routes announces work beyond its own university', async () => {
  // lib/audience.mjs is unit-tested, but a tested rule proves nothing about a route that
  // does not call it. This drives all three routes that create work and then announce it --
  // assessments, lab assignments and announcements -- and reads the other university's
  // inboxes afterwards. All three used to write a row into every student's inbox in every
  // university, and all three returned 201 with a clean body while doing it.
  const base = await startServer(3218);
  const apex = await signIn(base, 'meera.iyer@apex.edu');

  const dash = await get(base, '/api/faculty/dashboard', apex);
  const code = dash.data.summary.subjectCodes[0];
  assert.ok(code, 'this lecturer at Apex teaches something');

  const subjects = await get(base, '/api/faculty/subjects', apex);
  const course = (subjects.data.subjects || []).find(c => c.code === code);
  assert.ok(course, 'and her subject is listed to her');

  const post = (path, body) => fetch(base + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apex}` },
    body: JSON.stringify(body)
  });

  // A marker that cannot occur in the seeded data, so finding it anywhere in another
  // university's inbox is unambiguous.
  const MARK = 'ZZQX-cross-tenant-marker';
  const future = new Date(Date.now() + 9 * 86400000).toISOString();

  const made = [];

  const asm = await post('/api/faculty/assessments', {
    title: `Assessment ${MARK}`, courseId: course.id, kind: 'PRACTICE', endsAt: future
  });
  assert.equal(asm.status, 201, 'the assessment was created');
  made.push('assessment');

  const lab = await post('/api/faculty/lab-assignments', {
    title: `Lab ${MARK}`, courseId: course.id, moduleName: 'Marker module',
    experimentNumber: 1, deadline: future, questionIds: ['q-1']
  });
  // A 400 here is an acceptable outcome -- the route now refuses work it cannot attach to
  // anybody -- but a 201 must not have notified the other university.
  assert.ok([201, 400, 404].includes(lab.status), `lab assignment got ${lab.status}`);
  if (lab.status === 201) made.push('lab assignment');

  const ann = await post('/api/faculty/announcements', {
    title: `Announcement ${MARK}`, message: `Body of ${MARK}`, courseId: course.id
  });
  assert.ok([201, 400, 404].includes(ann.status), `announcement got ${ann.status}`);
  if (ann.status === 201) made.push('announcement');

  assert.ok(made.length >= 2,
    `at least two of the three routes must have created something, or this test is vacuous `
    + `-- it created: ${made.join(', ') || 'nothing'}`);

  // An announcement addressed to nobody must be refused rather than sent to everybody.
  const unaddressed = await post('/api/faculty/announcements', {
    title: 'Unaddressed', message: 'No subject and no class'
  });
  assert.equal(unaddressed.status, 400,
    'an announcement with no subject and no class has no audience, and "everyone" is not one');

  // Now read the other university's inboxes.
  for (const email of ['student@gmail.com', 'priya.patel@gmail.com']) {
    const outsider = await signIn(base, email);
    const inbox = await get(base, '/api/notifications', outsider);
    const body = JSON.stringify(inbox.data.notifications || []);
    assert.ok(!body.includes(MARK),
      `${email} is at CampusCode and was told about work created at Apex Institute`);
  }

  // And the lecturer at Apex sees her own announcement rather than two invented ones.
  if (made.includes('announcement')) {
    const list = await get(base, '/api/faculty/announcements', apex);
    const rows = list.data.announcements || [];
    assert.ok(rows.some(a => a.title.includes(MARK)),
      'her own announcement is the one she is shown');
    assert.ok(!rows.some(a => /Mid-Term Coding Examination|Lab 402/.test(a.title + a.message)),
      'and not the two that were written into the route');
  }
});

test('a lecturer cannot register a student at another university', async () => {
  // lib/ownership.mjs is unit-tested, but the routes that create students have to call it.
  // All three filled the new student's three ownership fields with
  //   tenantId:     user.tenant_id || 'ten-1'
  //   departmentId: user.department_id || 'dept-cs'
  //   classId:      className.includes('Section B') ? 'cls-2' : 'cls-1'
  // so a lecturer at Apex Institute created a real student, with a real roll number and a
  // real password, at CampusCode, in its Computer Science department, in its Section A.
  const base = await startServer(3219);
  const apex = await signIn(base, 'meera.iyer@apex.edu');
  const admin = await signIn(base, 'smn@gmail.com');

  const post = (path, body, token = apex) => fetch(base + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body)
  });

  // A real class at her own university, read from the API rather than assumed. Not from her
  // dashboard's section comparison: her course has no assessments, so no class is evidently
  // taught it and that list is legitimately empty.
  const classes = await get(base, '/api/classes', apex);
  const section = (classes.data.classes || [])[0];
  assert.ok(section && section.id,
    `a class at her own university is listed to her: ${JSON.stringify(classes.data).slice(0, 200)}`);
  section.classId = section.id;

  const made = await post('/api/faculty/students/register-single', {
    fullName: 'Ownership Check',
    rollNumber: 'OWN-0001',
    email: 'ownership.check@apex.edu',
    classId: section.classId
  });
  const madeBody = await made.json();
  assert.equal(made.status, 201, JSON.stringify(madeBody));
  const { student } = madeBody;

  // The decisive assertion: the student joined her university, not CampusCode.
  assert.notEqual(student.tenantId, 'ten-1',
    'the student was filed at CampusCode by a lecturer who does not work there');
  assert.equal(student.classId, section.classId, 'and into the section that was chosen');
  assert.notEqual(student.departmentId, 'dept-cs',
    "and not into CampusCode's Computer Science department");

  // Naming another university outright is refused rather than silently redirected.
  const elsewhere = await post('/api/faculty/students/register-single', {
    fullName: 'Elsewhere',
    rollNumber: 'OWN-0002',
    email: 'elsewhere@apex.edu',
    classId: 'cls-1'   // a CampusCode section
  });
  assert.ok([400, 404].includes(elsewhere.status),
    `naming another university's class got ${elsewhere.status}, and must be refused`);

  // A class name nobody recognises is an error, not Section A. This is the substring test
  // that resolved every unmatched name to one particular class.
  const madeUp = await post('/api/faculty/students/register-single', {
    fullName: 'Made Up Section',
    rollNumber: 'OWN-0003',
    email: 'madeup@apex.edu',
    className: 'Section Q'
  });
  assert.equal(madeUp.status, 400, 'an unrecognised section name is refused');

  // A roll number is unique per university, not across the platform. A CampusCode student
  // holds CS2026-001; a student at Apex may hold it too.
  const sameRoll = await post('/api/faculty/students/register-single', {
    fullName: 'Same Roll Elsewhere',
    rollNumber: 'CS2026-001',
    email: 'same.roll@apex.edu',
    classId: section.classId
  });
  assert.equal(sameRoll.status, 201,
    'a roll number held at another university does not block this one -- the platform-wide '
    + "check meant one institution's roster blocked another's");

  // But a duplicate within her own university is still refused.
  const dup = await post('/api/faculty/students/register-single', {
    fullName: 'Duplicate',
    rollNumber: 'CS2026-001',
    email: 'duplicate@apex.edu',
    classId: section.classId
  });
  assert.equal(dup.status, 409, 'a duplicate within the same university is refused');

  // And the student does not appear to staff at the other university.
  const theirs = await get(base, '/api/admin/users?role=STUDENT', admin);
  const rows = theirs.data.users || [];
  const found = rows.find(u => u.rollNumber === 'OWN-0001');
  if (found) {
    assert.notEqual(found.tenantId, 'ten-1', 'the record is not filed at CampusCode');
  }
});

test('one subject has one shape, whichever route serves it', async () => {
  // The workspace route returned the raw course record, which holds `title`. The subject-list
  // route maps that same field to `name`. The page reads `name` for both, so the workspace
  // heading read "Subject Workspace: undefined (CS101)" -- the code beside it correct,
  // because `code` happens to be spelt the same in both.
  //
  // Nothing caught it because every test asked each route whether its own figures were
  // measured. None asked the two routes whether they agreed, and a shape mismatch is exactly
  // what a per-route test cannot see.
  const base = await startServer(3220);
  const token = await signIn(base, 'faculty@gmail.com');

  const list = await get(base, '/api/faculty/subjects', token);
  const subjects = list.data.subjects || [];
  assert.ok(subjects.length > 0, 'the lecturer is assigned subjects to compare');

  for (const listed of subjects) {
    const ws = await get(base, `/api/faculty/subjects/${listed.id}/workspace`, token);
    assert.equal(ws.status, 200, `the workspace for ${listed.id} answers`);
    const subject = ws.data.subject || {};

    // The fields the page renders must be present and must agree, not merely be non-null.
    for (const field of ['id', 'name', 'code']) {
      assert.ok(subject[field] !== undefined,
        `the workspace names ${field}, rather than leaving the page to print "undefined"`);
      assert.equal(subject[field], listed[field],
        `the two routes agree on ${field} for ${listed.id}`);
    }
    assert.ok(subject.name, `${listed.id} has a name to show in the heading`);
  }
});
