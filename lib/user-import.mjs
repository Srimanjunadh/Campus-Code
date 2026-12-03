// Working out what a student CSV actually means, before a single account is created.
//
// The importer used to create accounts row by row as it read them, so a file with a bad row
// half-way down left half an intake in the database. It also put every imported account in
// 'dept-cs' whatever university it belonged to, defaulted a missing university to 'ten-1',
// and set no password at all, so nobody it created could sign in.
//
// This plans the whole import first and reports every problem with its row number. The
// caller creates the accounts only if the plan is acceptable.

import { parseCsvTable } from './csv.mjs';

export const ROLES = ['SUPER_ADMIN', 'HOD', 'FACULTY', 'STUDENT', 'EXTERNAL_EXAMINER', 'MANAGEMENT'];

const clean = value => String(value ?? '').trim();

// Which department a row belongs to. A row may name one by code or by name; otherwise the
// university's only department is used, and a university with several is ambiguous.
function resolveDepartment(store, tenantId, wanted) {
  const inTenant = (store.departments || []).filter(d => d.tenantId === tenantId);
  const asked = clean(wanted);
  if (asked) {
    const key = asked.toLowerCase();
    const found = inTenant.find(d =>
      String(d.code || '').toLowerCase() === key ||
      String(d.name || '').toLowerCase() === key ||
      String(d.id || '').toLowerCase() === key);
    if (found) return { departmentId: found.id };
    const known = inTenant.map(d => d.code || d.name || d.id).join(', ');
    return { error: `no department "${asked}" in that university${known ? `. It has: ${known}` : ''}` };
  }
  if (inTenant.length === 1) return { departmentId: inTenant[0].id };
  if (!inTenant.length) return { error: 'that university has no departments yet' };
  return { error: `that university has ${inTenant.length} departments, so the row needs a department column` };
}

export function planImport(store, { csvData, defaultTenantId, defaultRole = 'STUDENT' }) {
  const text = clean(csvData);
  if (!text) return { error: 'CSV file contents are required.' };

  const { headers, records } = parseCsvTable(text);
  if (!headers.length) return { error: 'The CSV has no header row.' };
  if (!headers.some(h => ['email', 'emailaddress'].includes(h))) {
    return { error: 'The CSV needs an email column. Columns read: ' + headers.filter(Boolean).join(', ') + '.' };
  }
  if (!records.length) return { error: 'The CSV has a header row but no people in it.' };

  const tenants = store.tenants || [];
  const existingEmails = new Set((store.users || []).map(u => String(u.email || '').toLowerCase()));
  const seenEmails = new Set();
  const seenRolls = new Set();
  const plan = [];
  const errors = [];

  for (const record of records) {
    const at = record.__row;
    const email = clean(record.email || record.emailaddress).toLowerCase();
    const fullName = clean(record.fullname || record.name);
    const role = (clean(record.role) || defaultRole).toUpperCase();
    const rollNumber = clean(record.rollnumber || record.roll) || null;
    const tenantId = clean(record.tenantid || record.university) || clean(defaultTenantId);

    // A simple shape check, not a deliverability check: @ with something either side and a dot after it.
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      errors.push(`Row ${at}: "${email || '(empty)'}" is not an e-mail address.`); continue;
    }
    if (existingEmails.has(email)) { errors.push(`Row ${at}: ${email} already has an account.`); continue; }
    if (seenEmails.has(email)) { errors.push(`Row ${at}: ${email} appears twice in this file.`); continue; }
    if (!fullName) { errors.push(`Row ${at}: the name is missing.`); continue; }
    if (!ROLES.includes(role)) {
      errors.push(`Row ${at}: "${role}" is not a role. Use one of ${ROLES.join(', ')}.`); continue;
    }
    if (!tenantId) { errors.push(`Row ${at}: no university given, and no default was set.`); continue; }
    if (!tenants.some(t => t.id === tenantId)) {
      errors.push(`Row ${at}: there is no university "${tenantId}".`); continue;
    }

    const department = resolveDepartment(store, tenantId, record.department || record.departmentid);
    if (department.error) { errors.push(`Row ${at}: ${department.error}.`); continue; }

    if (rollNumber) {
      const key = `${tenantId}::${rollNumber.toLowerCase()}`;
      const clash = (store.users || []).some(u =>
        u.tenantId === tenantId && String(u.rollNumber || '').toLowerCase() === rollNumber.toLowerCase());
      if (clash) { errors.push(`Row ${at}: roll number ${rollNumber} is already used in that university.`); continue; }
      if (seenRolls.has(key)) { errors.push(`Row ${at}: roll number ${rollNumber} appears twice in this file.`); continue; }
      seenRolls.add(key);
    }

    seenEmails.add(email);
    plan.push({ row: at, email, fullName, role, rollNumber, tenantId, departmentId: department.departmentId });
  }

  return { plan, errors, read: records.length };
}
