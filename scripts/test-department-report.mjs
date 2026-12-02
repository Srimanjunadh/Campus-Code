// Tests for lib/department-report.mjs.
//
// The route this replaces returned the same literal to every head of department at every
// college: "Computer Science & Engineering", 81.4%, 126 enrolments, a 92.2% pass rate and two
// invented sections. So the tests that matter are the ones proving the report is about the
// department that was asked for, and that it refuses to average work that does not exist.
//
// Run: node --test scripts/test-department-report.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  submissionPct, scoreSummary, scopeToDepartment,
  topicBreakdown, courseBreakdown, departmentReport, PASS_MARK
} from '../lib/department-report.mjs';

// A small college with two departments, so "is this the right department's data" is testable.
function store() {
  return {
    departments: [
      { id: 'dept-cs', name: 'Computer Science', code: 'CS', tenantId: 'ten-1', tenantName: 'Vignan' },
      { id: 'dept-civ', name: 'Civil Engineering', code: 'CIV', tenantId: 'ten-1', tenantName: 'Vignan' }
    ],
    users: [
      { id: 'u1', role: 'STUDENT', departmentId: 'dept-cs' },
      { id: 'u2', role: 'STUDENT', departmentId: 'dept-cs' },
      { id: 'u3', role: 'STUDENT', departmentId: 'dept-cs' },
      { id: 'u9', role: 'STUDENT', departmentId: 'dept-civ' },
      { id: 'f1', role: 'FACULTY', departmentId: 'dept-cs' },
      { id: 'h1', role: 'HOD', departmentId: 'dept-cs' },
      { id: 'f9', role: 'FACULTY', departmentId: 'dept-civ' }
    ],
    courses: [
      { id: 'c1', code: 'CS101', title: 'Programming', departmentId: 'dept-cs', enrolledStudents: 3 },
      { id: 'c2', code: 'CS201', title: 'Data Structures', departmentId: 'dept-cs', enrolledStudents: 2 },
      { id: 'c9', code: 'CIV101', title: 'Statics', departmentId: 'dept-civ', enrolledStudents: 1 }
    ],
    questions: [
      { id: 'q1', courseId: 'c1', topic: 'Loops' },
      { id: 'q2', courseId: 'c1', topic: 'Recursion' },
      { id: 'q3', courseId: 'c2', topic: 'Recursion' },
      { id: 'q9', courseId: 'c9', topic: 'Beams' }
    ],
    assessments: [
      { id: 'a1', courseId: 'c1' },
      { id: 'a9', courseId: 'c9' }
    ],
    submissions: [
      { id: 's1', userId: 'u1', questionId: 'q1', assessmentId: 'a1', score: 9, maxScore: 10 },   // 90
      { id: 's2', userId: 'u2', questionId: 'q1', assessmentId: 'a1', score: 4, maxScore: 10 },   // 40
      { id: 's3', userId: 'u1', questionId: 'q2', assessmentId: 'a1', score: 6, maxScore: 10 },   // 60
      { id: 's4', userId: 'u2', questionId: 'q3', score: 2, maxScore: 10 },                       // 20
      { id: 's9', userId: 'u9', questionId: 'q9', assessmentId: 'a9', score: 10, maxScore: 10 }   // 100, other dept
    ],
    classes: [
      { id: 'cl1', name: 'CS A', departmentId: 'dept-cs' },
      { id: 'cl9', name: 'CIV A', departmentId: 'dept-civ' }
    ]
  };
}

// ---------------------------------------------------------------------------
// A submission's percentage
// ---------------------------------------------------------------------------

test('a score out of a max is that fraction', () => {
  assert.equal(submissionPct({ score: 7, maxScore: 10 }), 70);
});

test('a stored percentage is taken as given', () => {
  assert.equal(submissionPct({ scorePct: 63, score: 1, maxScore: 10 }), 63);
});

test('tests passed out of tests run is used when there is no max score', () => {
  assert.equal(submissionPct({ score: 1, passCount: 3, totalCount: 4 }), 75);
});

test('an ungraded submission has no percentage and must not become a zero', () => {
  // A zero here would be the difference between "not marked yet" and "got everything wrong",
  // and it would drag every average on the screen down.
  assert.equal(submissionPct({ id: 'x' }), null);
  assert.equal(submissionPct({ score: 5 }), null);
  assert.equal(submissionPct({ score: 5, maxScore: 0 }), null);
  assert.equal(submissionPct(null), null);
});

// ---------------------------------------------------------------------------
// Averages and pass rates
// ---------------------------------------------------------------------------

test('the average is of the graded work, and says how much that was', () => {
  const s = scoreSummary([
    { score: 9, maxScore: 10 }, { score: 5, maxScore: 10 }, { score: 4, maxScore: 10 }
  ]);
  assert.equal(s.averagePct, 60);
  assert.equal(s.graded, 3);
  assert.equal(s.hasData, true);
});

test('ungraded work is excluded from the average and reported separately', () => {
  const s = scoreSummary([{ score: 8, maxScore: 10 }, { id: 'not marked' }, { id: 'also not' }]);
  assert.equal(s.averagePct, 80, 'the two unmarked ones did not count as zero');
  assert.equal(s.graded, 1);
  assert.equal(s.ungraded, 2);
  assert.match(s.text, /2 still ungraded/);
});

test('the pass rate is against the same pass mark the certificates use', () => {
  const s = scoreSummary([
    { score: 5, maxScore: 10 }, { score: 4, maxScore: 10 }, { score: 9, maxScore: 10 }, { score: 10, maxScore: 10 }
  ]);
  assert.equal(PASS_MARK, 50);
  assert.equal(s.passed, 3, 'exactly 50% passes');
  assert.equal(s.passRatePct, 75);
  assert.equal(s.passMark, 50);
});

test('nothing graded produces no average at all, rather than 0% or 81.4%', () => {
  const none = scoreSummary([]);
  assert.equal(none.averagePct, null);
  assert.equal(none.passRatePct, null);
  assert.equal(none.hasData, false);
  assert.match(none.text, /No submissions yet/);

  const unmarked = scoreSummary([{ id: 'a' }, { id: 'b' }]);
  assert.equal(unmarked.averagePct, null);
  assert.equal(unmarked.hasData, false);
  assert.match(unmarked.text, /none of them graded yet/);
});

// ---------------------------------------------------------------------------
// Belonging to the right department
// ---------------------------------------------------------------------------

test('a department sees its own courses, students and staff and no others', () => {
  const sc = scopeToDepartment(store(), 'dept-cs');
  assert.deepEqual(sc.courses.map(c => c.id), ['c1', 'c2']);
  assert.deepEqual(sc.students.map(u => u.id), ['u1', 'u2', 'u3']);
  assert.deepEqual(sc.faculty.map(u => u.id).sort(), ['f1', 'h1']);
  assert.deepEqual(sc.lecturers.map(u => u.id), ['f1'], 'lecturers alone, for a teaching quota');
  assert.deepEqual(sc.heads.map(u => u.id), ['h1'], 'and the head counted separately');
  assert.equal(sc.classes.length, 1);
});

test("another department's submission is not counted as this one's", () => {
  const sc = scopeToDepartment(store(), 'dept-cs');
  assert.deepEqual(sc.submissions.map(s => s.id), ['s1', 's2', 's3', 's4']);
  assert.ok(!sc.submissions.some(s => s.id === 's9'), 'the civil submission stayed in civil');
});

test('an elective sits with the department that taught it, not with the department the student belongs to', () => {
  // A computer science student taking a civil engineering elective. Civil set the work and
  // marked it, so it belongs in civil's report; computer science neither set nor marked it,
  // so claiming it would flatter or damage an average it had no part in.
  const s = store();
  s.submissions.push({ id: 'sX', userId: 'u1', questionId: 'q9', assessmentId: 'a9', score: 10, maxScore: 10 });

  assert.ok(!scopeToDepartment(s, 'dept-cs').submissions.some(x => x.id === 'sX'));
  assert.ok(scopeToDepartment(s, 'dept-civ').submissions.some(x => x.id === 'sX'));
  assert.equal(scopeToDepartment(s, 'dept-civ').submissions.length, 2);
});

test('enrolled students and students who submitted are counted as the two things they are', () => {
  // Once an elective is in, the people who submitted are not a subset of the department's own
  // students, so a report must never present one as a fraction of the other.
  const s = store();
  s.submissions.push({ id: 'sX', userId: 'u1', questionId: 'q9', assessmentId: 'a9', score: 10, maxScore: 10 });
  const r = departmentReport(s, 'dept-civ');

  assert.equal(r.counts.students, 1, 'civil has one enrolled student');
  assert.equal(r.counts.studentsWhoSubmitted, 2, 'two people submitted on civil courses');
  assert.doesNotMatch(r.caveat, /2 of 1/, 'never phrased as a fraction of the enrolled students');
  assert.match(r.caveat, /2 students/);
  assert.match(r.caveat, /1 student enrolled/);
});

test('a deactivated student is not in the headcount', () => {
  // The head of department's own overview counts active students. This counted all of them,
  // so two deactivated test records made one screen say 26 and another 28, with nothing on
  // either to say which was right.
  const s = store();
  s.users.push({ id: 'uGone', role: 'STUDENT', departmentId: 'dept-cs', active: false });
  assert.equal(scopeToDepartment(s, 'dept-cs').students.length, 3, 'still three, not four');
  assert.equal(departmentReport(s, 'dept-cs').counts.students, 3);
});

test('a record that was never deactivated is active', () => {
  // Most records do not carry the field at all. Testing `active === true` would empty every
  // department in the system.
  const s = store();
  assert.ok(s.users.every(u => !('active' in u)), 'the fixture deliberately omits the field');
  assert.equal(scopeToDepartment(s, 'dept-cs').students.length, 3);
});

test('a deactivated lecturer is not in the staff count either', () => {
  const s = store();
  s.users.push({ id: 'fGone', role: 'FACULTY', departmentId: 'dept-cs', active: false });
  assert.equal(scopeToDepartment(s, 'dept-cs').faculty.length, 2);
});

test('an unassigned student belongs to no department, not to all of them', () => {
  // The overview route used to match `(u.departmentId === deptId || !u.departmentId)`, so one
  // unassigned student was counted in every department of the college at once and the
  // departments added up to more people than the college had.
  const s = store();
  s.users.push({ id: 'uLoose', role: 'STUDENT' });
  assert.equal(scopeToDepartment(s, 'dept-cs').students.length, 3);
  assert.equal(scopeToDepartment(s, 'dept-civ').students.length, 1);

  const total = s.departments.reduce((t, d) => t + departmentReport(s, d.id).counts.students, 0);
  const enrolled = s.users.filter(u => u.role === 'STUDENT').length;
  assert.ok(total < enrolled, 'the departments must not add up to more than the college has');
  assert.equal(total, 4);
});

test('an empty department is empty, not a template', () => {
  const s = store();
  s.departments.push({ id: 'dept-new', name: 'Mechanical', code: 'ME', tenantId: 'ten-1' });
  const sc = scopeToDepartment(s, 'dept-new');
  assert.equal(sc.students.length, 0);
  assert.equal(sc.courses.length, 0);
  assert.equal(sc.submissions.length, 0);
});

// ---------------------------------------------------------------------------
// The breakdowns
// ---------------------------------------------------------------------------

test('topics come from the questions answered, not from a fixed list', () => {
  const sc = scopeToDepartment(store(), 'dept-cs');
  const topics = topicBreakdown(sc.submissions, sc.questions);
  assert.deepEqual(topics.map(t => t.topic).sort(), ['Loops', 'Recursion']);
  assert.ok(!topics.some(t => t.topic === 'Beams'), 'a topic from another department is not listed');
});

test('a topic nobody has answered does not appear with a mastery figure', () => {
  const s = store();
  s.questions.push({ id: 'qZ', courseId: 'c1', topic: 'Graph theory' });
  const sc = scopeToDepartment(s, 'dept-cs');
  assert.ok(!topicBreakdown(sc.submissions, sc.questions).some(t => t.topic === 'Graph theory'));
});

test('a topic whose work is all unmarked is not given a mastery figure either', () => {
  // Attempted but not yet graded is not the same as mastered, and not the same as failed.
  const s = store();
  s.questions.push({ id: 'qZ', courseId: 'c1', topic: 'Graph theory' });
  s.submissions.push({ id: 'sZ1', userId: 'u1', questionId: 'qZ', assessmentId: 'a1' });
  s.submissions.push({ id: 'sZ2', userId: 'u2', questionId: 'qZ', assessmentId: 'a1' });

  const sc = scopeToDepartment(s, 'dept-cs');
  const topics = topicBreakdown(sc.submissions, sc.questions);
  assert.ok(!topics.some(t => t.topic === 'Graph theory'),
    'a topic with two attempts and no marks has no average to show');
});

test('the topic list holds only the topics this department teaches, under no other name', () => {
  // A submission whose question belongs to nothing this department teaches must not be
  // swept into a catch-all bucket and averaged in.
  const s = store();
  s.submissions.push({ id: 'sOrphan', userId: 'u1', questionId: 'q-gone', assessmentId: 'a1', score: 10, maxScore: 10 });
  const sc = scopeToDepartment(s, 'dept-cs');
  const topics = topicBreakdown(sc.submissions, sc.questions);

  assert.deepEqual(topics.map(t => t.topic).sort(), ['Loops', 'Recursion'],
    'exactly the topics of this department, and nothing else');
  assert.equal(topics.reduce((t, x) => t + x.graded, 0), 4, 'the orphan was not averaged in');
});

test('the weakest topic is listed first, because that is what needs acting on', () => {
  const sc = scopeToDepartment(store(), 'dept-cs');
  const topics = topicBreakdown(sc.submissions, sc.questions);
  // Loops: 90 and 40 -> 65. Recursion: 60 and 20 -> 40.
  assert.equal(topics[0].topic, 'Recursion');
  assert.equal(topics[0].averagePct, 40);
  assert.equal(topics[1].averagePct, 65);
});

test('each course reports its own work and how many students did any', () => {
  const sc = scopeToDepartment(store(), 'dept-cs');
  const courses = courseBreakdown(sc);
  const cs101 = courses.find(c => c.code === 'CS101');
  const cs201 = courses.find(c => c.code === 'CS201');
  assert.equal(cs101.graded, 3);
  assert.equal(cs101.studentsWhoSubmitted, 2, 'u3 never submitted anything');
  assert.equal(cs201.graded, 1);
  assert.equal(cs201.averagePct, 20);
});

test('a submission is counted under one course, never two', () => {
  // Found live: a submission sat on an assessment belonging to one course while its question
  // belonged to another, and matching on either one counted it in both. The per-course rows
  // then added up to twelve graded submissions in a department that had ten.
  const s = store();
  s.submissions.push({ id: 'sBoth', userId: 'u1', assessmentId: 'a1', questionId: 'q3', score: 8, maxScore: 10 });

  const sc = scopeToDepartment(s, 'dept-cs');
  const courses = courseBreakdown(sc);
  const perCourse = courses.reduce((t, c) => t + c.graded, 0);

  assert.equal(sc.submissions.length, 5);
  assert.equal(perCourse, 5, 'the course rows add up to the department total, got ' + perCourse);
  assert.equal(courses.find(c => c.code === 'CS101').graded, 4, 'the assessment decides, not the question');
  assert.equal(courses.find(c => c.code === 'CS201').graded, 1);
});

test('a course with no work says so instead of showing an average', () => {
  const s = store();
  s.courses.push({ id: 'c3', code: 'CS301', title: 'Compilers', departmentId: 'dept-cs' });
  const sc = scopeToDepartment(s, 'dept-cs');
  const compilers = courseBreakdown(sc).find(c => c.code === 'CS301');
  assert.equal(compilers.averagePct, null);
  assert.equal(compilers.hasData, false);
  assert.equal(compilers.studentsWhoSubmitted, 0);
});

// ---------------------------------------------------------------------------
// The whole report
// ---------------------------------------------------------------------------

test('the report is about the department asked for, by name', () => {
  const cs = departmentReport(store(), 'dept-cs');
  const civ = departmentReport(store(), 'dept-civ');
  assert.equal(cs.department.name, 'Computer Science');
  assert.equal(civ.department.name, 'Civil Engineering');
  assert.notEqual(cs.overall.averagePct, civ.overall.averagePct);
  assert.equal(civ.overall.averagePct, 100, 'civil has one submission, full marks');
});

test('the headline numbers are the real counts', () => {
  const r = departmentReport(store(), 'dept-cs');
  assert.equal(r.counts.students, 3);
  assert.equal(r.counts.faculty, 2, 'everyone attached to the department');
  assert.equal(r.counts.lecturers, 1, 'the lecturer count the overview shows');
  assert.equal(r.counts.heads, 1);
  assert.equal(r.counts.courses, 2);
  assert.equal(r.counts.submissions, 4);
  assert.equal(r.counts.studentsWhoSubmitted, 2);
  // 90, 40, 60, 20
  assert.equal(r.overall.averagePct, 52.5);
  assert.equal(r.overall.passRatePct, 50);
});

test('the report says how thin its own sample is, counting only what was graded', () => {
  const s = store();
  // Three more attempts that nobody has marked. The caveat must not count these as graded.
  s.submissions.push({ id: 'n1', userId: 'u3', questionId: 'q1', assessmentId: 'a1' });
  s.submissions.push({ id: 'n2', userId: 'u3', questionId: 'q2', assessmentId: 'a1' });
  s.submissions.push({ id: 'n3', userId: 'u3', questionId: 'q3' });

  const r = departmentReport(s, 'dept-cs');
  assert.equal(r.counts.submissions, 7, 'all seven exist');
  assert.equal(r.overall.graded, 4, 'only four were marked');
  assert.equal(r.overall.ungraded, 3);
  assert.match(r.caveat, /4 graded submissions/);
  assert.doesNotMatch(r.caveat, /7 graded/, 'unmarked attempts are not graded work');
  assert.match(r.caveat, /3 students enrolled/);
});

test('a department with no graded work says that, and offers no average', () => {
  const s = store();
  s.departments.push({ id: 'dept-new', name: 'Mechanical', code: 'ME', tenantId: 'ten-1' });
  const r = departmentReport(s, 'dept-new');
  assert.equal(r.overall.hasData, false);
  assert.equal(r.overall.averagePct, null);
  assert.equal(r.overall.passRatePct, null);
  assert.deepEqual(r.topics, []);
  assert.match(r.caveat, /no graded work in this department yet/);
});

test('an unknown department is null, so a caller can return a not-found', () => {
  assert.equal(departmentReport(store(), 'dept-nope'), null);
  assert.equal(departmentReport({}, 'dept-cs'), null);
});

test('no figure in the whole report was invented', () => {
  // The shape of the old lie, checked directly: none of its numbers can appear unless the
  // records actually produce them.
  const r = departmentReport(store(), 'dept-civ');
  assert.notEqual(r.department.name, 'Computer Science & Engineering');
  assert.notEqual(r.overall.averagePct, 81.4);
  assert.notEqual(r.overall.passRatePct, 92.2);
  assert.notEqual(r.counts.students, 126);
  assert.ok(!r.courses.some(c => /Section [AB]/.test(c.title || '')));
  assert.ok(!r.topics.some(t => [91, 82, 76].includes(t.averagePct) && t.graded < 2));
});

// ---------------------------------------------------------------------------
// The enrolled figure on a course row
// ---------------------------------------------------------------------------

test('a course row ignores a stored enrolment figure and counts the cohort', () => {
  // The stored field said 3 and 2 on these courses. Nothing kept it up to date, while the
  // courses screen counted the cohort live, so the two screens agreed only by luck.
  const s = store();
  s.courses[0].enrolledStudents = 999;
  const r = departmentReport(s, 'dept-cs');
  const row = r.courses.find(c => c.id === 'c1');
  assert.notEqual(row.enrolled, 999, 'the stored figure must not be believed');
});

test('a course row says which basis its enrolled figure rests on', () => {
  const r = departmentReport(store(), 'dept-cs');
  for (const row of r.courses) {
    assert.ok(['enrolment', 'class', 'none'].includes(row.cohortBasis), row.code + ': ' + row.cohortBasis);
  }
});

test('an explicit enrolment is what the course row reports', () => {
  const s = store();
  const studentId = s.users.find(u => u.role === 'STUDENT' && u.departmentId === 'dept-cs').id;
  s.enrolments = [{ id: 'e1', courseId: 'c1', userId: studentId }];
  const row = departmentReport(s, 'dept-cs').courses.find(c => c.id === 'c1');
  assert.equal(row.enrolled, 1);
  assert.equal(row.cohortBasis, 'enrolment');
});

test('a course nobody is on reports no enrolment rather than the department', () => {
  const s = store();
  s.courses.push({ id: 'c-empty', code: 'CS999', title: 'Nobody takes this', departmentId: 'dept-cs' });
  const row = departmentReport(s, 'dept-cs').courses.find(c => c.id === 'c-empty');
  assert.equal(row.enrolled, null);
  assert.equal(row.cohortBasis, 'none');
});

test('two courses in one department do not automatically report the same enrolment', () => {
  // The finding: every course in a department reported the department's own student count.
  const s = store();
  const deptStudents = s.users.filter(u => u.role === 'STUDENT' && u.departmentId === 'dept-cs').length;
  const r = departmentReport(s, 'dept-cs');
  for (const row of r.courses) {
    if (row.enrolled !== null) {
      assert.notEqual(row.enrolled, deptStudents,
        row.code + ' reports the whole department as its cohort');
    }
  }
});
