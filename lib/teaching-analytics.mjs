// What a lecturer's analytics screen can actually be told.
//
// GET /api/faculty/analytics returned an entire screen written into the route:
//
//   department: 'Computer Science & Engineering', academicYear: '2025-2026 (Semester 3)',
//   totalEnrolled: 184, averageClassScore: 78.4, overallPassRate: 91.2, completionRate: 84.6,
//   three sections with counts, averages, pass rates and submission rates,
//   five units with accuracy percentages, difficulty labels and questions-solved counts,
//   and a Monday-to-Sunday week of submission totals.
//
// Nothing read the store. Every lecturer at every university opened this screen and saw the
// same figures to one decimal place, under their own name, for a department that might not be
// theirs. A figure carried to a decimal point is a claim to have measured something.
//
// This module measures what the records support and returns null for the rest. The two are
// different answers and the screen must be able to tell them apart: a cohort of nought is a
// measurement, and no submissions yet is not.

import { tenantIdOf, actorTenantId } from './tenant-scope.mjs';
import { cohortFor } from './enrolment.mjs';
import { submissionPct } from './grading-scale.mjs';
import { effectivePassMark } from './platform-settings.mjs';
import { classesForStaff } from './class-roster.mjs';

// Figures are rounded for display, but only once, at the end, and only where there was
// something to round. `mean([])` is null rather than 0, because no submissions and an average
// of zero are not the same finding.
function mean(values) {
  if (!values.length) return null;
  return Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10;
}

function share(count, total) {
  if (!total) return null;
  return Math.round((count / total) * 1000) / 10;
}

/**
 * The teaching analytics for a member of staff.
 *
 * `courses` arrives already scoped to what this person is entitled to see, so this module
 * cannot widen their view.
 */
export function analyticsFor(store = {}, actor = null, courses = []) {
  const bound = actorTenantId(actor);
  const courseIds = new Set(courses.map(c => c.id));
  const questionsById = new Map((store.questions || []).map(q => [q.id, q]));
  const assessmentsById = new Map((store.assessments || []).map(a => [a.id, a]));

  // A submission counts towards these figures when it belongs to an assessment set to one of
  // this person's own subjects. Matching on the submission's own denormalised courseTitle
  // would have been easier and would have counted another university's identically named
  // subject.
  const mine = (store.submissions || []).filter(sub => {
    if (!sub) return false;
    const asm = assessmentsById.get(sub.assessmentId);
    if (!asm || !courseIds.has(asm.courseId)) return false;
    if (bound && tenantIdOf(asm) !== bound) return false;
    return true;
  });

  const graded = mine
    .map(sub => ({ sub, pct: submissionPct(sub) }))
    .filter(row => row.pct !== null);

  const sections = classesForStaff(store, actor, courses);

  // The cohort is counted once per student, because a student taking two of this lecturer's
  // subjects is one person. The old figure of 184 was not a count of anything.
  const enrolled = new Set();
  for (const course of courses) {
    for (const student of cohortFor(store, course).students || []) {
      if (student?.id) enrolled.add(student.id);
    }
  }

  const passMark = effectivePassMark(store);
  const passes = graded.filter(row => row.pct >= passMark).length;

  return {
    // Null, not a department name, where the subjects do not agree on one. This read
    // 'Computer Science & Engineering' for everybody.
    department: soleValue(courses.map(c => departmentName(store, c))),
    academicYear: soleValue(sections.map(s => s.academicYear)),
    semester: soleValue(sections.map(s => s.semester)),

    totalEnrolled: enrolled.size,
    // These three are null until something has been graded. A screen that reports 0% average
    // and 0% pass rate for a lecturer who has simply not marked anything yet is as wrong as
    // one reporting 78.4%.
    averageClassScore: mean(graded.map(r => r.pct)),
    overallPassRate: share(passes, graded.length),
    gradedSubmissions: graded.length,
    submissionsRecorded: mine.length,
    passMark,

    sectionPerformance: sections.map(s => ({
      classId: s.id,
      section: s.name,
      count: s.studentCount,
      avgScore: s.averagePct,
      passRate: s.passPct,
      gradedSubmissions: s.gradedSubmissions
    })),

    topicPerformance: topicPerformance(graded, questionsById),
    submissionTrends: submissionTrends(mine),

    // The old response carried a completionRate of 84.6. Nothing in this system records
    // whether a student has completed a subject, so there is no honest number to put here.
    completionRate: null,
    notRecorded: ['completionRate', 'attendance', 'timeSpent']
  };
}

function departmentName(store, course) {
  const id = course?.departmentId ?? course?.department_id ?? null;
  if (!id) return null;
  return (store.departments || []).find(d => d.id === id)?.name ?? null;
}

// One value if every record agrees on it, otherwise null. Picking the first would report one
// department's name across a lecturer who teaches for two.
function soleValue(values) {
  const distinct = [...new Set(values.filter(v => v !== null && v !== undefined && v !== ''))];
  return distinct.length === 1 ? distinct[0] : null;
}

/**
 * Accuracy by the topic recorded on each question.
 *
 * The old response called these "units" and listed five of them -- Foundations, Functions &
 * Recursion, Collections & Maps, Object-Oriented Design, File I/O & Parsing -- with accuracy
 * percentages and difficulty labels. There is no unit in this system. There is a `topic` on
 * each question, which is a real field with real values, so that is what is grouped.
 */
export function topicPerformance(graded = [], questionsById = new Map()) {
  const byTopic = new Map();

  for (const { sub, pct } of graded) {
    const question = questionsById.get(sub.questionId);
    const topic = question?.topic || null;
    if (!topic) continue;

    if (!byTopic.has(topic)) byTopic.set(topic, { topic, pcts: [], difficulties: new Set() });
    const row = byTopic.get(topic);
    row.pcts.push(pct);
    if (question.difficulty) row.difficulties.add(question.difficulty);
  }

  return [...byTopic.values()]
    .map(row => ({
      topic: row.topic,
      accuracy: mean(row.pcts),
      // The difficulty each question was recorded with, not a label assigned by how well the
      // class happened to do. Null where the questions under one topic disagree.
      difficulty: row.difficulties.size === 1 ? [...row.difficulties][0] : null,
      submissions: row.pcts.length
    }))
    .sort((a, b) => b.submissions - a.submissions || a.topic.localeCompare(b.topic));
}

/**
 * Submissions per day, on the days that have them.
 *
 * The old response was a Monday-to-Sunday week with a plausible midweek hump. This returns
 * dated days, so a gap is visible as a gap rather than smoothed into a weekly shape that was
 * never observed.
 */
export function submissionTrends(submissions = []) {
  const byDay = new Map();

  for (const sub of submissions) {
    const at = sub?.submittedAt;
    if (!at) continue;
    const day = String(at).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
    byDay.set(day, (byDay.get(day) || 0) + 1);
  }

  return [...byDay.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([date, submissions]) => ({ date, submissions }));
}
