import dotenv from 'dotenv';
import pg from 'pg';
dotenv.config({path:'.env.local', override:true});
dotenv.config({override:true});
const {SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, DATABASE_URL} = process.env;
const password = process.env.INITIAL_ACCOUNT_PASSWORD;
if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !SUPABASE_SERVICE_ROLE_KEY || !DATABASE_URL) throw new Error('Supabase Auth keys and DATABASE_URL must be configured.');
if (!password || password.length < 8) throw new Error('Set INITIAL_ACCOUNT_PASSWORD to the university-approved password (minimum 8 characters).');
const base=SUPABASE_URL.replace(/\/+$/,'');
const adminHeaders={apikey:SUPABASE_SERVICE_ROLE_KEY,Authorization:`Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,'Content-Type':'application/json'};
async function admin(path,method='GET',body){const response=await fetch(`${base}/auth/v1/admin/${path}`,{method,headers:adminHeaders,...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(15000)});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(`Supabase Auth admin request failed (${response.status}): ${data.msg||data.message||data.error||'unknown error'}`);return data;}
async function listUsers(){const users=[];for(let page=1;page<=20;page++){const result=await admin(`users?page=${page}&per_page=100`);const items=result.users||[];users.push(...items);if(items.length<100)break;}return users;}
const accounts=[
 {email:'smn@gmail.com',name:'Super Admin',role:'SUPER_ADMIN',priorEmail:'smn@gmail.com'},
 {email:'hod@gmail.com',name:'Dr. Ravi Kumar',role:'HOD',priorEmail:'hod@gmail.com'},
 {email:'admin@gmail.com',name:'Prof. Anjali Singh',role:'FACULTY',priorEmail:'faculty@gmail.com'},
 {email:'student@gmail.com',name:'Arjun Sharma',role:'STUDENT',priorEmail:'student@gmail.com'}
];
const authUsers=await listUsers();
const resolved=[];
for(const account of accounts){
 let authUser=authUsers.find(user=>user.email?.toLowerCase()===account.email);
 if(authUser){const updated=await admin(`users/${authUser.id}`,'PUT',{password,email_confirm:true,user_metadata:{...authUser.user_metadata,full_name:account.name}});authUser=updated.user||updated;}
 else {const created=await admin('users','POST',{email:account.email,password,email_confirm:true,user_metadata:{full_name:account.name}});authUser=created.user||created;}
 if(!authUser?.id)throw new Error(`Supabase Auth did not return an ID for ${account.email}.`);
 resolved.push({...account,authId:authUser.id});
}
const pool=new pg.Pool({connectionString:DATABASE_URL,ssl:{rejectUnauthorized:false},connectionTimeoutMillis:15000});
const client=await pool.connect();
try{
 await client.query('BEGIN');
 const tenantRes=await client.query("INSERT INTO public.tenants(name,slug) VALUES ('CampusCode University','campuscode') ON CONFLICT(slug) DO UPDATE SET name=EXCLUDED.name RETURNING id");
 const tenantId=tenantRes.rows[0].id;
 const deptRes=await client.query("INSERT INTO public.departments(tenant_id,name,code) VALUES ($1,'Computer Science','CS') ON CONFLICT(tenant_id,code) DO UPDATE SET name=EXCLUDED.name RETURNING id",[tenantId]);
 const deptId=deptRes.rows[0].id;
 for(const account of resolved){
   let profile=await client.query('SELECT id FROM public.users WHERE email=$1 OR email=$2 ORDER BY CASE WHEN email=$1 THEN 0 ELSE 1 END LIMIT 1',[account.email,account.priorEmail]);
   if(!profile.rowCount){
     const tenant=account.role==='SUPER_ADMIN'?null:tenantId;
     const department=account.role==='SUPER_ADMIN'?null:deptId;
     profile=await client.query('INSERT INTO public.users(auth_user_id,tenant_id,department_id,email,full_name,role,active,password_hash) VALUES($1,$2,$3,$4,$5,$6,true,NULL) RETURNING id',[account.authId,tenant,department,account.email,account.name,account.role]);
   } else {
     await client.query('UPDATE public.users SET auth_user_id=$1,email=$2,password_hash=NULL WHERE id=$3',[account.authId,account.email,profile.rows[0].id]);
   }
 }
 await client.query('COMMIT');
 console.log(JSON.stringify({linkedAccounts:resolved.map(({email,role})=>({email,role})),provider:'Supabase Auth'}));
}catch(e){await client.query('ROLLBACK').catch(()=>{});throw e;}finally{client.release();await pool.end();}
