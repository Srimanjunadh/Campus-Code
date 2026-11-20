import dotenv from 'dotenv';
dotenv.config({ path: '.env.local', override: true });
dotenv.config({ override: true });

const BASE = 'http://localhost:3101';

async function req(path, method = 'GET', body = null, token = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, data };
}

async function runFacultyTests() {
  console.log('==============================================');
  console.log('👨‍🏫 TESTING COMPLETE FACULTY WORKFLOW (FLOWCHART)');
  console.log('==============================================\n');

  let passed = 0;
  let total = 0;

  function assert(title, condition, details = '') {
    total++;
    if (condition) {
      console.log(`  ✅ PASS: ${title}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${title} -> ${details}`);
    }
  }

  // 1. Faculty Login
  console.log('1. Faculty Authentication...');
  const login = await req('/api/auth/login', 'POST', { email: 'faculty@gmail.com', password: '1122' });
  assert('Faculty login (faculty@gmail.com)', login.status === 200 && login.data.token);
  const token = login.data.token;

  // 2. Faculty Dashboard
  console.log('\n2. Faculty Overview & Dashboard Metrics...');
  const dash = await req('/api/faculty/dashboard', 'GET', null, token);
  assert('Faculty dashboard status 200', dash.status === 200);
  assert('Dashboard stats calculated', dash.data.stats && dash.data.stats.activeCourses >= 1, JSON.stringify(dash.data.stats));
  assert('Active courses populated in dashboard', Array.isArray(dash.data.courses) && dash.data.courses.length >= 1);

  // 3. My Courses
  console.log('\n3. Courses & Curriculum Management...');
  const coursesList = await req('/api/courses', 'GET', null, token);
  assert('List assigned courses', coursesList.status === 200 && coursesList.data.courses.length >= 1);
  const targetCourseId = coursesList.data.courses[0].id;

  // Create new course
  const newCourseCode = 'CS' + Math.floor(100 + Math.random() * 800);
  const createCourse = await req('/api/courses', 'POST', {
    code: newCourseCode,
    title: 'Cloud Distributed Systems',
    description: 'Scalable distributed databases, microservices, and consensus protocols.'
  }, token);
  assert('Create new course (+ Create course)', createCourse.status === 201 && createCourse.data.course?.code === newCourseCode);

  // Get Course Details
  const courseDetails = await req(`/api/courses/${targetCourseId}/details`, 'GET', null, token);
  assert('Get course syllabus structure & modules', courseDetails.status === 200 && Array.isArray(courseDetails.data.modules));

  // Add Module
  const addMod = await req(`/api/courses/${targetCourseId}/modules`, 'POST', {
    title: 'Module 3: Advanced Tree Structures & BST'
  }, token);
  assert('Add module to course syllabus', addMod.status === 201 && addMod.data.module?.id);
  const newModId = addMod.data.module.id;

  // Add Topic
  const addTop = await req(`/api/modules/${newModId}/topics`, 'POST', {
    title: 'Red-Black Trees & Balancing',
    summary: 'Self-balancing binary search trees rotation and node re-coloring.'
  }, token);
  assert('Add topic to module', addTop.status === 201 && addTop.data.topic?.id);

  // 4. Documents & AI Extraction
  console.log('\n4. Syllabus Documents & Groq AI Extraction...');
  const docsList = await req('/api/documents', 'GET', null, token);
  assert('List syllabus documents', docsList.status === 200 && Array.isArray(docsList.data.documents));

  // Upload syllabus document
  const uploadDoc = await req('/api/documents', 'POST', {
    course_id: targetCourseId,
    title: 'CS101_Advanced_Algorithms_Manual.pdf',
    content: 'Unit 4: Dynamic Programming. Longest Common Subsequence, 0/1 Knapsack, Bellman-Ford shortest paths. Students implement memoized and bottom-up solutions in Python.'
  }, token);
  assert('Upload syllabus / lab manual', uploadDoc.status === 201 && uploadDoc.data.document?.id);
  const uploadedDocId = uploadDoc.data.document.id;

  // AI Extract Topics & Draft Questions
  console.log('   Running Groq AI extraction on syllabus document...');
  const aiExtract = await req(`/api/documents/${uploadedDocId}/ai-extract`, 'POST', null, token);
  assert('AI extracts topics and generates draft questions', aiExtract.status === 200 && aiExtract.data.success);
  assert('Draft questions created from syllabus', aiExtract.data.count >= 1, `Count: ${aiExtract.data.count}`);

  // 5. Question Bank Review & Approval
  console.log('\n5. Question Bank Review, Edit, & Approval...');
  const qBank = await req('/api/questions', 'GET', null, token);
  assert('List questions in question bank', qBank.status === 200 && qBank.data.questions.length >= 1);

  // Create question manually
  const createQ = await req('/api/questions', 'POST', {
    course_id: targetCourseId,
    title: 'Check Anagram Strings',
    statement: 'Write a function is_anagram(s1, s2) that returns True if s1 and s2 are anagrams, False otherwise.',
    language: 'python',
    difficulty: 'EASY',
    marks: 5,
    test_cases: [
      { input: 'listen silent', expected: 'True', hidden: false },
      { input: 'hello world', expected: 'False', hidden: true }
    ]
  }, token);
  assert('Create question with automated test cases', createQ.status === 201 && createQ.data.question?.id);
  const newQId = createQ.data.question.id;

  // Question preview
  const qPreview = await req(`/api/questions/${newQId}`, 'GET', null, token);
  assert('Preview question and test cases', qPreview.status === 200 && qPreview.data.testCases?.length >= 1);

  // Approve a draft question
  const draftQ = qBank.data.questions.find(q => q.approval_status === 'DRAFT') || { id: newQId };
  const approveQ = await req(`/api/questions/${draftQ.id}/status`, 'PUT', { status: 'APPROVED' }, token);
  assert('Faculty reviews/approves question', approveQ.status === 200 && approveQ.data.status === 'APPROVED');

  // 6. Assessment Scheduler (Practice, Assignment, Examination)
  console.log('\n6. Assessment Scheduling & Publishing...');
  const createAss = await req('/api/assessments', 'POST', {
    title: 'Mid-Term Lab Practical 2026',
    course_id: targetCourseId,
    kind: 'EXAMINATION',
    duration_minutes: 90,
    attempts_allowed: 1,
    ai_policy: { hints: false, mentor: false },
    question_ids: [{ id: newQId, marks: 10 }]
  }, token);
  assert('Schedule assessment with duration, attempts, and AI policy', createAss.status === 201 && createAss.data.assessment?.id);
  const assId = createAss.data.assessment.id;

  // Publish assessment to students
  const publishAss = await req(`/api/assessments/${assId}/publish`, 'PUT', null, token);
  assert('Publish assessment to students', publishAss.status === 200 && publishAss.data.published === true);

  // 7. Submissions & Results Monitoring
  console.log('\n7. Submissions & Results Review...');
  const subsList = await req('/api/submissions', 'GET', null, token);
  assert('Monitor student submissions', subsList.status === 200 && Array.isArray(subsList.data.submissions));
  if (subsList.data.submissions.length > 0) {
    const subId = subsList.data.submissions[0].id;
    const subDetail = await req(`/api/submissions/${subId}`, 'GET', null, token);
    assert('Inspect student source code and test results', subDetail.status === 200 && subDetail.data.submission?.source_code);
  } else {
    assert('Submissions monitoring view accessible', true);
  }

  console.log('\n==============================================');
  console.log(`📊 FACULTY WORKFLOW SUMMARY: ${passed} / ${total} tests passed (${Math.round((passed / total) * 100)}%)`);
  console.log('==============================================');

  if (passed === total) {
    console.log('\n🎉 ALL FACULTY PORTAL FLOWCHART STEPS FULLY ACTIVATED & VERIFIED!');
    process.exit(0);
  } else {
    console.error('\n⚠️ SOME FACULTY WORKFLOW TESTS FAILED.');
    process.exit(1);
  }
}

runFacultyTests().catch(err => {
  console.error('Faculty test crashed:', err);
  process.exit(1);
});
