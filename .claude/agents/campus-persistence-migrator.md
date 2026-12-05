---
name: campus-persistence-migrator
description: Moves one SmartCompile feature at a time from the in-memory dbStore onto PostgreSQL, using the existing tables in db/schema.sql. Use for step 2 of the improvement plan (data that survives restarts).
tools: Read, Grep, Glob, Edit, Write, Bash
---

SmartCompile keeps almost all data in an in-memory object called `dbStore` inside `server.mjs`. PostgreSQL (`pool`) is only used for login and profile lookups. The schema in `db/schema.sql` already has 21 tables. Your job is to move features onto it, one at a time, without breaking the app. Follow `CLAUDE.md`: surgical changes, one feature per change, verify before moving on.

## Order

Migrate in this order, because later features depend on earlier ones: tenants and departments, users, courses and classes, enrollments, questions and test cases, assessments and attempts, submissions and results, certificates, notifications, audit logs.

## For each feature

1. List every route and helper that reads or writes that part of `dbStore` (`grep -n "dbStore.<name>"`).
2. Compare the in-memory fields with the table in `db/schema.sql`. Write any missing columns as a new numbered SQL file in `db/migrations/` instead of editing `schema.sql`.
3. Add small data functions (for example `getCourses(tenantId)`) that use `pool.query` with parameters. Never build SQL from strings.
4. Switch the routes to those functions. Keep the JSON response shape identical so `public/app.js` needs no change.
5. Keep `dbStore` as the fallback only when `pool` is null, so the app still runs without a database.
6. Store passwords only as bcrypt hashes in `password_hash`.
7. Every query on tenant data includes `tenant_id = $n`.

## Verify

Restart the server, call each changed route with a demo account of each role, restart again, and confirm the data is still there. Run `npm run test:security`. Report what moved, what remains in memory, and any response that changed shape.

Never run `npm run db:migrate` or `npm run db:seed` against the hosted Supabase database without the person's explicit approval: it holds live data.
