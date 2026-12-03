// Tests for lib/curriculum.mjs.
//
// Two routes answered the same question with two different invented curricula, so a lecturer
// could open one subject two ways and be told two different things, neither of them hers.
//
// Run: node --test scripts/test-curriculum.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { syllabusFor } from '../lib/curriculum.mjs';

const course = { id: 'crs-1', code: 'CS101', title: 'Programming Fundamentals' };

test('the syllabus is the topics the uploaded documents name', () => {
  const s = syllabusFor({
    course,
    documents: [
      { id: 'doc-1', title: 'Manual.pdf', version: 1, status: 'APPROVED', topicsExtracted: ['Loops', 'Recursion'] },
      { id: 'doc-2', title: 'Addendum.pdf', version: 2, topicsExtracted: ['Recursion', 'File I/O'] }
    ],
    questions: []
  });

  // De-duplicated across documents, in extraction order.
  assert.deepEqual(s.topics.map(t => t.name), ['Loops', 'Recursion', 'File I/O']);
  assert.equal(s.topicCount, 3);
  assert.equal(s.sources.length, 2);
  assert.equal(s.sources[0].title, 'Manual.pdf');
});

test('coverage counts topics with a question tagged to them', () => {
  const s = syllabusFor({
    course,
    documents: [{ id: 'd', topicsExtracted: ['Loops', 'Recursion', 'File I/O'] }],
    questions: [
      { id: 'q1', courseId: 'crs-1', topic: 'Loops' },
      { id: 'q2', courseId: 'crs-1', topic: 'loops' },        // same topic, different case
      { id: 'q3', courseId: 'crs-1', topic: 'Recursion' },
      // Another course's question must not count towards this one's coverage.
      { id: 'q4', courseId: 'crs-2', topic: 'File I/O' }
    ]
  });

  assert.equal(s.topics.find(t => t.name === 'Loops').questionsMapped, 2);
  assert.equal(s.topics.find(t => t.name === 'Recursion').questionsMapped, 1);
  assert.equal(s.topics.find(t => t.name === 'File I/O').questionsMapped, 0,
    "another course's question does not cover this course's topic");

  assert.equal(s.topicsWithQuestions, 2);
  assert.equal(s.coveragePct, 66.7);
});

test('no topics means no coverage figure, with a reason', () => {
  const none = syllabusFor({ course, documents: [], questions: [] });
  assert.equal(none.coveragePct, null, 'a share of nothing is not nought per cent');
  assert.equal(none.topicCount, 0);
  assert.match(none.coverageNote, /No syllabus document has been uploaded/);

  const empty = syllabusFor({ course, documents: [{ id: 'd', title: 'x' }], questions: [] });
  assert.equal(empty.coveragePct, null);
  assert.match(empty.coverageNote, /no extracted topics yet/);
});

test('nothing matching is reported as possibly a naming difference, not a teaching gap', () => {
  // This is the case in the seeded campus: the documents say "Functions & Scope" and the
  // questions say "Basic I/O & Arithmetic". Reporting 0% without saying so would read as a
  // measurement of what had been taught rather than of how things had been labelled.
  const s = syllabusFor({
    course,
    documents: [{ id: 'd', topicsExtracted: ['Functions & Scope', 'Recursion & Stack Frames'] }],
    questions: [
      { id: 'q1', courseId: 'crs-1', topic: 'Basic I/O & Arithmetic' },
      { id: 'q2', courseId: 'crs-1', topic: 'Loops & Iteration' }
    ]
  });

  assert.equal(s.coveragePct, 0, 'the figure is a real zero');
  assert.match(s.coverageNote, /naming difference rather than a gap/);
  assert.deepEqual(s.unmatchedQuestionTopics, ['Basic I/O & Arithmetic', 'Loops & Iteration'],
    'and the question topics that match nothing are named, so somebody can reconcile them');
});

test('full coverage has no caveat attached to it', () => {
  const s = syllabusFor({
    course,
    documents: [{ id: 'd', topicsExtracted: ['Loops'] }],
    questions: [{ id: 'q1', courseId: 'crs-1', topic: 'Loops' }]
  });
  assert.equal(s.coveragePct, 100);
  assert.equal(s.coverageNote, null, 'nothing to caveat when everything matches');
  assert.deepEqual(s.unmatchedQuestionTopics, []);
});

test('what the system does not record is named rather than filled in', () => {
  const s = syllabusFor({ course, documents: [], questions: [] });
  // The two routes between them invented five units, contact hours, per-unit completion and
  // learning objectives. None of it is recorded anywhere.
  for (const field of ['units', 'teachingProgress', 'learningObjectives', 'contactHours']) {
    assert.ok(s.notRecorded.includes(field), `${field} is declared as not recorded`);
  }
  assert.equal(s.units, undefined, 'and units is absent rather than empty or invented');
});

test('a question with no topic covers nothing', () => {
  const s = syllabusFor({
    course,
    documents: [{ id: 'd', topicsExtracted: ['Loops'] }],
    questions: [{ id: 'q1', courseId: 'crs-1' }, { id: 'q2', courseId: 'crs-1', topic: '' }]
  });
  assert.equal(s.topics[0].questionsMapped, 0);
  assert.deepEqual(s.questionTopics, []);
});

test('it reads only the documents it is given', () => {
  // Deliberately takes documents as an argument rather than reading the store, so that it
  // cannot become a way around the tenant checks the caller has already applied.
  const s = syllabusFor({ course, documents: [], questions: [] });
  assert.deepEqual(s.sources, []);
  assert.deepEqual(syllabusFor({}).topics, []);
  assert.deepEqual(syllabusFor().topics, []);
});
