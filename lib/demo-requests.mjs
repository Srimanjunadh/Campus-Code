// "Book a demo" requests sent from the landing page's contact form. Anyone can send one
// without signing in; only platform admins read them.

export const DEMO_ROLES = ['Management', 'Principal', 'HOD', 'Faculty', 'Placement officer', 'Other'];
export const DEMO_STATUSES = ['NEW', 'CONTACTED', 'CLOSED'];

const LIMITS = { name: 100, college: 150, email: 160, phone: 20, message: 1000 };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const text = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

/**
 * Checks a request from the form. Returns { request } with clean fields, { error } with a
 * message the visitor can act on, or { spam: true } when the hidden "website" field (which
 * people never see) was filled in, so the caller can answer as if all went well.
 */
export function cleanDemoRequest(body = {}) {
  if (text(body.website, 200)) return { spam: true };
  const name = text(body.name, LIMITS.name);
  const college = text(body.college, LIMITS.college);
  const email = text(body.email, LIMITS.email).toLowerCase();
  const phone = text(body.phone, LIMITS.phone);
  const message = String(body.message ?? '').replace(/\r\n/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, LIMITS.message);
  const role = DEMO_ROLES.includes(body.role) ? body.role : '';
  const studentsRaw = String(body.students ?? '').trim();
  const students = studentsRaw === '' ? null : Number(studentsRaw);

  if (!name) return { error: 'Please enter your name.' };
  if (!college) return { error: 'Please enter your college or university.' };
  if (!EMAIL.test(email)) return { error: 'Please enter a valid email address.' };
  if (phone && !/^\+?[\d\s()-]{7,20}$/.test(phone)) return { error: 'Please enter a valid phone number, or leave it empty.' };
  if (students !== null && (!Number.isInteger(students) || students < 1 || students > 200000)) {
    return { error: 'Please enter the number of students as a whole number, or leave it empty.' };
  }
  return { request: { name, college, email, phone, role, students, message } };
}

/** A new stored request. */
export function newDemoRequest(request, { id, ip = '', now = new Date() } = {}) {
  return { id, ...request, status: 'NEW', ip: String(ip).slice(0, 64), createdAt: now.toISOString() };
}

/** Admin's list, newest first, without the sender's network address. */
export function demoRequestList(all = []) {
  return [...all]
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    .map(({ ip, ...r }) => r);
}
