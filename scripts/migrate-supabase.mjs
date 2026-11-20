import dotenv from 'dotenv';
import pg from 'pg';
dotenv.config({path:'.env.local',override:true});
dotenv.config({override:true});
if(!process.env.DATABASE_URL)throw new Error('DATABASE_URL is required.');
const pool=new pg.Pool({connectionString:process.env.DATABASE_URL,ssl:{rejectUnauthorized:false},connectionTimeoutMillis:15000});
const client=await pool.connect();
try{
 await client.query('BEGIN');
 await client.query('ALTER TABLE public.users ADD COLUMN IF NOT EXISTS auth_user_id uuid');
 await client.query('CREATE UNIQUE INDEX IF NOT EXISTS users_auth_user_id_unique ON public.users(auth_user_id) WHERE auth_user_id IS NOT NULL');
 await client.query('ALTER TABLE public.attempts ADD COLUMN IF NOT EXISTS violation_count integer NOT NULL DEFAULT 0');
 await client.query("ALTER TABLE public.attempts ADD COLUMN IF NOT EXISTS integrity_status text NOT NULL DEFAULT 'CLEAR'");
 await client.query("DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='attempts_integrity_status_check') THEN ALTER TABLE public.attempts ADD CONSTRAINT attempts_integrity_status_check CHECK (integrity_status IN ('CLEAR','FLAGGED')); END IF; END $$");
 await client.query("CREATE TABLE IF NOT EXISTS public.attempt_answers (attempt_id uuid NOT NULL REFERENCES public.attempts(id) ON DELETE CASCADE, question_id uuid NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE, language text NOT NULL, source_code text NOT NULL DEFAULT '', saved_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(attempt_id,question_id))");
 await client.query('COMMIT');
 const profileCol=await client.query("SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name='users' AND column_name='auth_user_id'");
 const attemptFields=await client.query("SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name='attempts' AND column_name IN ('violation_count','integrity_status')");
 const answers=await client.query("SELECT to_regclass('public.attempt_answers') AS table_name");
 console.log(JSON.stringify({migration:'ok',authUserIdColumn:profileCol.rowCount===1,attemptIntegrityFields:attemptFields.rowCount,answerDraftsTable:Boolean(answers.rows[0].table_name)}));
}catch(e){await client.query('ROLLBACK').catch(()=>{});console.error('Supabase migration failed:',e.code||e.message);process.exitCode=1;}
finally{client.release();await pool.end();}
