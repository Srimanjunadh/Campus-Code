// Read-only check of the users table. Run: node scripts/inspect-users.mjs
import dotenv from 'dotenv';
import pg from 'pg';
dotenv.config({ path: '.env.local' });
dotenv.config();
if (!process.env.DATABASE_URL) { console.error('DATABASE_URL is not set.'); process.exit(1); }
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false }, max: 2 });
const q = async (label, sql) => { const { rows } = await pool.query(sql); console.log(label, JSON.stringify(rows)); };
await q('counts   ', "select count(*)::int total, count(password_hash)::int with_hash, count(*) filter (where active)::int active from users");
await q('by role  ', "select role, count(*)::int n from users group by role order by n desc");
await q('indexes  ', "select indexname from pg_indexes where tablename='users' and schemaname='public' order by indexname");
await q('plaintext', "select count(*)::int leaks from users where data ? 'password'");
await q('sample   ', "select id, email, role, tenant_id, roll_number, left(password_hash,4) hash4 from users where role='STUDENT' order by id limit 2");
await q('app_state', "select pg_column_size(data) bytes, jsonb_array_length(data->'users') users_in_blob from app_state where id='main'");
await pool.end();
