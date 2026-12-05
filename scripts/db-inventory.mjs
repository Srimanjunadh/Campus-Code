// Read-only inspection of the SmartCompile database. Run from the project folder.
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import pg from 'pg';
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
const t = await pool.query(`SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY 1`);
for (const { table_name } of t.rows) {
  const c = await pool.query(`SELECT count(*)::int n FROM public."${table_name}"`);
  console.log(table_name.padEnd(28), c.rows[0].n);
}
const u = await pool.query(`SELECT role, count(*)::int n, count(password_hash)::int hashed FROM public.users GROUP BY role`).catch(e => ({ rows: [{ err: e.message }] }));
console.log('users by role:', JSON.stringify(u.rows));
const v = await pool.query('select version()');
console.log(v.rows[0].version.slice(0, 40));
await pool.end();
