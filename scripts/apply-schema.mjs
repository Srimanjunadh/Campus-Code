import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import { readFile } from 'node:fs/promises';
import pg from 'pg';

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required.');
const client = new pg.Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 10_000 });

try {
  await client.connect();
  const existing = await client.query("SELECT tablename FROM pg_tables WHERE schemaname='public' LIMIT 1");
  if (existing.rowCount) throw new Error('Public tables already exist. Review the database before applying the initial schema.');
  const schema = await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8');
  await client.query('BEGIN');
  try {
    await client.query(schema);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  }
  const tables = await client.query("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename");
  console.log(`Initial schema applied. ${tables.rowCount} public tables are present.`);
} finally {
  await client.end();
}
