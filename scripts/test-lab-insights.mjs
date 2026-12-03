import { test } from 'node:test';
import assert from 'node:assert/strict';
import { summariseLab, consolidate, ruleInsights, insightsPrompt, parseInsights } from '../lib/lab-insights.mjs';

const NOW = Date.parse('2026-12-10T10:00:00Z');
const lab = { id: 'l1', code: 'CS1L', name: 'Python Lab', facultyId: 'f1', facultyName: 'Prof. A', departmentId: 'd1' };
const students = [{ id: 's1', fullName: 'Asha', rollNumber: 'R1' }, { id: 's2', fullName: 'Bala', rollNumber: 'R2' }];
const experiments = [{ id: 'e1' }, { id: 'e2' }];

function snap(extra = {}) {
  return summariseLab({
    lab, students, experiments, now: NOW,
    statuses: { s1: { e1: 'COMPLETED', e2: 'AWAITING_REVIEW' }, s2: { e1: 'REPRACTICE', e2: 'REPRACTICE' } },
    keys: [{ status: 'READY' }, { status: 'NEEDS_FACULTY' }],
    vivas: [{ summary: 'x', finishedAt: new Date(NOW - 3 * 864e5).toISOString() }, { summary: 'y', finishedAt: new Date(NOW - 3600e3).toISOString() }, { summary: 'z', mark: { value: 4 } }],
    challengeStudentIds: ['s1'],
    examResults: [
      { kind: 'INTERNAL', studentId: 's1', mark: 18, outOf: 20, events: {} },
      { kind: 'INTERNAL', studentId: 's2', mark: 6, outOf: 20, events: { TAB_SWITCH: 2 } }
    ],
    ...extra
  });
}

test('a lab snapshot counts progress, waiting work and exams', () => {
  const s = snap();
  assert.deepEqual([s.students, s.completed, s.completionPct, s.repractice, s.awaitingReview], [2, 1, 25, 2, 1]);
  assert.deepEqual([s.keysNeedFaculty, s.vivasWaiting, s.vivasWaitingOver2Days, s.challengeStudents], [1, 2, 1, 1]);
  assert.deepEqual(s.exams, [{ kind: 'INTERNAL', sat: 2, averagePct: 60, flagged: 1 }]);
});

test('students who may need support are named with kind reasons', () => {
  const s = snap();
  assert.deepEqual(s.support, [{ id: 's2', name: 'Bala', rollNumber: 'R2', reasons: ['2 experiments to re-practice', 'internal exam 6/20'] }]);
});

test('totals over several labs', () => {
  const t = consolidate([snap(), snap()]);
  assert.deepEqual([t.labs, t.students, t.completionPct, t.awaitingReview, t.examAveragePct, t.studentsNeedingSupport], [2, 4, 25, 2, 60, 2]);
  assert.equal(consolidate([]).examAveragePct, null);
});

test('notes speak to the reader and never blame', () => {
  const faculty = ruleInsights([snap()], 'FACULTY').map(n => n.text).join(' ');
  assert.match(faculty, /waiting for your Completed or Re-practice decision/);
  assert.match(faculty, /viva mark\(s\) are ready for you to confirm/);
  assert.match(faculty, /may need extra support/);
  const hod = ruleInsights([snap()], 'HOD').map(n => n.text).join(' ');
  assert.match(hod, /Prof\. A.*gentle check-in/);
  assert.doesNotMatch(faculty + hod, /weak|fail(ed|ing) student|lazy|overdue by/i);
  const calm = snap({ statuses: { s1: { e1: 'COMPLETED', e2: 'COMPLETED' }, s2: { e1: 'COMPLETED', e2: 'COMPLETED' } }, vivas: [], keys: [], examResults: [] });
  assert.deepEqual(ruleInsights([calm], 'FACULTY').map(n => n.level), ['good']);
});

test('the AI prompt carries numbers but no student names, and its answer is checked', () => {
  const msgs = insightsPrompt([snap()], 'HOD');
  const text = msgs.map(m => m.content).join('\n');
  assert.match(text, /Head of Department/);
  assert.doesNotMatch(text, /Bala|R2/);
  assert.deepEqual(parseInsights('Sure! {"summary":"All good.","recommendations":["Keep going",""]}'), { summary: 'All good.', recommendations: ['Keep going'] });
  assert.equal(parseInsights('no json'), null);
  assert.equal(parseInsights('{"summary":""}'), null);
});
