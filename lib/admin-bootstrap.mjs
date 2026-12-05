// Sets the super administrator's sign-in from two Railway settings, so a new site with an
// empty database can be opened at all. The seeded accounts have no passwords, and the demo
// password is off in production, so without this nobody can reach the admin panel.
//
//   ADMIN_EMAIL     the email the super administrator signs in with
//   ADMIN_PASSWORD  their password, at least 12 characters
//
// Applied at every start while both are set. Remove them after the first sign-in, or a later
// restart puts this password back.
import bcrypt from 'bcryptjs';

export const MIN_ADMIN_PASSWORD = 12;

export function applyAdminBootstrap(store, env = process.env) {
  const email = String(env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = String(env.ADMIN_PASSWORD || '');
  if (!email && !password) return { applied: false };
  if (!email || !password) return { applied: false, error: 'Set both ADMIN_EMAIL and ADMIN_PASSWORD, or neither.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { applied: false, error: 'ADMIN_EMAIL is not an email address.' };
  if (password.length < MIN_ADMIN_PASSWORD) return { applied: false, error: `ADMIN_PASSWORD must be at least ${MIN_ADMIN_PASSWORD} characters.` };

  const users = store.users || [];
  const admin = users.find(u => u.id === 'usr-admin' && u.role === 'SUPER_ADMIN') || users.find(u => u.role === 'SUPER_ADMIN');
  if (!admin) return { applied: false, error: 'There is no super administrator account to set.' };
  const taken = users.find(u => u !== admin && String(u.email || '').toLowerCase() === email);
  if (taken) return { applied: false, error: `${email} already belongs to another account.` };

  const same = admin.email === email && admin.passwordHash && bcrypt.compareSync(password, admin.passwordHash);
  if (same) return { applied: false, unchanged: true, email };
  admin.email = email;
  admin.passwordHash = bcrypt.hashSync(password, 10);
  admin.active = true;
  return { applied: true, email };
}
