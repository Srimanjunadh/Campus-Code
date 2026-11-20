import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
import pg from 'pg';
const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL_UNPOOLED,
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 15000
});

try {
  // Check what tables exist
  const tables = await pool.query(`SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename`);
  console.log('TABLES:', tables.rows.map(r => r.tablename).join(', '));

  // Check users table columns
  const cols = await pool.query(`SELECT column_name, data_type FROM information_schema.columns WHERE table_name='users' ORDER BY ordinal_position`);
  console.log('\nUSERS TABLE COLUMNS:');
  cols.rows.forEach(r => console.log(' -', r.column_name, ':', r.data_type));

} catch (err) {
  console.error('ERROR:', err.message);
} finally {
  await pool.end();
}
