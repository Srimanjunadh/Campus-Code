import dotenv from 'dotenv';
dotenv.config({ path: '.env.local', override: true });
import pg from 'pg';
const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DIRECT_URL || process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function seedContent() {
  console.log('Seeding rich faculty & student academic content into Supabase...');

  // Get tenant and department
  const tenantRes = await pool.query("SELECT id FROM tenants LIMIT 1");
  const tenantId = tenantRes.rows[0].id;
  const deptRes = await pool.query("SELECT id FROM departments WHERE tenant_id=$1 LIMIT 1", [tenantId]);
  const deptId = deptRes.rows[0].id;

  // Get faculty and student users
  const facultyRes = await pool.query("SELECT id FROM users WHERE email='faculty@gmail.com'");
  const facultyId = facultyRes.rows[0].id;
  const studentRes = await pool.query("SELECT id FROM users WHERE email='student@gmail.com'");
  const studentId = studentRes.rows[0].id;

  // 1. Create Courses
  const c1 = await pool.query(`
    INSERT INTO courses (tenant_id, department_id, code, title, description, active)
    VALUES ($1, $2, 'CS101', 'Programming Fundamentals', 'Core programming in Python & C covering control flow, functions, memory and algorithms.', true)
    ON CONFLICT (tenant_id, code) DO UPDATE SET title = EXCLUDED.title
    RETURNING id
  `, [tenantId, deptId]);
  const course1Id = c1.rows[0].id;

  const c2 = await pool.query(`
    INSERT INTO courses (tenant_id, department_id, code, title, description, active)
    VALUES ($1, $2, 'CS201', 'Data Structures & Algorithms', 'Linear and non-linear data structures including trees, graphs, sorting and asymptotic analysis.', true)
    ON CONFLICT (tenant_id, code) DO UPDATE SET title = EXCLUDED.title
    RETURNING id
  `, [tenantId, deptId]);
  const course2Id = c2.rows[0].id;

  // 2. Assign Faculty to Courses
  await pool.query(`
    INSERT INTO faculty_assignments (user_id, course_id)
    VALUES ($1, $2), ($1, $3)
    ON CONFLICT DO NOTHING
  `, [facultyId, course1Id, course2Id]);

  // 3. Create Classes
  const class1 = await pool.query(`
    INSERT INTO classes (tenant_id, course_id, name, academic_year, active)
    VALUES ($1, $2, 'CSE-Section-A', '2026-2027', true)
    ON CONFLICT (course_id, name) DO NOTHING
    RETURNING id
  `, [tenantId, course1Id]);

  // 4. Enroll Student into Courses
  await pool.query(`
    INSERT INTO enrollments (user_id, course_id, active)
    VALUES ($1, $2, true), ($1, $3, true)
    ON CONFLICT DO NOTHING
  `, [studentId, course1Id, course2Id]);

  // 5. Create Modules & Topics for Course 1
  const m1 = await pool.query(`
    INSERT INTO modules (course_id, title, position)
    VALUES ($1, 'Module 1: Syntax & Control Structures', 1)
    RETURNING id
  `, [course1Id]);
  const m1Id = m1.rows[0].id;

  const m2 = await pool.query(`
    INSERT INTO modules (course_id, title, position)
    VALUES ($1, 'Module 2: Modular Programming & Functions', 2)
    RETURNING id
  `, [course1Id]);
  const m2Id = m2.rows[0].id;

  const top1 = await pool.query(`
    INSERT INTO topics (module_id, title, summary, position)
    VALUES ($1, 'Functions and Parameter Passing', 'Defining reusable functions with arguments, return values, and default parameters.', 1)
    RETURNING id
  `, [m2Id]);
  const top1Id = top1.rows[0].id;

  // 6. Create Syllabus Document
  const doc = await pool.query(`
    INSERT INTO syllabus_documents (course_id, title, object_key, version, status, uploaded_by)
    VALUES ($1, 'CS101_Official_Syllabus_2026.pdf', 'syllabus/cs101_2026.pdf', 1, 'APPROVED', $2)
    RETURNING id
  `, [course1Id, facultyId]);
  const docId = doc.rows[0].id;

  // Add Document Chunks
  await pool.query(`
    INSERT INTO document_chunks (document_id, module_id, page_number, section, content)
    VALUES 
    ($1, $2, 1, 'Functions & Scope', 'Unit 2: Functions, recursion, scope resolution, lambda functions and exception handling in Python and C.'),
    ($1, $2, 2, 'Data Structures Intro', 'Unit 3: Arrays, multi-dimensional lists, strings, dictionaries, tuples and basic file I/O operations.')
  `, [docId, m2Id]);

  // 7. Create Questions
  const q1 = await pool.query(`
    INSERT INTO questions (course_id, module_id, topic_id, title, statement, language, difficulty, marks, constraints_text, expected_concepts, approval_status, approved_by)
    VALUES ($1, $2, $3, 
      'Sum of Multiples in Range', 
      'Write a function sum_multiples(n, k) that computes and returns the sum of all positive integers less than or equal to n that are multiples of k.', 
      'python', 'EASY', 5, '1 <= n <= 10000, 1 <= k <= 100', '["loops", "conditionals", "modulo"]', 'APPROVED', $4)
    RETURNING id
  `, [course1Id, m2Id, top1Id, facultyId]);
  const q1Id = q1.rows[0].id;

  // Test cases for q1
  await pool.query(`
    INSERT INTO test_cases (question_id, input_text, expected_output, hidden, weight)
    VALUES 
    ($1, '10 3', '18', false, 2),
    ($1, '20 5', '50', false, 2),
    ($1, '100 7', '735', true, 3)
  `, [q1Id]);

  const q2 = await pool.query(`
    INSERT INTO questions (course_id, module_id, topic_id, title, statement, language, difficulty, marks, constraints_text, expected_concepts, approval_status, approved_by)
    VALUES ($1, $2, $3, 
      'Palindrome String Checker', 
      'Implement a function is_palindrome(s) that returns True if the given string is a palindrome ignoring case and spaces, otherwise False.', 
      'python', 'MODERATE', 10, 'String length <= 5000', '["strings", "two-pointers"]', 'APPROVED', $4)
    RETURNING id
  `, [course1Id, m2Id, top1Id, facultyId]);
  const q2Id = q2.rows[0].id;

  await pool.query(`
    INSERT INTO test_cases (question_id, input_text, expected_output, hidden, weight)
    VALUES 
    ($1, 'racecar', 'True', false, 3),
    ($1, 'hello', 'False', false, 3),
    ($1, 'A man a plan a canal Panama', 'True', true, 4)
  `, [q2Id]);

  // AI-generated draft question awaiting faculty review
  await pool.query(`
    INSERT INTO questions (course_id, module_id, topic_id, title, statement, language, difficulty, marks, constraints_text, expected_concepts, source_document_id, approval_status)
    VALUES ($1, $2, $3, 
      '[AI Draft] Recursive Fibonacci Memoization', 
      'Write an efficient recursive function fib_memo(n) utilizing memoization to compute the nth Fibonacci number without exponential time complexity.', 
      'python', 'HARD', 15, '0 <= n <= 50', '["recursion", "caching", "memoization"]', $4, 'DRAFT')
  `, [course1Id, m2Id, top1Id, docId]);

  // 8. Create Assessments (Practice, Assignment, Examination)
  const a1 = await pool.query(`
    INSERT INTO assessments (tenant_id, course_id, created_by, title, kind, starts_at, ends_at, duration_minutes, attempts_allowed, ai_policy, published)
    VALUES ($1, $2, $3, 'Lab Practice 01: Functions & Scope', 'PRACTICE', now() - interval '2 days', now() + interval '30 days', 60, 5, '{"hints": true, "mentor": true}', true)
    RETURNING id
  `, [tenantId, course1Id, facultyId]);
  const a1Id = a1.rows[0].id;

  await pool.query(`
    INSERT INTO assessment_questions (assessment_id, question_id, position, marks)
    VALUES ($1, $2, 1, 5)
    ON CONFLICT DO NOTHING
  `, [a1Id, q1Id]);

  const a2 = await pool.query(`
    INSERT INTO assessments (tenant_id, course_id, created_by, title, kind, starts_at, ends_at, duration_minutes, attempts_allowed, ai_policy, published)
    VALUES ($1, $2, $3, 'Assignment 1: Algorithms & Logic', 'ASSIGNMENT', now() - interval '1 day', now() + interval '7 days', 90, 2, '{"hints": true, "mentor": false}', true)
    RETURNING id
  `, [tenantId, course1Id, facultyId]);
  const a2Id = a2.rows[0].id;

  await pool.query(`
    INSERT INTO assessment_questions (assessment_id, question_id, position, marks)
    VALUES ($1, $2, 1, 10)
    ON CONFLICT DO NOTHING
  `, [a2Id, q2Id]);

  const a3 = await pool.query(`
    INSERT INTO assessments (tenant_id, course_id, created_by, title, kind, starts_at, ends_at, duration_minutes, attempts_allowed, ai_policy, published)
    VALUES ($1, $2, $3, 'Mid-Semester Practical Examination', 'EXAMINATION', now() + interval '5 days', now() + interval '6 days', 120, 1, '{"hints": false, "mentor": false}', false)
    RETURNING id
  `, [tenantId, course1Id, facultyId]);
  const a3Id = a3.rows[0].id;

  await pool.query(`
    INSERT INTO assessment_questions (assessment_id, question_id, position, marks)
    VALUES ($1, $2, 1, 5), ($1, $3, 2, 10)
    ON CONFLICT DO NOTHING
  `, [a3Id, q1Id, q2Id]);

  // 9. Create Student Attempt and Submission for Assignment 1
  const att = await pool.query(`
    INSERT INTO attempts (assessment_id, user_id, attempt_number, started_at, deadline_at, submitted_at, status)
    VALUES ($1, $2, 1, now() - interval '3 hours', now() + interval '1 hour', now() - interval '1 hour', 'SUBMITTED')
    RETURNING id
  `, [a2Id, studentId]);
  const attemptId = att.rows[0].id;

  const sub = await pool.query(`
    INSERT INTO submissions (attempt_id, question_id, language, source_code)
    VALUES ($1, $2, 'python', 'def is_palindrome(s):\n    cleaned = "".join(c.lower() for c in s if c.isalnum())\n    return cleaned == cleaned[::-1]')
    RETURNING id
  `, [attemptId, q2Id]);
  const submissionId = sub.rows[0].id;

  await pool.query(`
    INSERT INTO execution_results (submission_id, status, passed, total, runtime_ms, memory_kb, detail)
    VALUES ($1, 'PASSED', 3, 3, 14, 8200, '{"test_case_1": "PASS", "test_case_2": "PASS", "test_case_3": "PASS"}')
  `, [submissionId]);

  console.log('✅ Academic content seeded successfully in Supabase!');
}

seedContent().catch(console.error).finally(() => pool.end());
