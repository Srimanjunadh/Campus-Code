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

async function runTests() {
  console.log('====================================');
  console.log('🧪 RUNNING COMPREHENSIVE PORTAL TESTS');
  console.log('====================================\n');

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
  console.log('1. Testing Health Endpoint...');
  const health = await req('/api/health');
  assert('Health check 200 OK', health.status === 200);
  assert('Database connected to Supabase', health.data.database === 'connected', JSON.stringify(health.data));

  // 2. Authentication for all 4 roles
  console.log('\n2. Testing Authentication for all 4 Roles...');
  const users = [
    { email: 'smn@gmail.com', role: 'SUPER_ADMIN', name: 'Super Admin' },
    { email: 'hod@gmail.com', role: 'HOD', name: 'Dr. Ravi Kumar' },
    { email: 'faculty@gmail.com', role: 'FACULTY', name: 'Prof. Anjali Singh' },
    { email: 'student@gmail.com', role: 'STUDENT', name: 'Arjun Sharma' }
  ];

  let facultyToken = null;
  let studentToken = null;

  for (const u of users) {
    const login = await req('/api/auth/login', 'POST', { email: u.email, password: '1122' });
    assert(`Login for ${u.role} (${u.email})`, login.status === 200 && login.data.token);
    assert(`Correct role returned for ${u.role}`, login.data.user?.role === u.role);
    if (u.role === 'FACULTY') facultyToken = login.data.token;
    if (u.role === 'STUDENT') studentToken = login.data.token;
  }

  // 3. /api/auth/me test
  console.log('\n3. Testing /api/auth/me Token Verification...');
  const me = await req('/api/auth/me', 'GET', null, facultyToken);
  assert('Verify token with /api/auth/me', me.status === 200 && me.data.user?.email === 'faculty@gmail.com');

  // 4. Notifications API
  console.log('\n4. Testing Notifications API...');
  const notifs = await req('/api/notifications', 'GET', null, facultyToken);
  assert('Get notifications', notifs.status === 200 && Array.isArray(notifs.data.notifications));

  // 5. Courses API
  console.log('\n5. Testing Courses API...');
  const courses = await req('/api/courses', 'GET', null, facultyToken);
  assert('Get courses list', courses.status === 200 && Array.isArray(courses.data.courses));

  // 6. OneCompiler Execution
  console.log('\n6. Testing OneCompiler Code Execution (/api/execute)...');
  const codeTest = await req('/api/execute', 'POST', {
    language: 'python',
    code: 'def add(a, b): return a + b\nprint("RESULT:", add(5, 7))'
  }, studentToken);
  assert('OneCompiler HTTP status 200', codeTest.status === 200);
  assert('OneCompiler returns stdout', (codeTest.data.stdout || '').includes('RESULT: 12'), codeTest.data.stdout || codeTest.data.stderr || codeTest.data.error);

  // 7. Groq AI Companion
  console.log('\n7. Testing Groq AI Learning Tutor (/api/ai/chat)...');
  const aiTest = await req('/api/ai/chat', 'POST', {
    prompt: 'Give me a 1-sentence tip on writing clean Python functions.',
    context: 'def add(a, b): pass'
  }, studentToken);
  // These two used to assert a 200 with a reply, and always passed: when Groq was
  // unreachable the route returned one of three canned paragraphs, so the test could not tell
  // a working integration from a broken one. The route now returns 503 when it cannot answer,
  // and the honest contract is that it either answers or says it cannot.
  assert('Groq AI answers or reports itself unavailable', aiTest.status === 200 || aiTest.status === 503,
    'unexpected status ' + aiTest.status);
  if (aiTest.status === 200) {
    assert('Groq AI returns reply content', typeof aiTest.data.reply === 'string' && aiTest.data.reply.length > 10, aiTest.data.error || 'No reply');
  } else {
    assert('Groq AI says it is unavailable rather than inventing a hint', aiTest.data.tutorUnavailable === true, JSON.stringify(aiTest.data));
    console.log('   (tutor unreachable -- reported, not faked)');
  }

  console.log('\n====================================');
  console.log(`📊 TEST SUMMARY: ${passed} / ${total} tests passed (${Math.round((passed / total) * 100)}%)`);
  console.log('====================================');

  if (passed === total) {
    console.log('\n🎉 ALL SYSTEMS WORKING PERFECTLY!');
    process.exit(0);
  } else {
    console.error('\n⚠️ SOME TESTS FAILED.');
    process.exit(1);
  }
}

runTests().catch(err => {
  console.error('Test execution crashed:', err);
  process.exit(1);
});
