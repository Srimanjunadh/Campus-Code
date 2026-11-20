console.error('Legacy schema repair is disabled: it reset portal passwords and bypassed Supabase Auth.');
console.error('Use `npm run db:supabase-migrate` for the additive Supabase migration.');
process.exitCode = 1;
