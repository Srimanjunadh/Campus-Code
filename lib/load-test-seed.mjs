// Synthetic students for the slot-wise load test (scripts/load-test.mjs).
//
// Adds `students` students split evenly into `batches` lab batches (classes), all enrolled in
// the lab. Every one signs in with LOAD_TEST_PASSWORD through the normal bcrypt check, so a
// sign-in costs what a real one does. The server calls this only with no database and
// outside production; nothing here is ever saved.
import bcrypt from 'bcryptjs';

export const LOAD_TEST_PASSWORD = 'LoadTest#2026';
export const loadTestEmail = n => `lt-student-${String(n).padStart(3, '0')}@loadtest.local`;
export const loadTestBatchName = b => `LT Batch ${b}`;

export function addLoadTestStudents(store, { students = 500, batches = 8, labId = 'lab-1' } = {}) {
  const lab = (store.labs || []).find(l => l.id === labId);
  if (!lab || !Number.isInteger(students) || students < 1 || students > 5000 || !Number.isInteger(batches) || batches < 1 || batches > 50) {
    throw new Error('Load test seed: lab not found, or students (1 to 5000) / batches (1 to 50) out of range.');
  }
  const hash = bcrypt.hashSync(LOAD_TEST_PASSWORD, 10);
  const perBatch = Math.ceil(students / batches);
  for (let b = 1; b <= batches; b++) {
    const id = `cls-lt-${b}`;
    store.classes.push({ id, tenantId: 'ten-1', departmentId: lab.departmentId || 'dept-cs', name: loadTestBatchName(b), academicYear: '2025-2026', semester: 'Semester 2', studentCount: 0, maxCapacity: perBatch, active: true });
    lab.enrolledClasses = [...(lab.enrolledClasses || []), id];
  }
  for (let n = 1; n <= students; n++) {
    const b = Math.ceil(n / perBatch);
    store.users.push({
      id: `usr-lt-${n}`, email: loadTestEmail(n), fullName: `Load Test Student ${n}`, role: 'STUDENT',
      tenantId: 'ten-1', departmentId: lab.departmentId || 'dept-cs', active: true, createdAt: new Date().toISOString(),
      classId: `cls-lt-${b}`, className: loadTestBatchName(b), rollNumber: `LT${String(n).padStart(4, '0')}`, passwordHash: hash
    });
  }
  return { students, batches, labId };
}
