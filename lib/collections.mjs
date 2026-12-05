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
      // Without this column the sign-in route reading Postgres could not tell that an
      // account was still on its issued temporary password, so nobody was ever asked to
      // change one. collection-store adds a missing column itself, so this needs no
      // migration run against an existing database.
      ['must_change_password', 'boolean', u => u.mustChangePassword === true],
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
      ['completion_rate', 'numeric', c => Number.isFinite(c.completionRate) ? c.completionRate : null]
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
      ['average_score', 'numeric', a => Number.isFinite(a.averageScore) ? a.averageScore : null]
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
      ['score', 'numeric', s => Number.isFinite(s.score) ? s.score : null],
      ['max_score', 'numeric', s => Number.isFinite(s.maxScore) ? s.maxScore : null],
      // A submission carries its counts under one of two sets of names: the seeded shape
      // uses passCount/totalCount, and the one the compiler endpoint writes uses
      // totalPassed/totalTests. Reading only the first left every submission a student
      // actually made with these columns null, so a report written in SQL quietly omitted
      // exactly the real work. Both spellings are read here.
      ['pass_count', 'integer', s =>
        Number.isFinite(s.passCount) ? s.passCount
          : Number.isFinite(s.totalPassed) ? s.totalPassed : null],
      ['total_count', 'integer', s =>
        Number.isFinite(s.totalCount) ? s.totalCount
          : Number.isFinite(s.totalTests) ? s.totalTests : null],
      // The mark as a percentage, however the submission expressed it, so a report does not
      // have to divide two columns that may both be null.
      ['score_pct', 'numeric', s => {
        if (Number.isFinite(s.scorePct)) return s.scorePct;
        if (Number.isFinite(s.score) && Number.isFinite(s.maxScore) && s.maxScore > 0) {
          return Math.round((s.score / s.maxScore) * 100);
        }
        const passed = Number.isFinite(s.passCount) ? s.passCount : s.totalPassed;
        const total = Number.isFinite(s.totalCount) ? s.totalCount : s.totalTests;
        if (Number.isFinite(passed) && Number.isFinite(total) && total > 0) {
          return Math.round((passed / total) * 100);
        }
        return null;
      }],
      // Which sandbox computed the marks, for a mark a student appeals.
      ['ran_on', 'text', s => s.ranOn || null],
      ['submitted_at', 'timestamptz', s => s.submittedAt]
    ],
    indexes: [
      ['submissions_user_idx', '(user_id, submitted_at)'],
      ['submissions_assessment_idx', '(assessment_id, status)'],
      ['submissions_question_idx', '(question_id)'],
      ['submissions_status_idx', '(status)'],
      ['submissions_language_idx', '(lower(language))'],
      ['submissions_ran_on_idx', '(ran_on)']
    ]
  },
  {
    key: 'tenants',
    table: 'tenants',
    columns: [
      ['code', 'text', t => t.code],
      ['name', 'text', t => t.name],
      ['slug', 'text', t => t.slug],
      ['tier', 'text', t => t.tier],
      ['status', 'text', t => t.status],
      ['instance_status', 'text', t => t.instanceStatus],
      ['admin_email', 'text', t => t.adminEmail],
      ['active', 'boolean', t => t.active !== false],
      ['max_students', 'integer', t => Number.isFinite(t.maxStudents) ? t.maxStudents : null],
      ['max_faculty', 'integer', t => Number.isFinite(t.maxFaculty) ? t.maxFaculty : null],
      ['students_count', 'integer', t => Number.isFinite(t.studentsCount) ? t.studentsCount : null],
      ['faculty_count', 'integer', t => Number.isFinite(t.facultyCount) ? t.facultyCount : null],
      ['created_at', 'timestamptz', t => t.createdAt]
    ],
    indexes: [
      ['tenants_slug_idx', '(lower(slug))'],
      ['tenants_status_idx', '(status, instance_status)'],
      ['tenants_active_idx', '(active)']
    ]
  },
  {
    key: 'departments',
    table: 'departments',
    columns: [
      ['tenant_id', 'text', d => d.tenantId],
      ['hod_id', 'text', d => d.hodId],
      ['code', 'text', d => d.code],
      ['name', 'text', d => d.name],
      ['active', 'boolean', d => d.active !== false],
      ['student_count', 'integer', d => Number.isFinite(d.studentCount) ? d.studentCount : null],
      ['faculty_count', 'integer', d => Number.isFinite(d.facultyCount) ? d.facultyCount : null],
      ['courses_count', 'integer', d => Number.isFinite(d.coursesCount) ? d.coursesCount : null]
    ],
    indexes: [
      ['departments_tenant_idx', '(tenant_id, active)'],
      ['departments_code_idx', '(tenant_id, upper(code))'],
      ['departments_hod_idx', '(hod_id)']
    ]
  },
  {
    key: 'questions',
    table: 'questions',
    columns: [
      ['course_id', 'text', q => q.courseId],
      ['title', 'text', q => q.title],
      ['topic', 'text', q => q.topic],
      ['language', 'text', q => q.language],
      ['difficulty', 'text', q => q.difficulty],
      ['approval_status', 'text', q => q.approvalStatus],
      ['approved_by', 'text', q => q.approvedBy],
      ['marks', 'numeric', q => Number.isFinite(q.marks) ? q.marks : null],
      ['usage_count', 'integer', q => Number.isFinite(q.usageCount) ? q.usageCount : null]
    ],
    indexes: [
      ['questions_course_idx', '(course_id)'],
      ['questions_topic_idx', '(lower(topic))'],
      ['questions_difficulty_idx', '(difficulty)'],
      ['questions_approval_idx', '(approval_status)'],
      ['questions_language_idx', '(lower(language))']
    ]
  },
  {
    key: 'certificates',
    table: 'certificates',
    columns: [
      ['user_id', 'text', c => c.userId],
      ['course_id', 'text', c => c.courseId],
      ['certificate_id', 'text', c => c.certificateId],
      ['roll_number', 'text', c => c.rollNumber],
      ['grade', 'text', c => c.grade],
      ['eligible', 'boolean', c => c.eligible === true],
      ['completion_score_pct', 'numeric', c => Number.isFinite(c.completionScorePct) ? c.completionScorePct : null],
      ['issued_at', 'timestamptz', c => c.issuedAt],
      ['revoked_at', 'timestamptz', c => c.revokedAt || null]
    ],
    indexes: [
      ['certificates_user_idx', '(user_id)'],
      ['certificates_course_idx', '(course_id)'],
      ['certificates_number_idx', '(upper(certificate_id))'],
      ['certificates_eligible_idx', '(eligible)']
    ]
  },
  {
    key: 'labs',
    table: 'labs',
    columns: [
      ['department_id', 'text', l => l.departmentId],
      ['faculty_id', 'text', l => l.facultyId],
      ['code', 'text', l => l.code],
      ['name', 'text', l => l.name],
      ['semester', 'text', l => l.semester],
      ['academic_year', 'text', l => l.academicYear],
      ['credits', 'numeric', l => Number.isFinite(l.credits) ? l.credits : null],
      // `experiments_count` used to be written here from a stored field that nothing kept
      // right: four of the five labs claimed six experiments and had none. Every screen now
      // counts the experiments that are actually set, so the claim is not persisted.
      //
      // The column itself is left alone rather than dropped: that is a schema change against
      // a live database, which is not something to do on the way past. Nothing reads it, and
      // scripts/drop-experiments-count.mjs will remove it when somebody decides to.
      ['experiments_count', 'integer', () => null]
    ],
    indexes: [
      ['labs_department_idx', '(department_id)'],
      ['labs_faculty_idx', '(faculty_id)'],
      ['labs_code_idx', '(upper(code))'],
      ['labs_year_idx', '(academic_year, semester)']
    ]
  },
  {
    // Who is on which course. Nothing recorded this, so every screen that wanted a figure
    // for "enrolled" used the whole department, and course completion was worked out against
    // it -- a measured number against the wrong denominator, which is harder to spot than an
    // invented one.
    key: 'enrolments',
    table: 'enrolments',
    columns: [
      ['course_id', 'text', e => e.courseId],
      ['user_id', 'text', e => e.userId],
      ['class_id', 'text', e => e.classId || null],
      ['enrolled_at', 'timestamptz', e => e.enrolledAt],
      ['source', 'text', e => e.source || null],
      ['active', 'boolean', e => e.active !== false]
    ],
    indexes: [
      // One row per student per course, enforced rather than trusted: a double enrolment
      // would inflate a cohort and so quietly deflate every completion figure on it.
      ['enrolments_unique_idx', '(course_id, user_id)', { unique: true }],
      ['enrolments_course_idx', '(course_id, active)'],
      ['enrolments_user_idx', '(user_id)'],
      ['enrolments_class_idx', '(class_id)']
    ]
  },
  {
    key: 'experiments',
    table: 'experiments',
    columns: [
      ['lab_id', 'text', e => e.labId],
      ['question_id', 'text', e => e.questionId],
      ['title', 'text', e => e.title],
      ['status', 'text', e => e.status],
      ['difficulty', 'text', e => e.difficulty],
      ['number', 'integer', e => Number.isFinite(e.number) ? e.number : null],
      ['marks', 'numeric', e => Number.isFinite(e.marks) ? e.marks : null],
      ['open_at', 'timestamptz', e => e.openAt],
      ['close_at', 'timestamptz', e => e.closeAt]
    ],
    indexes: [
      ['experiments_lab_idx', '(lab_id, number)'],
      ['experiments_question_idx', '(question_id)'],
      ['experiments_status_idx', '(status)'],
      ['experiments_window_idx', '(open_at, close_at)']
    ]
  },
  {
    key: 'notifications',
    table: 'notifications',
    columns: [
      ['user_id', 'text', n => n.userId],
      ['title', 'text', n => n.title],
      ['read_at', 'timestamptz', n => n.readAt],
      ['created_at', 'timestamptz', n => n.createdAt]
    ],
    indexes: [
      ['notifications_user_idx', '(user_id, created_at)'],
      ['notifications_unread_idx', '(user_id) WHERE read_at IS NULL']
    ]
  },
  {
    key: 'broadcasts',
    table: 'broadcasts',
    columns: [
      ['target_tenant_id', 'text', b => b.targetTenantId],
      ['sent_by', 'text', b => b.sentBy],
      ['type', 'text', b => b.type],
      ['title', 'text', b => b.title],
      ['target_role', 'text', b => b.targetRole],
      ['recipient_count', 'integer', b => Number.isFinite(b.recipientCount) ? b.recipientCount : null],
      ['read_count', 'integer', b => Number.isFinite(b.readCount) ? b.readCount : null],
      ['sent_at', 'timestamptz', b => b.sentAt]
    ],
    indexes: [
      ['broadcasts_tenant_idx', '(target_tenant_id, sent_at)'],
      ['broadcasts_role_idx', '(target_role)']
    ]
  },
  {
    key: 'syllabi',
    table: 'syllabi',
    columns: [
      ['tenant_id', 'text', s => s.tenantId],
      ['lab_id', 'text', s => s.labId],
      ['department_id', 'text', s => s.departmentId],
      ['university', 'text', s => s.university],
      ['regulation', 'text', s => s.regulation],
      ['status', 'text', s => s.status],
      ['uploaded_by', 'text', s => s.uploadedBy],
      ['confirmed_at', 'timestamptz', s => s.confirmedAt],
      ['created_at', 'timestamptz', s => s.createdAt]
    ],
    indexes: [
      ['syllabi_lab_idx', '(lab_id, status)'],
      ['syllabi_tenant_idx', '(tenant_id)']
    ]
  },
  {
    key: 'labSessions',
    table: 'lab_sessions',
    columns: [
      ['lab_id', 'text', s => s.labId],
      ['class_id', 'text', s => s.classId],
      ['experiment_id', 'text', s => s.experimentId],
      ['kind', 'text', s => s.kind],
      ['starts_at', 'timestamptz', s => s.startsAt],
      ['ends_at', 'timestamptz', s => s.endsAt],
      ['created_by', 'text', s => s.createdBy]
    ],
    indexes: [
      ['lab_sessions_lab_idx', '(lab_id, starts_at)']
    ]
  },
  {
    key: 'answerKeys',
    table: 'answer_keys',
    columns: [
      ['experiment_id', 'text', k => k.experimentId],
      ['lab_id', 'text', k => k.labId],
      ['status', 'text', k => k.status],
      // Not 'updated_at': every table already has that column (when the row was written), so
      // naming it again made CREATE TABLE fail on a new database and left answer keys in the
      // app_state document instead of their table.
      ['key_updated_at', 'timestamptz', k => k.updatedAt]
    ],
    indexes: [
      ['answer_keys_exp_idx', '(experiment_id)']
    ]
  },
  {
    key: 'labExams',
    table: 'lab_exams',
    columns: [
      ['lab_id', 'text', x => x.labId],
      ['kind', 'text', x => x.kind],
      ['starts_at', 'timestamptz', x => x.startsAt],
      ['ends_at', 'timestamptz', x => x.endsAt]
    ],
    indexes: [
      ['lab_exams_lab_idx', '(lab_id, starts_at)']
    ]
  },
  {
    key: 'labExamAttempts',
    table: 'lab_exam_attempts',
    columns: [
      ['exam_id', 'text', x => x.examId],
      ['student_id', 'text', x => x.studentId],
      ['experiment_id', 'text', x => x.experimentId],
      ['status', 'text', x => x.status],
      ['started_at', 'timestamptz', x => x.startedAt]
    ],
    indexes: [
      ['lab_exam_attempts_exam_idx', '(exam_id, student_id)']
    ]
  },
  {
    // A student's unsent code in the coding workspace (public/autosave.mjs). Never an answer.
    key: 'codeDrafts',
    table: 'code_drafts',
    columns: [
      ['user_id', 'text', x => x.userId],
      ['question_id', 'text', x => x.questionId],
      ['saved_at', 'timestamptz', x => x.savedAt]
    ],
    indexes: [
      ['code_drafts_user_idx', '(user_id, question_id)']
    ]
  },
  {
    // One weekly coding challenge per lab per week (lib/weekly-challenges.mjs). Its problems,
    // with their answer programs, live inside the record and never in the question bank.
    key: 'weeklyChallenges',
    table: 'weekly_challenges',
    columns: [
      ['lab_id', 'text', x => x.labId],
      ['week_key', 'text', x => x.weekKey],
      ['starts_at', 'timestamptz', x => x.startsAt]
    ],
    indexes: [
      ['weekly_challenges_lab_idx', '(lab_id, week_key)']
    ]
  },
  {
    // A university's own regulations (lib/regulations.mjs). The JNTUK presets are built in.
    key: 'regulations',
    table: 'regulations',
    columns: [
      ['tenant_id', 'text', x => x.tenantId],
      ['name', 'text', x => x.name]
    ],
    indexes: [
      ['regulations_tenant_idx', '(tenant_id)']
    ]
  },
  {
    // Faculty changes to the Preparedness and Coding marks on a student's record page.
    key: 'recordMarks',
    table: 'record_marks',
    columns: [
      ['lab_id', 'text', x => x.labId],
      ['student_id', 'text', x => x.studentId]
    ],
    indexes: [
      ['record_marks_lab_student_idx', '(lab_id, student_id)']
    ]
  },
  {
    // The AI-written Description and Algorithm of a lab record page, one per submission.
    key: 'recordWriteups',
    table: 'record_writeups',
    columns: [
      ['submission_id', 'text', x => x.submissionId]
    ],
    indexes: [
      ['record_writeups_submission_idx', '(submission_id)']
    ]
  },
  {
    // Each faculty member's own signature image, printed on the lab records they check.
    // Kept apart from the user record so that lists of people never carry it.
    key: 'facultySignatures',
    table: 'faculty_signatures',
    columns: [
      ['user_id', 'text', x => x.userId]
    ],
    indexes: [
      ['faculty_signatures_user_idx', '(user_id)']
    ]
  },
  {
    // "Book a demo" requests from the landing page (lib/demo-requests.mjs).
    key: 'demoRequests',
    table: 'demo_requests',
    columns: [
      ['status', 'text', x => x.status],
      ['created_at', 'timestamptz', x => x.createdAt]
    ],
    indexes: [
      ['demo_requests_created_idx', '(created_at)']
    ]
  },
  {
    // The latest lab report for each dashboard (a faculty member, a department, a college).
    key: 'insightReports',
    table: 'insight_reports',
    columns: [
      ['scope_key', 'text', x => x.scopeKey],
      ['audience', 'text', x => x.audience],
      ['created_at', 'timestamptz', x => x.createdAt]
    ],
    indexes: [
      ['insight_reports_scope_idx', '(scope_key)']
    ]
  },
  {
    key: 'labApprovals',
    table: 'lab_approvals',
    columns: [
      ['experiment_id', 'text', a => a.experimentId],
      ['student_id', 'text', a => a.studentId],
      ['decision', 'text', a => a.decision],
      ['decided_by', 'text', a => a.decidedBy],
      ['decided_at', 'timestamptz', a => a.decidedAt]
    ],
    indexes: [
      ['lab_approvals_exp_idx', '(experiment_id, student_id)']
    ]
  },
  {
    key: 'documents',
    table: 'documents',
    columns: [
      ['course_id', 'text', d => d.courseId],
      ['uploaded_by', 'text', d => d.uploadedBy],
      ['title', 'text', d => d.title],
      ['status', 'text', d => d.status],
      ['version', 'text', d => d.version == null ? null : String(d.version)],
      ['created_at', 'timestamptz', d => d.createdAt]
    ],
    indexes: [
      ['documents_course_idx', '(course_id)'],
      ['documents_status_idx', '(status)']
    ]
  },
  {
    // One row per started attempt at an assessment. The deadline lives here, on the
    // server, so a reloaded page or a changed system clock cannot buy more time.
    key: 'attempts',
    table: 'attempts',
    columns: [
      ['user_id', 'text', a => a.userId],
      ['assessment_id', 'text', a => a.assessmentId],
      ['status', 'text', a => a.status],
      ['started_at', 'timestamptz', a => a.startedAt],
      ['expires_at', 'timestamptz', a => a.expiresAt],
      ['submitted_at', 'timestamptz', a => a.submittedAt]
    ],
    indexes: [
      ['attempts_user_idx', '(user_id, assessment_id)'],
      ['attempts_open_idx', '(assessment_id, status)'],
      ['attempts_expiry_idx', '(expires_at)']
    ]
  },
  {
    // The audit trail, where the rows matter more than the in-memory copy, so it is
    // indexed for searching by actor, action, entity and time.
    key: 'auditLogs',
    table: 'audit_logs',
    columns: [
      ['actor_id', 'text', a => a.actorId],
      ['actor', 'text', a => a.actor],
      ['actor_role', 'text', a => a.actorRole],
      ['action', 'text', a => a.action],
      ['entity_type', 'text', a => a.entityType],
      ['entity_id', 'text', a => a.entityId],
      ['status', 'text', a => a.status],
      ['happened_at', 'timestamptz', a => a.timestamp]
    ],
    indexes: [
      ['audit_logs_time_idx', '(happened_at DESC)'],
      ['audit_logs_actor_idx', '(actor_id, happened_at DESC)'],
      ['audit_logs_action_idx', '(action, happened_at DESC)'],
      ['audit_logs_entity_idx', '(entity_type, entity_id)']
    ]
  },
  {
    // A contest is what was set and who entered. Who is winning is not stored: it is
    // worked out from the submissions every time it is asked for (lib/contests.mjs), so a
    // standing can never drift away from the submissions it claims to summarise.
    key: 'contests',
    table: 'contests',
    columns: [
      ['tenant_id', 'text', c => c.tenantId],
      ['department_id', 'text', c => c.departmentId],
      ['title', 'text', c => c.title],
      ['created_by', 'text', c => c.createdBy],
      ['published', 'boolean', c => c.published !== false],
      ['starts_at', 'timestamptz', c => c.startsAt],
      ['ends_at', 'timestamptz', c => c.endsAt],
      ['freeze_minutes', 'integer', c => Number.isFinite(c.freezeMinutes) ? c.freezeMinutes : null],
      ['question_count', 'integer', c => (c.questionIds || []).length],
      ['entrant_count', 'integer', c => (c.entrants || []).length],
      ['created_at', 'timestamptz', c => c.createdAt]
    ],
    indexes: [
      ['contests_tenant_idx', '(tenant_id, starts_at DESC)'],
      ['contests_window_idx', '(starts_at, ends_at)'],
      ['contests_creator_idx', '(created_by)']
    ]
  },
  {
    // One college's Moodle or Canvas, set up to launch SmartCompile. The client secret is not
    // here and never will be: LTI 1.3 is signed with public keys, so what a platform gives us
    // is a client id and a URL to fetch its keys from, and what we give it is a public key.
    // There is nothing in this table that would hurt if it leaked, which is the point.
    key: 'ltiRegistrations',
    table: 'lti_registrations',
    columns: [
      ['tenant_id', 'text', r => r.tenantId],
      ['issuer', 'text', r => r.issuer],
      ['client_id', 'text', r => r.clientId],
      ['platform_name', 'text', r => r.platformName || null],
      ['authorization_endpoint', 'text', r => r.authorizationEndpoint],
      ['jwks_uri', 'text', r => r.jwksUri],
      ['token_endpoint', 'text', r => r.tokenEndpoint || null],
      ['redirect_uri', 'text', r => r.redirectUri],
      ['tool_base_url', 'text', r => r.toolBaseUrl],
      ['deployment_count', 'integer', r => (r.deploymentIds || []).length],
      ['active', 'boolean', r => r.active !== false],
      ['created_by', 'text', r => r.createdBy || null],
      ['created_at', 'timestamptz', r => r.createdAt],
      ['last_launch_at', 'timestamptz', r => r.lastLaunchAt || null]
    ],
    indexes: [
      // One issuer can have several client ids (a college running two installs), so the
      // pair is what identifies a registration, not the issuer alone.
      ['lti_registrations_issuer_idx', '(issuer, client_id)'],
      ['lti_registrations_tenant_idx', '(tenant_id)']
    ]
  },
  {
    // One university's identity provider, for "Sign in with your college account".
    //
    // The client secret IS in the row, because some providers need one to exchange a code.
    // It is never served to anyone, including the administrator who set it, and it is the
    // one thing in this schema that would matter if the table leaked.
    key: 'ssoProviders',
    table: 'sso_providers',
    columns: [
      ['tenant_id', 'text', p => p.tenantId],
      ['kind', 'text', p => p.kind],
      ['issuer', 'text', p => p.issuer],
      ['client_id', 'text', p => p.clientId],
      ['allowed_domains', 'text', p => (p.allowedDomains || []).join(',')],
      ['has_client_secret', 'boolean', p => !!p.clientSecret],
      ['active', 'boolean', p => p.active !== false],
      ['created_by', 'text', p => p.createdBy || null],
      ['created_at', 'timestamptz', p => p.createdAt]
    ],
    indexes: [
      // One provider per university, which is also why connecting a second is refused.
      ['sso_providers_tenant_idx', '(tenant_id)'],
      ['sso_providers_issuer_idx', '(issuer)']
    ]
  },
  {
    // A parent or guardian who has agreed to hear how a student is getting on.
    //
    // The contact detail is here because it has to be, and it is the reason the whole table
    // deserves the same care as the users table: a leaked row is a phone number attached to
    // a named student at a named college.
    key: 'guardianLinks',
    table: 'guardian_links',
    columns: [
      ['student_id', 'text', l => l.studentId],
      ['tenant_id', 'text', l => l.tenantId || null],
      ['guardian_name', 'text', l => l.guardianName],
      ['relationship', 'text', l => l.relationship],
      ['channel', 'text', l => l.channel],
      ['language', 'text', l => l.language || 'en'],
      ['state', 'text', l => l.state],
      ['invited_by', 'text', l => l.invitedBy || null],
      ['invited_at', 'timestamptz', l => l.invitedAt || null],
      ['confirmed_at', 'timestamptz', l => l.confirmedAt || null],
      ['last_sent_at', 'timestamptz', l => l.lastSentAt || null],
      ['failure_count', 'integer', l => l.failureCount || 0]
    ],
    indexes: [
      ['guardian_links_student_idx', '(student_id)'],
      // The query a run makes: who is active and due.
      ['guardian_links_state_idx', '(state, last_sent_at)']
    ]
  },
  {
    // Every message sent to a guardian, word for word.
    //
    // Kept so that the student it is about can read exactly what was said. That is the rule
    // the whole feature rests on, and it costs one column.
    key: 'guardianMessages',
    table: 'guardian_messages',
    columns: [
      ['link_id', 'text', m => m.linkId],
      ['student_id', 'text', m => m.studentId],
      ['guardian_name', 'text', m => m.guardianName],
      ['channel', 'text', m => m.channel],
      ['language', 'text', m => m.language],
      ['body', 'text', m => m.body],
      ['delivered', 'boolean', m => !!m.delivered],
      ['error', 'text', m => m.error || null],
      ['sent_by', 'text', m => m.sentBy || null],
      ['at', 'timestamptz', m => m.at]
    ],
    indexes: [
      ['guardian_messages_student_idx', '(student_id, at DESC)'],
      ['guardian_messages_link_idx', '(link_id, at DESC)']
    ]
  },
  {
    // Every viva held, with its questions, its answers and who confirmed it.
    //
    // The whole record is kept because of what a viva is for. If a student is ever told that
    // a viva went against them, they are entitled to see the questions they were asked, what
    // the machine heard them say, what it reported, and which lecturer signed it off. A
    // stored outcome with none of that behind it would be an accusation with no evidence.
    key: 'vivas',
    table: 'vivas',
    columns: [
      ['submission_id', 'text', v => v.submissionId],
      ['student_id', 'text', v => v.studentId],
      ['question_id', 'text', v => v.questionId || null],
      ['language', 'text', v => v.language],
      ['started_by', 'text', v => v.startedBy],
      ['started_at', 'timestamptz', v => v.startedAt],
      ['finished_at', 'timestamptz', v => v.finishedAt || null],
      // Provisional, and named so that no query can mistake it for a decision.
      ['provisional_outcome', 'text', v => v.summary?.outcome || null],
      ['confirmed_outcome', 'text', v => v.confirmed?.outcome || null],
      ['confirmed_by', 'text', v => v.confirmed?.confirmedBy || null],
      ['confirmed_at', 'timestamptz', v => v.confirmed?.at || null]
    ],
    indexes: [
      ['vivas_student_idx', '(student_id, started_at DESC)'],
      ['vivas_submission_idx', '(submission_id)'],
      // The list a lecturer opens: finished, not yet confirmed.
      ['vivas_awaiting_idx', '(confirmed_outcome, finished_at)']
    ]
  }
];
