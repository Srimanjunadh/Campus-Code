import dotenv from 'dotenv';
dotenv.config({ path: '.env.local', override: true });
dotenv.config({ override: true });
import { spawn } from 'node:child_process';

const BASE = 'http://127.0.0.1:3101';

async function req(path, method = 'GET', body = null, token = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, data, headers: res.headers };
}

async function runTests() {
  console.log('=================================================================');
  console.log('🏛️  CODELAB CAMPUS — SUPER ADMIN PORTAL INTEGRATION TEST SUITE');
  console.log('=================================================================\n');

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

  // 1. Health check
  console.log('1. Testing Core Health Endpoint...');
  const health = await req('/api/health');
  assert('Health check returns 200', health.status === 200);

  // 2. Authentication for all 4 roles
  console.log('\n2. Testing Authentication & Session Tokens for All 4 Roles...');
  const roles = [
    { email: 'smn@gmail.com', role: 'SUPER_ADMIN', name: 'Super Admin' },
    { email: 'hod@gmail.com', role: 'HOD', name: 'Dr. Ravi Kumar' },
    { email: 'faculty@gmail.com', role: 'FACULTY', name: 'Prof. Anjali Singh' },
    { email: 'student@gmail.com', role: 'STUDENT', name: 'Arjun Sharma' }
  ];

  let superAdminToken = null;
  let hodToken = null;
  let facultyToken = null;
  let studentToken = null;

  for (const r of roles) {
    const res = await req('/api/auth/login', 'POST', { email: r.email, password: '1122' });
    assert(`Sign in for ${r.role} (${r.email})`, res.status === 200 && res.data.token);
    assert(`Role matches ${r.role}`, res.data.user?.role === r.role);
    if (r.role === 'SUPER_ADMIN') superAdminToken = res.data.token;
    if (r.role === 'HOD') hodToken = res.data.token;
    if (r.role === 'FACULTY') facultyToken = res.data.token;
    if (r.role === 'STUDENT') studentToken = res.data.token;
  }

  // 3. Super Admin Overview & Security Barrier
  console.log('\n3. Testing Super Admin Overview & Security Permissions...');
  const overviewAllowed = await req('/api/superadmin/overview', 'GET', null, superAdminToken);
  assert('Super Admin can access /api/superadmin/overview', overviewAllowed.status === 200);
  assert('Overview returns stats (universities, students, faculty)', overviewAllowed.data.stats?.totalUniversities >= 2);
  assert('Overview returns 30-day activity trend chart', Array.isArray(overviewAllowed.data.activityChart) && overviewAllowed.data.activityChart.length === 30);
  assert('Overview returns outcomes donut breakdown', overviewAllowed.data.outcomes?.total === 16204);
  assert('Overview returns platform performance metrics', overviewAllowed.data.performance?.uptimePct === 99.9);

  const studentDenied = await req('/api/superadmin/overview', 'GET', null, studentToken);
  assert('STUDENT role is blocked from Super Admin overview (403)', studentDenied.status === 403);

  const hodDenied = await req('/api/superadmin/overview', 'GET', null, hodToken);
  assert('HOD role is blocked from Super Admin overview (403)', hodDenied.status === 403);

  // 4. Universities Management
  console.log('\n4. Testing Universities Management Module...');
  const tenantsList = await req('/api/tenants', 'GET', null, superAdminToken);
  assert('Get universities list', tenantsList.status === 200 && Array.isArray(tenantsList.data.tenants));

  const testUniCode = 'TST-' + Date.now().toString().slice(-4);
  const createUni = await req('/api/tenants', 'POST', {
    name: 'Metropolitan Tech Institute',
    code: testUniCode,
    slug: 'metro-tech-' + Date.now(),
    officialEmail: 'info@metrotech.edu',
    address: '100 University Boulevard',
    phone: '+1 (555) 765-4321',
    adminName: 'Dr. Gregory Vance',
    adminEmail: 'g.vance@metrotech.edu',
    initialDepartments: ['Computer Science', 'Cybersecurity'],
    studentCapacity: 2500
  }, superAdminToken);
  assert('Onboard new university tenant', createUni.status === 201 && createUni.data.tenant?.name === 'Metropolitan Tech Institute');

  const createdId = createUni.data.tenant.id;
  const uniProfile = await req(`/api/tenants/${createdId}`, 'GET', null, superAdminToken);
  assert('View university profile with departments and admin', uniProfile.status === 200 && Array.isArray(uniProfile.data.university?.departments));

  const editUni = await req('/api/tenants/update', 'POST', {
    id: createdId,
    name: 'Metropolitan Tech University',
    address: '200 Innovation Way, Suite 400'
  }, superAdminToken);
  assert('Update university profile', editUni.status === 200 && editUni.data.tenant?.name === 'Metropolitan Tech University');

  const toggleUni = await req('/api/tenants/toggle', 'PATCH', { id: createdId }, superAdminToken);
  assert('Toggle university active status', toggleUni.status === 200);

  // 5. Departments Management
  console.log('\n5. Testing Departments Management Module...');
  const deptsList = await req('/api/departments', 'GET', null, superAdminToken);
  assert('Get departments list', deptsList.status === 200 && Array.isArray(deptsList.data.departments));

  const newDept = await req('/api/departments', 'POST', {
    tenantId: createdId,
    name: 'Artificial Intelligence & Robotics',
    code: 'AIR'
  }, superAdminToken);
  assert('Create new academic department', newDept.status === 201 && newDept.data.department?.code === 'AIR');

  const deptDetails = await req(`/api/departments/${newDept.data.department.id}/details`, 'GET', null, superAdminToken);
  assert('View department details and faculty list', deptDetails.status === 200 && Array.isArray(deptDetails.data.department?.faculty));

  // 6. Users Directory & Role Security
  console.log('\n6. Testing Users Directory & Role Security...');
  const usersList = await req('/api/users', 'GET', null, superAdminToken);
  assert('Get user directory', usersList.status === 200 && Array.isArray(usersList.data.users));

  const testUserEmail = `candidate.${Date.now()}@campus.edu`;
  const createUser = await req('/api/users', 'POST', {
    fullName: 'Ananya Deshmukh',
    email: testUserEmail,
    role: 'STUDENT',
    tenantId: 'ten-1',
    rollNumber: 'CS2026-901'
  }, superAdminToken);
  assert('Invite/add new user account', createUser.status === 201 && createUser.data.user?.email === testUserEmail);

  // Non-super-admin privilege elevation attempt
  const rogueRoleEscalation = await req('/api/users', 'POST', {
    fullName: 'Rogue Admin Attempt',
    email: 'rogue@campus.edu',
    role: 'SUPER_ADMIN'
  }, facultyToken);
  assert('Faculty cannot assign privileged SUPER_ADMIN role (403)', rogueRoleEscalation.status === 403);

  // Super Admin assigns role
  const updateRole = await req('/api/users/update-role', 'POST', {
    userId: createUser.data.user.id,
    newRole: 'FACULTY'
  }, superAdminToken);
  assert('Super Admin successfully updates user role to FACULTY', updateRole.status === 200 && updateRole.data.user?.role === 'FACULTY');

  // Bulk CSV import
  const csvImport = await req('/api/users/import-csv', 'POST', {
    csvData: 'fullName,email,role,rollNumber\nTest User 1,t1@uni.edu,STUDENT,CS-101\nTest User 2,t2@uni.edu,STUDENT,CS-102',
    defaultTenantId: 'ten-1'
  }, superAdminToken);
  assert('Bulk CSV user import', csvImport.status === 200 && csvImport.data.imported >= 2);

  // 7. Global Courses Module
  console.log('\n7. Testing Global Courses Module...');
  const coursesList = await req('/api/courses', 'GET', null, superAdminToken);
  assert('Get global course catalogue', coursesList.status === 200 && Array.isArray(coursesList.data.courses));

  const newCourse = await req('/api/courses', 'POST', {
    code: 'CS501',
    title: 'Cloud Distributed Systems & Microservices',
    language: 'Java',
    category: 'Distributed Systems',
    tenantId: 'ten-1',
    description: 'Scalable cloud architecture, Raft consensus, and event streaming.'
  }, superAdminToken);
  assert('Create global course', newCourse.status === 201 && newCourse.data.course?.code === 'CS501');

  const archiveCourse = await req('/api/courses/archive', 'PATCH', { id: newCourse.data.course.id }, superAdminToken);
  assert('Archive/Unarchive course', archiveCourse.status === 200);

  // 8. Assessments & Examinations Module
  console.log('\n8. Testing Global Assessments Module...');
  const asmsList = await req('/api/assessments', 'GET', null, superAdminToken);
  assert('Get global assessments overview', asmsList.status === 200 && Array.isArray(asmsList.data.assessments));

  const newAsm = await req('/api/assessments', 'POST', {
    title: 'Spring 2026 Competitive Codeathon',
    kind: 'EXAMINATION',
    courseId: 'crs-1',
    tenantId: 'ten-1',
    durationMinutes: 120,
    attemptsAllowed: 1
  }, superAdminToken);
  assert('Create global examination', newAsm.status === 201 && newAsm.data.assessment?.kind === 'EXAMINATION');

  // 9. Question Bank Module
  console.log('\n9. Testing Question Bank & Approval Oversight...');
  const qList = await req('/api/questions', 'GET', null, superAdminToken);
  assert('Get question bank catalogue', qList.status === 200 && Array.isArray(qList.data.questions));

  const newQ = await req('/api/questions', 'POST', {
    title: 'Validate Binary Search Tree',
    statement: 'Determine if a binary tree satisfies the BST property.',
    language: 'Python',
    topic: 'Trees & Validation',
    difficulty: 'MODERATE',
    marks: 15,
    sampleInput: '2 1 3',
    sampleOutput: 'true'
  }, superAdminToken);
  assert('Create question with test cases', newQ.status === 201 && newQ.data.question?.title === 'Validate Binary Search Tree');

  const approveQ = await req('/api/questions/approve', 'PATCH', {
    id: newQ.data.question.id,
    approvalStatus: 'APPROVED'
  }, superAdminToken);
  assert('Approve question in bank', approveQ.status === 200 && approveQ.data.question?.approvalStatus === 'APPROVED');

  // 10. Platform Health (Real Live Service Checks)
  console.log('\n10. Testing Platform Health Live Diagnostics...');
  const healthLive = await req('/api/platform/health-live', 'GET', null, superAdminToken);
  assert('Live health diagnostics returns 200', healthLive.status === 200);
  assert('8 service dependencies probed', healthLive.data.services?.length === 8);
  const serviceNames = healthLive.data.services?.map(s => s.id);
  assert('Probes Application Server', serviceNames.includes('app-server'));
  assert('Probes Database', serviceNames.includes('database'));
  assert('Probes Authentication Engine', serviceNames.includes('auth-service'));
  assert('Probes Groq AI Gateway', serviceNames.includes('groq-api'));
  assert('Probes Code Execution Service', serviceNames.includes('code-exec'));
  assert('Probes Background Jobs', serviceNames.includes('bg-jobs'));
  assert('Probes Storage', serviceNames.includes('storage'));
  assert('Probes API Availability', serviceNames.includes('api-avail'));

  // 11. AI & Integrations Module
  console.log('\n11. Testing AI & Integrations Module...');
  const intConfig = await req('/api/integrations/config', 'GET', null, superAdminToken);
  assert('Get integrations config with masked keys', intConfig.status === 200 && intConfig.data.groq?.apiKeyMasked?.includes('••••'));

  const testCompiler = await req('/api/integrations/test-compiler', 'POST', {}, superAdminToken);
  assert('Test sandbox code execution', testCompiler.status === 200 && testCompiler.data.success);

  const testDb = await req('/api/integrations/test-database', 'POST', {}, superAdminToken);
  assert('Test database roundtrip latency', testDb.status === 200 && testDb.data.success);

  // 12. Notifications & Broadcasts Module
  console.log('\n12. Testing Notifications & Broadcasts Module...');
  const broadcasts = await req('/api/admin/notifications', 'GET', null, superAdminToken);
  assert('Get broadcasts history', broadcasts.status === 200 && Array.isArray(broadcasts.data.broadcasts));

  const sendBc = await req('/api/admin/notifications/broadcast', 'POST', {
    title: 'University Hackathon Registration Open',
    body: 'Registration is now live for all registered CS students.',
    targetRole: 'STUDENT',
    type: 'ANNOUNCEMENT'
  }, superAdminToken);
  assert('Dispatch broadcast announcement', sendBc.status === 201 && sendBc.data.broadcast?.title === 'University Hackathon Registration Open');

  // 13. Audit Logs Module
  console.log('\n13. Testing Audit Logs & Governance Trail...');
  const auditLogs = await req('/api/audit-logs', 'GET', null, superAdminToken);
  assert('Get audit logs', auditLogs.status === 200 && Array.isArray(auditLogs.data.logs));
  assert('Recent actions recorded in audit logs', auditLogs.data.logs.some(l => l.action.includes('UNIVERSITY') || l.action.includes('USER')));

  // 14. Reports & Analytics Module (CSV Export)
  console.log('\n14. Testing Reports & Analytics Module...');
  const reports = await req('/api/reports/platform', 'GET', null, superAdminToken);
  assert('Get platform telemetry reports', reports.status === 200 && Array.isArray(reports.data.universityBreakdown));

  const csvExport = await fetch(`${BASE}/api/reports/export/csv`, {
    headers: { 'Authorization': `Bearer ${superAdminToken}` }
  });
  const csvText = await csvExport.text();
  assert('CSV Report Export contains headers and university rows', csvText.includes('University Name') && csvText.includes('Pass Rate'));

  // 15. Platform Settings Module
  console.log('\n15. Testing Platform Settings & Policies Module...');
  const settings = await req('/api/settings/platform', 'GET', null, superAdminToken);
  assert('Get platform settings', settings.status === 200 && settings.data.settings?.platform?.name);

  const saveSettings = await req('/api/settings/platform', 'POST', {
    platform: { name: 'CodeLab Campus Enterprise' },
    academicDefaults: { passingScorePct: 55 }
  }, superAdminToken);
  assert('Update platform settings', saveSettings.status === 200 && saveSettings.data.settings?.platform?.name === 'CodeLab Campus Enterprise');

  // 16. Verify Other Roles Are Unbroken
  console.log('\n16. Verifying HoD, Faculty, and Student Portals Functionality...');
  const facultyCourses = await req('/api/courses', 'GET', null, facultyToken);
  assert('Faculty can still fetch their courses', facultyCourses.status === 200 && Array.isArray(facultyCourses.data.courses));

  const studentSubmissions = await req('/api/submissions', 'GET', null, studentToken);
  assert('Student can still fetch their submissions', studentSubmissions.status === 200 && Array.isArray(studentSubmissions.data.submissions));

  const studentExecute = await req('/api/execute', 'POST', {
    language: 'python',
    code: 'def cube(x): return x ** 3\nprint("CUBE:", cube(4))'
  }, studentToken);
  assert('Student can execute Python code', studentExecute.status === 200 && studentExecute.data.stdout?.includes('CUBE: 64'));

  console.log('\n=================================================================');
  console.log(`📊 TEST SUMMARY: ${passed} / ${total} tests passed (${Math.round((passed / total) * 100)}%)`);
  console.log('=================================================================');

  if (passed === total) {
    console.log('\n🎉 ALL SUPER ADMIN MODULES AND ACCESS CONTROLS VERIFIED PERFECTLY!');
    process.exit(0);
  } else {
    console.error('\n⚠️ SOME TESTS FAILED.');
    process.exit(1);
  }
}

runTests().catch(err => {
  console.error('Test run failed with error:', err);
  process.exit(1);
});
