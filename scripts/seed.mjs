console.error('Legacy demo seeding is disabled: it created local password hashes and could overwrite Supabase-managed identities.');
console.error('For this Supabase project, run `npm run db:supabase-migrate` and `npm run supabase:provision` instead.');
process.exitCode = 1;
