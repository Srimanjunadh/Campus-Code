// What is actually recorded about a course's curriculum.
//
// Two routes answered this question with invented data, and they did not even agree with each
// other. GET /api/faculty/syllabus/:courseId described five units, 32 topics of which 21 were
// complete and 65.6 per cent coverage; GET /api/faculty/subjects/:id/workspace described five
// different units, 71 per cent coverage, an average class score of 78.4 and 126 enrolled
// students. Both were served for any course at any university, so a lecturer could open the
// same subject two ways and be told two different curricula, neither of them hers.
//
// What this system records is: documents uploaded against a course, with topics extracted
// from them; questions tagged with a topic; and experiments belonging to a lab. There is no
// unit structure, no teaching plan, and nothing that marks a topic as taught. So this module
// reports the first three and says plainly that the rest is not recorded.

const norm = t => String(t ?? '').trim().toLowerCase();

/**
 * The syllabus of a course, from the documents uploaded against it.
 *
 * `documents` is passed in already scoped to what the caller may see, rather than read from
 * the store here, so that this module cannot become a way around the tenant checks.
 */
export function syllabusFor({ course = {}, documents = [], questions = [] } = {}) {
  const forCourse = questions.filter(q => q.courseId === course.id);

  // The topics the uploaded documents name, in extraction order, de-duplicated.
  const names = [];
  for (const doc of documents) {
    for (const topic of (doc.topicsExtracted || [])) {
      if (topic && !names.some(n => norm(n) === norm(topic))) names.push(topic);
    }
  }

  const topics = names.map(name => ({
    name,
    questionsMapped: forCourse.filter(q => q.topic && norm(q.topic) === norm(name)).length
  }));

  const questionTopics = [];
  for (const q of forCourse) {
    if (q.topic && !questionTopics.some(t => norm(t) === norm(q.topic))) questionTopics.push(q.topic);
  }

  const covered = topics.filter(t => t.questionsMapped > 0).length;

  return {
    topics,
    topicCount: topics.length,
    topicsWithQuestions: covered,
    // Null, not 0, where there are no topics: a share of nothing is not nought per cent.
    coveragePct: topics.length ? Math.round((covered / topics.length) * 1000) / 10 : null,
    questionTopics,
    unmatchedQuestionTopics: questionTopics.filter(t => !names.some(n => norm(n) === norm(t))),
    sources: documents.map(d => ({
      id: d.id,
      title: d.title ?? null,
      version: Number.isFinite(d.version) ? d.version : null,
      status: d.status ?? null,
      uploadedBy: d.uploadedBy ?? null,
      uploadedAt: d.createdAt ?? null
    })),
    // The two topic vocabularies are independent: a document's extracted topics are whatever
    // the document said, and a question's topic is whatever its author typed. Where none line
    // up, that is as likely to be two namings of the same material as a real gap, and
    // reporting 0% without saying so would read as a measurement of teaching rather than of
    // labelling.
    coverageNote: !topics.length
      ? (documents.length
        ? 'The uploaded documents for this subject have no extracted topics yet.'
        : 'No syllabus document has been uploaded for this subject yet.')
      : (covered === 0 && questionTopics.length
        ? 'None of the syllabus topics match a question topic exactly. The question bank for '
          + 'this subject uses different topic names, so this may be a naming difference '
          + 'rather than a gap in coverage.'
        : null),
    // Named rather than guessed, so a screen can say "not recorded" instead of printing a
    // number, and so it is obvious what would have to be added to measure them.
    notRecorded: ['units', 'teachingProgress', 'learningObjectives', 'contactHours']
  };
}
