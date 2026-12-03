// Tests for lib/lab-view.mjs: what a lecturer can see while a lab is running.
//
// Two groups. The first is about whether the thing is useful — does it actually find the
// student who needs help, and does it refuse to call someone stuck when they are making
// progress. The second is about the line between a teaching tool and a surveillance tool:
// who may watch, when, and what they are not allowed to see.
//
// Run: node --test scripts/test-lab-view.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  readStudent, readRoom, readOwnRow, mayWatch, inSession, observationNotice,
  STATES, ACTIVE_WINDOW_MINUTES, STUCK_AFTER_MINUTES, STUCK_AFTER_ATTEMPTS,
  GRACE_MINUTES, SESSION_LOOKBACK_HOURS, OBSERVATION_NOTICE
} from '../lib/lab-view.mjs';

const NOW = Date.parse('2026-12-02T11:00:00Z');
const ago = minutes => new Date(NOW - minutes * 60_000).toISOString();

const LAB = {
  id: 'lab-1', name: 'Data Structures Lab', tenantId: 'ten-1',
  departmentId: 'dept-cs', facultyId: 'usr-faculty',
  startsAt: new Date(NOW - 40 * 60_000).toISOString(),
  endsAt: new Date(NOW + 80 * 60_000).toISOString()
};
const EXPERIMENTS = [{ id: 'exp-1' }, { id: 'exp-2' }, { id: 'exp-3' }];

const STUDENT = { id: 'usr-s1', fullName: 'Priya Patel', rollNumber: 'CS-11' };
const run = (over, extra = {}) => ({
  userId: STUDENT.id, experimentId: 'exp-1', totalPassed: 1, totalTests: 5,
  status: 'Wrong Answer', submittedAt: ago(over), ...extra
});

// ---------------------------------------------------------------------------
// Does it find the student who needs help
// ---------------------------------------------------------------------------

test('a student who has run nothing is not started, not "no data"', () => {
  const out = readStudent(STUDENT, { runs: [], experiments: EXPERIMENTS, now: NOW });
  assert.equal(out.state, STATES.NOT_STARTED);
  assert.equal(out.attempts, 0);
  assert.match(out.because, /has not run anything/i);
  assert.equal(out.lastRunAt, null);
});

test('a live view is about this session, so old work is not this lab', () => {
  // The first live run of this view reported a real student as "idle - nothing run for
  // 390909 minutes", which is nine months, because the demo data is that old. Every student
  // in the room was permanently idle, which put them all ahead of anyone who actually
  // needed help. Work from another day is not this session.
  const lastMarch = readStudent(STUDENT, {
    runs: [run(60 * 24 * 270)], experiments: EXPERIMENTS, now: NOW
  });
  assert.equal(lastMarch.state, STATES.NOT_STARTED, 'not idle');
  assert.equal(lastMarch.attempts, 0, 'and it is not counted as an attempt either');
  assert.match(lastMarch.because, /in this session/i);
});

test('the session window can be set explicitly, for a lab with a scheduled start', () => {
  const runs = [run(90), run(10)];
  const whole = readStudent(STUDENT, { runs, experiments: EXPERIMENTS, now: NOW });
  assert.equal(whole.attempts, 2, 'both inside the default lookback');

  const halfway = readStudent(STUDENT, {
    runs, experiments: EXPERIMENTS, now: NOW, since: NOW - 30 * 60_000
  });
  assert.equal(halfway.attempts, 1, 'only the one since the session started');
});

test('a lab with a start time uses it as the session, rather than a rolling window', () => {
  const startedTwentyMinutesAgo = { ...LAB, startsAt: new Date(NOW - 20 * 60_000).toISOString() };
  const out = readRoom({
    lab: startedTwentyMinutesAgo, students: [STUDENT], experiments: EXPERIMENTS, now: NOW,
    runs: [run(120), run(5)]
  });
  assert.equal(out.students[0].attempts, 1, 'the run from two hours ago was before this lab began');
  assert.equal(out.sessionFrom, startedTwentyMinutesAgo.startsAt);
});

test('the room says which window it is looking at', () => {
  const out = readRoom({ lab: { ...LAB, startsAt: null, endsAt: null }, students: [STUDENT], experiments: EXPERIMENTS, now: NOW, runs: [] });
  assert.equal(out.sessionFrom, new Date(NOW - SESSION_LOOKBACK_HOURS * 3600_000).toISOString(),
    'so a lecturer knows what "not started" means');
});

test('failing repeatedly for long enough with nothing improving is stuck', () => {
  const out = readStudent(STUDENT, {
    runs: [run(20), run(14), run(7), run(2)],
    experiments: EXPERIMENTS, now: NOW
  });
  assert.equal(out.state, STATES.STUCK);
  assert.match(out.because, /4 attempts over \d+ minutes/);
  assert.match(out.because, /no more tests passing/);
});

test('making progress is not stuck, however many times they run it', () => {
  // The whole point of the rule. A student going 1 -> 2 -> 3 tests is working, and
  // interrupting them would be the wrong call.
  const out = readStudent(STUDENT, {
    runs: [
      run(20, { totalPassed: 1 }), run(14, { totalPassed: 2 }),
      run(7, { totalPassed: 3 }), run(2, { totalPassed: 4 })
    ],
    experiments: EXPERIMENTS, now: NOW
  });
  assert.equal(out.state, STATES.WORKING);
  assert.match(out.because, /more tests are passing/i);
});

test('a few quick failures in a row is a typo, not a student in trouble', () => {
  const out = readStudent(STUDENT, {
    runs: [run(2.5), run(2), run(1.5)],
    experiments: EXPERIMENTS, now: NOW
  });
  assert.equal(out.state, STATES.WORKING, 'three runs inside a couple of minutes');
});

test('started and then gone quiet is idle, and says for how long', () => {
  const out = readStudent(STUDENT, { runs: [run(25)], experiments: EXPERIMENTS, now: NOW });
  assert.equal(out.state, STATES.IDLE);
  assert.match(out.because, /25 minutes/);
  assert.equal(out.minutesSinceLastRun, 25);
});

test('idle wins over stuck, because somebody who stopped is not still failing', () => {
  const out = readStudent(STUDENT, {
    runs: [run(60), run(50), run(40)],
    experiments: EXPERIMENTS, now: NOW
  });
  assert.equal(out.state, STATES.IDLE);
});

test('a passing latest run is passing, even after a bad run of it', () => {
  const out = readStudent(STUDENT, {
    runs: [run(20), run(14), run(7), run(1, { totalPassed: 5, status: 'Accepted' })],
    experiments: EXPERIMENTS, now: NOW
  });
  assert.equal(out.state, STATES.PASSING);
  assert.equal(out.experimentsPassed, 1);
});

test('every experiment passing is done', () => {
  const out = readStudent(STUDENT, {
    runs: EXPERIMENTS.map((e, i) =>
      run(10 - i, { experimentId: e.id, totalPassed: 5, status: 'Accepted' })),
    experiments: EXPERIMENTS, now: NOW
  });
  assert.equal(out.state, STATES.DONE);
  assert.equal(out.experimentsPassed, 3);
  assert.equal(out.experimentsTotal, 3);
});

test('stuck is judged on the experiment they are on now, not the whole lab', () => {
  // Three failures on exp-1, then they moved on. They are not stuck on exp-2.
  const out = readStudent(STUDENT, {
    runs: [
      run(40, { experimentId: 'exp-1' }), run(30, { experimentId: 'exp-1' }),
      run(20, { experimentId: 'exp-1' }), run(2, { experimentId: 'exp-2' })
    ],
    experiments: EXPERIMENTS, now: NOW
  });
  assert.equal(out.onExperiment, 'exp-2');
  assert.equal(out.state, STATES.WORKING);
});

test('a compile error is named, because it changes what you say when you get there', () => {
  const out = readStudent(STUDENT, {
    runs: [run(20, { status: 'Compilation Error' }), run(14, { status: 'Compilation Error' }),
      run(2, { status: 'Compilation Error' })],
    experiments: EXPERIMENTS, now: NOW
  });
  assert.equal(out.state, STATES.STUCK);
  assert.match(out.because, /Compilation Error/);
});

test('how the tests are going is reported as a count out of a count', () => {
  const out = readStudent(STUDENT, {
    runs: [run(10, { totalPassed: 2, totalTests: 7 })], experiments: EXPERIMENTS, now: NOW
  });
  assert.deepEqual(out.bestTests, { passed: 2, of: 7 });
});

test('runs with unreadable or missing times do not throw', () => {
  for (const submittedAt of [null, undefined, 'not a date', '']) {
    assert.doesNotThrow(() => readStudent(STUDENT, {
      runs: [run(5, { submittedAt })], experiments: EXPERIMENTS, now: NOW
    }));
  }
});

// ---------------------------------------------------------------------------
// The room
// ---------------------------------------------------------------------------

const room = (people, runs) => readRoom({
  lab: LAB, students: people, runs, experiments: EXPERIMENTS, now: NOW
});

test('the room is ordered by who most needs the lecturer', () => {
  const people = [
    { id: 'a', fullName: 'Working' },
    { id: 'b', fullName: 'Stuck' },
    { id: 'c', fullName: 'Not started' },
    { id: 'd', fullName: 'Done' },
    { id: 'e', fullName: 'Idle' }
  ];
  const runs = [
    { userId: 'a', experimentId: 'exp-1', totalPassed: 3, totalTests: 5, status: 'Partially Accepted', submittedAt: ago(1) },
    ...[20, 14, 2].map(m => ({ userId: 'b', experimentId: 'exp-1', totalPassed: 0, totalTests: 5, status: 'Wrong Answer', submittedAt: ago(m) })),
    ...EXPERIMENTS.map(e => ({ userId: 'd', experimentId: e.id, totalPassed: 5, totalTests: 5, status: 'Accepted', submittedAt: ago(5) })),
    { userId: 'e', experimentId: 'exp-1', totalPassed: 1, totalTests: 5, status: 'Wrong Answer', submittedAt: ago(30) }
  ];

  const out = room(people, runs);
  assert.deepEqual(out.students.map(s => s.name), ['Stuck', 'Idle', 'Not started', 'Working', 'Done']);
  assert.equal(out.counts[STATES.STUCK], 1);
  assert.equal(out.counts[STATES.DONE], 1);
});

test('within one state, whoever has been waiting longest comes first', () => {
  // Both runs sit inside the lab's session — it started 40 minutes ago. A run from before
  // the lab began is not part of it, which is a different rule and tested above.
  const people = [{ id: 'a', fullName: 'Recent' }, { id: 'b', fullName: 'Longer' }];
  const out = room(people, [
    { userId: 'a', experimentId: 'exp-1', totalPassed: 1, totalTests: 5, status: 'Wrong Answer', submittedAt: ago(12) },
    { userId: 'b', experimentId: 'exp-1', totalPassed: 1, totalTests: 5, status: 'Wrong Answer', submittedAt: ago(32) }
  ]);
  assert.deepEqual(out.students.map(s => s.name), ['Longer', 'Recent']);
  assert.ok(out.students.every(s => s.state === STATES.IDLE), 'both idle, so the tie-break is what is being tested');
});

test('when a third of the room is stuck it says to explain it to everyone', () => {
  // The useful distinction: one student stuck is a walk to a desk, twenty is a different
  // action entirely, and a lecturer should not have to count rows to notice.
  const people = Array.from({ length: 9 }, (_, i) => ({ id: `s${i}`, fullName: `S${i}` }));
  const runs = people.slice(0, 4).flatMap(p =>
    [20, 14, 2].map(m => ({ userId: p.id, experimentId: 'exp-1', totalPassed: 0, totalTests: 5, status: 'Wrong Answer', submittedAt: ago(m) })));
  const out = room(people, runs);
  assert.match(out.headline, /4 of 9 are stuck/);
  assert.match(out.headline, /explaining to the room/i);
});

test('one student needing help is a walk to a desk, and reads as one', () => {
  const people = [{ id: 'a', fullName: 'A' }, { id: 'b', fullName: 'B' }];
  const out = room(people, [
    ...[20, 14, 2].map(m => ({ userId: 'a', experimentId: 'exp-1', totalPassed: 0, totalTests: 5, status: 'Wrong Answer', submittedAt: ago(m) })),
    { userId: 'b', experimentId: 'exp-1', totalPassed: 4, totalTests: 5, status: 'Partially Accepted', submittedAt: ago(1) }
  ]);
  assert.match(out.headline, /^1 student needs you\.$/);
});

test('a room where nobody needs anything says so rather than showing a blank', () => {
  const out = room([{ id: 'a', fullName: 'A' }], [
    { userId: 'a', experimentId: 'exp-1', totalPassed: 5, totalTests: 5, status: 'Accepted', submittedAt: ago(2) }
  ]);
  assert.match(out.headline, /working or finished/i);
});

test('an empty lab says nobody is here, not "0 students need you"', () => {
  assert.match(room([], []).headline, /Nobody is in this lab yet/i);
});

test('runs from another lab are ignored', () => {
  const out = room([{ id: 'a', fullName: 'A' }], [
    { userId: 'a', experimentId: 'exp-other', totalPassed: 5, totalTests: 5, status: 'Accepted', submittedAt: ago(2) }
  ]);
  assert.equal(out.students[0].state, STATES.NOT_STARTED, 'this lab has not been started');
});

// ---------------------------------------------------------------------------
// Who may watch, and when
// ---------------------------------------------------------------------------

const FACULTY = { id: 'usr-faculty', role: 'FACULTY', tenant_id: 'ten-1', department_id: 'dept-cs' };

test('the lecturer taking the lab may watch it', () => {
  assert.equal(mayWatch(FACULTY, LAB, NOW).ok, true);
});

test('another lecturer in the same department may not', () => {
  // Reading a lab's results all week is one thing. Watching sixty students work in real
  // time belongs to whoever is standing in the room.
  const colleague = { ...FACULTY, id: 'usr-other-faculty' };
  const out = mayWatch(colleague, LAB, NOW);
  assert.equal(out.ok, false);
  assert.match(out.error, /lecturer taking this lab/i);
});

test('the head of that department may stand in', () => {
  const hod = { id: 'usr-hod', role: 'HOD', tenant_id: 'ten-1', department_id: 'dept-cs' };
  assert.equal(mayWatch(hod, LAB, NOW).ok, true);
});

test('the head of a different department may not', () => {
  const hod = { id: 'usr-hod-ee', role: 'HOD', tenant_id: 'ten-1', department_id: 'dept-ee' };
  assert.equal(mayWatch(hod, LAB, NOW).ok, false);
});

test('a lecturer at another college may not, whatever their role says', () => {
  const elsewhere = { id: 'usr-faculty', role: 'HOD', tenant_id: 'ten-2', department_id: 'dept-cs' };
  const out = mayWatch(elsewhere, LAB, NOW);
  assert.equal(out.ok, false);
  assert.match(out.error, /another college/i);
});

test('a student may never watch a lab, including their own', () => {
  for (const role of ['STUDENT', 'PARENT', undefined, 'ADMIN_STAFF']) {
    assert.equal(mayWatch({ id: 'usr-s1', role, tenant_id: 'ten-1' }, LAB, NOW).ok, false, String(role));
  }
  // The role guard on its own, with the lab's own lecturer field pointing at them. Contrived,
  // but it is the only way to show that the role is what refuses rather than the id check.
  assert.equal(mayWatch({ id: 'usr-s1', role: 'STUDENT', tenant_id: 'ten-1' },
    { ...LAB, facultyId: 'usr-s1' }, NOW).ok, false,
    'a student named as the lab\'s lecturer is still a student');
});

test('a lab with nobody recorded as taking it is not watchable by just anyone', () => {
  // This codebase builds a lab object like this as a fallback when an unknown lab id is
  // asked for. Compared against an actor with no id, facultyId === actor.id was
  // undefined === undefined, and any lecturer could watch it.
  const orphan = { id: 'lab-x', name: 'ad-hoc lab' };
  assert.equal(mayWatch({ role: 'FACULTY' }, orphan, NOW).ok, false);
  assert.equal(mayWatch({ id: undefined, role: 'FACULTY' }, orphan, NOW).ok, false);
  assert.equal(mayWatch({ id: 'usr-faculty', role: 'FACULTY' }, orphan, NOW).ok, false,
    'and a real lecturer cannot watch a lab that is not recorded as theirs');

  // A head of department needs a department on the lab, not just on themselves.
  assert.equal(mayWatch({ id: 'usr-hod', role: 'HOD', department_id: 'dept-cs' }, orphan, NOW).ok, false);
});

test('nobody may watch a lab that has not started', () => {
  const later = { ...LAB, startsAt: new Date(NOW + 60 * 60_000).toISOString() };
  const out = mayWatch(FACULTY, later, NOW);
  assert.equal(out.ok, false);
  assert.match(out.error, /not started yet/i);
});

test('the view closes after the lab, with enough grace for a session that runs over', () => {
  const ended = { ...LAB, endsAt: new Date(NOW - 5 * 60_000).toISOString() };
  assert.equal(mayWatch(FACULTY, ended, NOW).ok, true, 'five minutes over is still the lab');

  const longOver = { ...LAB, endsAt: new Date(NOW - (GRACE_MINUTES + 5) * 60_000).toISOString() };
  const out = mayWatch(FACULTY, longOver, NOW);
  assert.equal(out.ok, false);
  assert.match(out.error, /finished/i);
});

test('a super administrator is not exempt from the session window', () => {
  // There has to be somebody who can help when a lecturer's own account is the problem.
  // There is no reason for anyone to watch a lab that finished last Tuesday.
  const root = { id: 'usr-root', role: 'SUPER_ADMIN' };
  assert.equal(mayWatch(root, LAB, NOW).ok, true);
  const longOver = { ...LAB, endsAt: new Date(NOW - 120 * 60_000).toISOString() };
  assert.equal(mayWatch(root, longOver, NOW).ok, false);
});

test('a lab with no timetable does not lose the feature', () => {
  const untimed = { ...LAB, startsAt: null, endsAt: null };
  assert.equal(inSession(untimed, NOW).open, true);
  assert.equal(mayWatch(FACULTY, untimed, NOW).ok, true);
  // But the faculty check still applies, which is the real guard.
  assert.equal(mayWatch({ ...FACULTY, id: 'someone-else' }, untimed, NOW).ok, false);
});

// ---------------------------------------------------------------------------
// The line between a teaching tool and a surveillance tool
// ---------------------------------------------------------------------------

test('nothing in a room view carries a student\'s code', () => {
  const people = [{ id: 'a', fullName: 'A' }];
  const out = room(people, [{
    userId: 'a', experimentId: 'exp-1', totalPassed: 1, totalTests: 5, status: 'Wrong Answer',
    submittedAt: ago(2),
    sourceCode: 'def solve():\n    return "this must not travel"'
  }]);
  assert.ok(!JSON.stringify(out).includes('must not travel'),
    'a lecturer sees how the tests are going, not what the student typed');
});

test('a room view cannot be rendered without the notice the students are shown', () => {
  const out = room([{ id: 'a', fullName: 'A' }], []);
  assert.equal(out.studentsAreToldThis, OBSERVATION_NOTICE.en);
  assert.match(out.studentsAreToldThis, /cannot see your screen/i);
});

test('the notice says both what is seen and what is not', () => {
  for (const language of ['en', 'te', 'hi']) {
    const notice = observationNotice(language);
    assert.ok(notice.length > 40, `${language} notice is too short to say anything`);
  }
  assert.match(observationNotice('te'), /[ఀ-౿]/, 'Telugu really is Telugu');
  assert.match(observationNotice('hi'), /[ऀ-ॿ]/, 'Hindi really is Hindi');
  assert.equal(observationNotice('fr'), OBSERVATION_NOTICE.en, 'and an unknown language still gets told');
});

test('a student can see exactly what their lecturer sees about them', () => {
  const runs = [run(20), run(14), run(2)];
  const theirs = readOwnRow(STUDENT, { runs, experiments: EXPERIMENTS, now: NOW, language: 'te' });
  const lecturers = readStudent(STUDENT, { runs, experiments: EXPERIMENTS, now: NOW });

  const { notice, ...row } = theirs;
  assert.deepEqual(row, lecturers, 'the same row, not a softened version of it');
  assert.match(notice, /[ఀ-౿]/, 'with the notice in their own language');
});

test('nothing here is a mark or a record', () => {
  const out = room([{ id: 'a', fullName: 'A' }], [run(2, { userId: 'a' })]);
  const text = JSON.stringify(out);
  assert.ok(!/score|grade|\bmarks\b|percent|penalt/i.test(text),
    'a live view that scored people would turn a lab into an exam');
});

test('the constants are the stated rules, not whatever the code happens to do', () => {
  assert.equal(STUCK_AFTER_ATTEMPTS, 3);
  assert.equal(STUCK_AFTER_MINUTES, 12);
  assert.equal(ACTIVE_WINDOW_MINUTES, 8);
  assert.ok(STUCK_AFTER_MINUTES > ACTIVE_WINDOW_MINUTES,
    'otherwise nobody could ever be stuck: they would be idle first');
});
