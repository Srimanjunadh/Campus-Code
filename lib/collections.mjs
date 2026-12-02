// The collections that have moved out of the app_state JSON document into tables of
// their own, newest last. Everything else still lives in the document.
//
// Adding one here is all it takes: the table, its columns and its indexes are created on
// the next start, and the records are copied across once.
//
// Enrolment is not a collection of its own in this product: a student's place in a class
// is the classId on the user, and a course only carries a count. So class_id is mirrored
// on the users table rather than given a table of its own.
import bcrypt from 'bcryptjs';

// Plain-text passwords never reach the database: hash them and drop the plain copy.
async function hashPlainPasswords(users) {
  for (const user of users) {
    if (user.password && !user.passwordHash) {
      user.passwordHash = await bcrypt.hash(String(user.password), 10);
    }
    if (user.passwordHash) delete user.password;
  }
}

export const COLLECTIONS = [
  {
    key: 'users',
    table: 'users',
    columns: [
      ['tenant_id', 'text', u => u.tenantId],
      ['department_id', 'text', u => u.departmentId],
      ['class_id', 'text', u => u.classId],
      ['role', 'text', u => u.role],
      ['email', 'text', u => u.email],
      ['roll_number', 'text', u => u.rollNumber],
      ['full_name', 'text', u => u.fullName ?? u.name],
      ['password_hash', 'text', u => u.passwordHash],
      ['active', 'boolean', u => u.active !== false],
      ['created_at', 'timestamptz', u => u.createdAt]
    ],
    indexes: [
      ['users_tenant_role_idx', '(tenant_id, role)'],
      ['users_department_idx', '(department_id)'],
      ['users_class_idx', '(class_id)'],
      ['users_email_idx', '(lower(email))'],
      ['users_roll_idx', '(tenant_id, upper(roll_number))']
    ],
    before: hashPlainPasswords
  },
  {
    key: 'courses',
    table: 'courses',
    columns: [
      ['tenant_id', 'text', c => c.tenantId],
      ['department_id', 'text', c => c.departmentId],
      ['faculty_id', 'text', c => c.facultyId],
      ['code', 'text', c => c.code],
      ['title', 'text', c => c.title],
      ['language', 'text', c => c.language],
      ['category', 'text', c => c.category],
      ['active', 'boolean', c => c.active !== false],
      ['enrolled_students', 'integer', c => Number.isFinite(c.enrolledStudents) ? c.enrolledStudents : null],
      ['completion_rate', 'integer', c => Number.isFinite(c.completionRate) ? c.completionRate : null]
    ],
    indexes: [
      ['courses_tenant_idx', '(tenant_id, active)'],
      ['courses_department_idx', '(department_id)'],
      ['courses_faculty_idx', '(faculty_id)'],
      ['courses_code_idx', '(tenant_id, upper(code))'],
      ['courses_language_idx', '(lower(language))']
    ]
  },
  {
    key: 'classes',
    table: 'classes',
    columns: [
      ['tenant_id', 'text', c => c.tenantId],
      ['department_id', 'text', c => c.departmentId],
      ['name', 'text', c => c.name],
      ['semester', 'text', c => c.semester],
      ['academic_year', 'text', c => c.academicYear],
      ['max_capacity', 'integer', c => Number.isFinite(c.maxCapacity) ? c.maxCapacity : null],
      ['student_count', 'integer', c => Number.isFinite(c.studentCount) ? c.studentCount : null],
      ['active', 'boolean', c => c.active !== false]
    ],
    indexes: [
      ['classes_tenant_idx', '(tenant_id, active)'],
      ['classes_department_idx', '(department_id)'],
      ['classes_year_idx', '(academic_year, semester)']
    ]
  },
  {
    key: 'assessments',
    table: 'assessments',
    columns: [
      ['tenant_id', 'text', a => a.tenantId],
      ['course_id', 'text', a => a.courseId],
      ['class_id', 'text', a => a.classId],
      ['created_by', 'text', a => a.createdBy],
      ['kind', 'text', a => a.kind],
      ['title', 'text', a => a.title],
      ['published', 'boolean', a => a.published === true],
      ['starts_at', 'timestamptz', a => a.startsAt],
      ['ends_at', 'timestamptz', a => a.endsAt],
      ['duration_minutes', 'integer', a => Number.isFinite(a.durationMinutes) ? a.durationMinutes : null],
      ['submissions_count', 'integer', a => Number.isFinite(a.submissionsCount) ? a.submissionsCount : null],
      ['evaluated_count', 'integer', a => Number.isFinite(a.evaluatedCount) ? a.evaluatedCount : null],
      ['average_score', 'integer', a => Number.isFinite(a.averageScore) ? a.averageScore : null]
    ],
    indexes: [
      ['assessments_tenant_idx', '(tenant_id, published)'],
      ['assessments_course_idx', '(course_id)'],
      ['assessments_class_idx', '(class_id)'],
      ['assessments_window_idx', '(starts_at, ends_at)'],
      ['assessments_kind_idx', '(kind)']
    ]
  },
  {
    key: 'submissions',
    table: 'submissions',
    columns: [
      ['user_id', 'text', s => s.userId],
      ['assessment_id', 'text', s => s.assessmentId],
      ['question_id', 'text', s => s.questionId],
      ['roll_number', 'text', s => s.rollNumber],
      ['section', 'text', s => s.section],
      ['language', 'text', s => s.language],
      ['status', 'text', s => s.status],
      ['score', 'integer', s => Number.isFinite(s.score) ? s.score : null],
      ['max_score', 'integer', s => Number.isFinite(s.maxScore) ? s.maxScore : null],
      ['pass_count', 'integer', s => Number.isFinite(s.passCount) ? s.passCount : null],
      ['total_count', 'integer', s => Number.isFinite(s.totalCount) ? s.totalCount : null],
      ['submitted_at', 'timestamptz', s => s.submittedAt]
    ],
    indexes: [
      ['submissions_user_idx', '(user_id, submitted_at)'],
      ['submissions_assessment_idx', '(assessment_id, status)'],
      ['submissions_question_idx', '(question_id)'],
      ['submissions_status_idx', '(status)'],
      ['submissions_language_idx', '(lower(language))']
    ]
  }
];
