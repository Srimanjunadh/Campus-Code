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

async function runStudentTests() {
  console.log('====================================================');
  console.log('🎓 TESTING COMPLETE STUDENT PORTAL WORKFLOW (FLOWCHART)');
  console.log('====================================================\n');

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

  // 1. Student Login
  console.log('1. Student Authentication...');
  const login = await req('/api/auth/login', 'POST', { email: 'student@gmail.com', password: '1122' });
  assert('Student login (student@gmail.com)', login.status === 200 && login.data.token);
  const token = login.data.token;
  assert('Student role confirmed', login.data.user && login.data.user.role === 'STUDENT');

  // 2. Student Dashboard
  console.log('\n2. Student Dashboard...');
  const dash = await req('/api/student/dashboard', 'GET', null, token);
  assert('Student dashboard HTTP 200', dash.status === 200);
  assert('Enrolled courses returned', Array.isArray(dash.data.courses) && dash.data.courses.length >= 1);
  assert('Dashboard stats present', dash.data.stats && typeof dash.data.stats.enrolledCourses === 'number');
  console.log('     Stats:', JSON.stringify(dash.data.stats));

  // 3. View Assigned Courses and Syllabus
  console.log('\n3. View Assigned Courses & Syllabus Structure...');
  const studentCourses = await req('/api/student/courses', 'GET', null, token);
  assert('Student courses list HTTP 200', studentCourses.status === 200);
  assert('Has enrolled courses', Array.isArray(studentCourses.data.courses) && studentCourses.data.courses.length >= 1);
  const course = studentCourses.data.courses[0];
  console.log(`     Selected Course: ${course.code} - ${course.title}`);

  const courseDetails = await req(`/api/courses/${course.id}/details`, 'GET', null, token);
  assert('Course syllabus details HTTP 200', courseDetails.status === 200);
  assert('Modules & topics loaded', Array.isArray(courseDetails.data.modules) && courseDetails.data.modules.length >= 1);

  // 4. Practice Coding in Browser Editor (C, C++, Java, Python) + AI Voice Mentor
  console.log('\n4. Practice Coding Sandbox (OneCompiler Sandbox) & AI Companion...');
  
  // Test Python execution
  const pyRun = await req('/api/execute', 'POST', {
    language: 'python',
    code: 'def add(a, b):\n    return a + b\nprint(add(15, 27))'
  }, token);
  assert('Python execution (OneCompiler)', pyRun.status === 200 && pyRun.data.stdout.trim() === '42', JSON.stringify(pyRun.data));

  // Test C execution
  const cRun = await req('/api/execute', 'POST', {
    language: 'c',
    code: '#include <stdio.h>\nint main() { printf("CampusCode C Sandbox"); return 0; }'
  }, token);
  assert('C execution (OneCompiler)', cRun.status === 200 && cRun.data.stdout.includes('CampusCode C Sandbox'), JSON.stringify(cRun.data));

  // Test AI learning companion
  const aiChat = await req('/api/ai/chat', 'POST', {
    prompt: 'Can you give me a conceptual hint on how to reverse a string in Python without using slicing?',
    context: 'def reverse_str(s):\n    pass'
  }, token);
  // Either a real hint, or a plain statement that the tutor is unavailable. What it must not
  // do is return a canned review of code it never saw, which is what it used to do.
  assert('AI Learning Tutor answers or reports itself unavailable',
    (aiChat.status === 200 && aiChat.data.reply && aiChat.data.reply.length > 20) ||
    (aiChat.status === 503 && aiChat.data.tutorUnavailable === true),
    JSON.stringify(aiChat.data));

  // 5. Take Faculty-Assigned Assignments / Scheduled Exams
  console.log('\n5. Faculty-Assigned Assessments & Strict Proctored Mode...');
  const assList = await req('/api/student/assessments?kind=ASSIGNMENT', 'GET', null, token);
  assert('Fetch published assignments', assList.status === 200 && Array.isArray(assList.data.assessments));
  
  let targetAssessment = assList.data.assessments[0];
  if (!targetAssessment) {
    // If no published assignment found, check examinations or all
    const allAss = await req('/api/student/assessments', 'GET', null, token);
    targetAssessment = allAss.data.assessments[0];
  }
  assert('Available assessment found for student', !!targetAssessment, 'Ensure at least one assessment is published');

  console.log(`     Taking Assessment: "${targetAssessment.title}" (ID: ${targetAssessment.id})`);

  // Start Assessment Attempt
  const startRes = await req(`/api/student/assessments/${targetAssessment.id}/start`, 'POST', null, token);
  assert('Start assessment attempt (proctored timer initialized)', startRes.status === 200 && startRes.data.attempt);
  const attempt = startRes.data.attempt;
  const questions = startRes.data.questions;
  assert('Attempt has IN_PROGRESS status', attempt && attempt.status === 'IN_PROGRESS');
  assert('Questions loaded for attempt', Array.isArray(questions) && questions.length >= 1);
  const q = questions[0];
  console.log(`     Active Question: "${q.title}" (Language: ${q.language || 'python'})`);

  // 6. Anti-Cheat Monitoring & Violation Logging
  console.log('\n6. Anti-Cheat Protection & Incident Logging...');
  const logTabSwitch = await req(`/api/student/attempts/${attempt.id}/log-violation`, 'POST', {
    type: 'TAB_SWITCH',
    count: 1
  }, token);
  assert('Anti-cheat: Log tab switch violation', logTabSwitch.status === 200 && logTabSwitch.data.logged);

  const logCopyPaste = await req(`/api/student/attempts/${attempt.id}/log-violation`, 'POST', {
    type: 'COPY_PASTE_ATTEMPT',
    count: 2
  }, token);
  assert('Anti-cheat: Log copy/paste block violation', logCopyPaste.status === 200 && logCopyPaste.data.logged);

  // 7. Submit Code & Automatic Test-Case Evaluation
  console.log('\n7. Submit Code & Automated Evaluation (OneCompiler)...');
  
  // Create a solution that solves the problem
  let solutionCode = '';
  if (q.title.toLowerCase().includes('palindrome')) {
    solutionCode = `import sys
input_data = sys.stdin.read().strip()
clean = ''.join(c.lower() for c in input_data if c.isalnum())
print(clean == clean[::-1])
`;
  } else if (q.title.toLowerCase().includes('reverse')) {
    solutionCode = `import sys
text = sys.stdin.read().strip()
print(text[::-1])
`;
  } else {
    solutionCode = `import sys
line = sys.stdin.read().strip()
if line:
    print(line)
else:
    print("OK")
`;
  }

  const submitRes = await req(`/api/student/attempts/${attempt.id}/submit`, 'POST', {
    question_id: q.id,
    language: q.language || 'python',
    source_code: solutionCode
  }, token);

  assert('Submit assessment attempt', submitRes.status === 200 && submitRes.data.success);
  assert('Automated test-case evaluation ran', submitRes.data.total > 0 && typeof submitRes.data.passed === 'number');
  console.log(`     Result: ${submitRes.data.status} (${submitRes.data.passed}/${submitRes.data.total} passed in ${submitRes.data.runtime_ms || 0} ms)`);

  // 8. View Score, Feedback and Progress
  console.log('\n8. Results & Progress Review...');
  const resultsRes = await req('/api/student/results', 'GET', null, token);
  assert('Fetch student results history', resultsRes.status === 200 && Array.isArray(resultsRes.data.results));
  const latestResult = resultsRes.data.results[0];
  assert('Latest submission appears in results', latestResult && latestResult.assessment_id === targetAssessment.id);
  console.log(`     Recorded: ${latestResult.assessment_title} -> ${latestResult.execution_status} (${latestResult.passed}/${latestResult.total})`);

  // 9. Download / Claim Completion Certificate
  console.log('\n9. Certificate Generation & Verification...');
  // Claim certificate if not auto-generated
  await req('/api/student/claim-certificate', 'POST', { course_id: course.id }, token);
  
  const certsRes = await req('/api/student/certificates', 'GET', null, token);
  assert('Fetch student certificates', certsRes.status === 200 && Array.isArray(certsRes.data.certificates));
  assert('Verified certificate available', certsRes.data.certificates.length >= 1);
  const cert = certsRes.data.certificates[0];
  console.log(`     Certificate: ${cert.achievement} (Code: ${cert.certificate_id})`);

  console.log('\n====================================================');
  console.log(`SUMMARY: ${passed} / ${total} CHECKS PASSED`);
  console.log('====================================================\n');

  if (passed === total) {
    console.log('🎉 ALL STUDENT WORKFLOW REQUIREMENTS MET AND VERIFIED!');
  } else {
    process.exit(1);
  }
}

runStudentTests().catch(err => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
