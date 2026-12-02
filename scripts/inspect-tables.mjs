// Read-only look at the tables that have moved out of the app_state document.
// Run: node scripts/inspect-tables.mjs
import dotenv from 'dotenv';
import pg from 'pg';
dotenv.config({ path: '.env.local' });
dotenv.config();
if (!process.env.DATABASE_URL) { console.error('DATABASE_URL is not set.'); process.exit(1); }
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false }, max: 2 });
const q = async (label, sql) => {
  try { const { rows } = await pool.query(sql); console.log(label, JSON.stringify(rows)); }
  catch (err) { console.log(label, 'failed:', err.message); }
};

await q('tables    ', "select table_name from information_schema.tables where table_schema='public' order by table_name");
await q('users     ', "select count(*)::int total, count(password_hash)::int with_password, count(class_id)::int with_class, count(*) filter (where active)::int active from users");
await q('passwords ', "select count(*)::int plaintext_leaks from users where data ? 'password'");
await q('by role   ', "select role, count(*)::int n from users group by role order by n desc");
await q('courses   ', "select count(*)::int total, count(*) filter (where active)::int active, count(distinct tenant_id)::int tenants from courses");
await q('by language', "select language, count(*)::int n, round(avg(completion_rate))::int avg_completion from courses group by language order by n desc");
await q('classes   ', "select count(*)::int total, sum(student_count)::int counted_students from classes");
// The stored student_count is a number held on the class; this is what the users table says.
await q('real roll ', "select c.name, c.student_count counted, count(u.id)::int actual from classes c left join users u on u.class_id = c.id and u.role = 'STUDENT' and u.active group by c.name, c.student_count order by actual desc");
await q('assessments', "select kind, count(*)::int n, count(*) filter (where published)::int published, round(avg(average_score))::int avg_score from assessments group by kind order by n desc");
await q('submissions', "select status, count(*)::int n, round(avg(score::numeric / nullif(max_score,0) * 100))::int avg_pct from submissions group by status order by n desc");
await q('per student', "select u.roll_number, count(s.id)::int submissions, round(avg(s.score::numeric / nullif(s.max_score,0) * 100))::int avg_pct from users u join submissions s on s.user_id = u.id group by u.roll_number order by submissions desc limit 5");
await q('indexes   ', "select tablename, indexname from pg_indexes where schemaname='public' and tablename in ('users','courses','classes','assessments','submissions') order by tablename, indexname");
await q('app_state ', "select pg_column_size(data) bytes, (select count(*) from jsonb_object_keys(data)) collections from app_state where id='main'");
await pool.end();
