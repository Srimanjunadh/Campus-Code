import dotenv from 'dotenv';
import pg from 'pg';
dotenv.config({path:'.env.local',override:true});
dotenv.config({override:true});
const base=(process.env.STUDENT_TEST_BASE_URL||'http://localhost:3101').replace(/\/+$/,'');
const password=process.env.STUDENT_TEST_PASSWORD||process.env.INITIAL_ACCOUNT_PASSWORD;
const email=process.env.STUDENT_TEST_EMAIL||'student@gmail.com';
if(!password)throw new Error('Set STUDENT_TEST_PASSWORD before running this read-only readiness check.');
let passed=0,total=0;const check=(label,ok,detail='')=>{total++;if(ok){passed++;console.log(`PASS ${label}${detail?` — ${detail}`:''}`);}else console.error(`FAIL ${label}${detail?` — ${detail}`:''}`);};
async function call(path,{method='GET',body,token}={}){const headers={'Content-Type':'application/json'};if(token)headers.Authorization=`Bearer ${token}`;const response=await fetch(`${base}${path}`,{method,headers,...(body?{body:JSON.stringify(body)}:{})});const data=await response.json().catch(()=>({}));return {response,data};}
const health=await call('/api/health');check('Postgres and Supabase Auth health',health.response.ok,`${health.data.database}/${health.data.auth}`);
const login=await call('/api/auth/login',{method:'POST',body:{email,password}});check('Supabase password sign-in',login.response.ok&&Boolean(login.data.token),login.data.user?.role||login.data.error||'no session');
if(!login.data.token){console.error(`SUMMARY ${passed}/${total}`);process.exit(1);}
const token=login.data.token;const cookie=login.response.headers.get('set-cookie')||'';check('Refresh token stored in HttpOnly cookie',cookie.includes('supabase_refresh')&&/httponly/i.test(cookie));
const me=await call('/api/auth/me',{token});check('Verified student profile lookup',me.response.ok&&me.data.user?.role==='STUDENT',me.data.user?.name||me.data.error||'wrong role');
const dashboard=await call('/api/student/dashboard',{token});check('Student dashboard API',dashboard.response.ok,`${dashboard.data.courses?.length||0} enrolled courses`);
const courses=await call('/api/student/courses',{token});check('Enrolled course and module API',courses.response.ok,`${courses.data.courses?.length||0} courses`);
const assignments=await call('/api/student/assessments?kind=ASSIGNMENT',{token});check('Published assignment listing API',assignments.response.ok,`${assignments.data.assessments?.length||0} published assignments`);
const results=await call('/api/student/results',{token});check('Student result history API',results.response.ok,`${results.data.results?.length||0} result rows`);
const staffSubmissions=await call('/api/submissions',{token});check('Students cannot browse other submissions or source code',staffSubmissions.response.status===403,`HTTP ${staffSubmissions.response.status}`);
const adminLogin=await call('/api/auth/login',{method:'POST',body:{email:'smn@gmail.com',password}});
check('Super admin account signs in with the assigned role',adminLogin.response.ok&&adminLogin.data.user?.role==='SUPER_ADMIN',adminLogin.data.user?.role||adminLogin.data.error||'');
if(adminLogin.data.token){const forbidden=await call('/api/student/assessments',{token:adminLogin.data.token});check('Non-student denied from student API',forbidden.response.status===403,`HTTP ${forbidden.response.status}`);const staffList=await call('/api/submissions',{token:adminLogin.data.token});check('Authorized staff can open integrity review list',staffList.response.ok,`HTTP ${staffList.response.status}`);}else check('Non-student role isolation',false,'super admin sign-in failed');
for(const [roleEmail,roleName] of [['hod@gmail.com','HOD'],['admin@gmail.com','FACULTY']]){const roleLogin=await call('/api/auth/login',{method:'POST',body:{email:roleEmail,password}});check(`${roleName} account signs in with the assigned role`,roleLogin.response.ok&&roleLogin.data.user?.role===roleName,roleLogin.data.user?.role||roleLogin.data.error||'');}
const pool=new pg.Pool({connectionString:process.env.DATABASE_URL,ssl:{rejectUnauthorized:false},connectionTimeoutMillis:12000});try{const result=await pool.query("SELECT (SELECT count(*)::int FROM public.attempt_answers) AS drafts,(SELECT count(*)::int FROM public.assessment_questions) AS assigned_questions,(SELECT count(*)::int FROM public.test_cases) AS cases,(SELECT count(*)::int FROM public.attempts WHERE violation_count>0) AS flagged_or_warned");const row=result.rows[0];check('Autosave and assessment integrity schema',true,`${row.assigned_questions} assigned questions, ${row.cases} grading cases, ${row.drafts} saved drafts, ${row.flagged_or_warned} attempts with warnings`);}finally{await pool.end();}
console.log(`SUMMARY ${passed}/${total} readiness checks passed`);if(passed!==total)process.exit(1);
