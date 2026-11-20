# CampusCode University Portal

A multi-tenant university coding learning and assessment foundation using Node.js, PostgreSQL on Neon, Neon Managed Auth, and Neon Realtime. This workspace began empty, so the implementation establishes the initial application and service wiring.

## Included

- Responsive portal shells for students, faculty, department heads and super admins.
- Neon Managed Auth sign-in, token verification against Neon's JWKS, and portal role lookup.
- Neon Realtime subscription for the signed-in user's notifications.
- Backend tenant and role scoped course access.
- PostgreSQL schema for tenants, users, courses, learning modules, syllabus sources, questions, assessment attempts, submissions, results, notifications and audit events.
- Student practice screen with four language starter templates and per-language browser autosave.
- Light/dark theme and responsive layouts.

The editor is a lightweight editable surface, not Monaco. Secure code execution, AI/voice tutoring, document extraction, assessment creation and grading workflows, downloadable certificates, MFA and production app hosting remain future milestones. Those actions do not claim to run or grade code. Certificate PDFs are not stored.

Dashboard figures and course progress are sample presentation values, not live analytics. Replace them with tenant-scoped queries before showing real metrics.

## Run locally

Requirements: Node.js 20+ and a Neon project with PostgreSQL, Managed Auth and Realtime enabled.

1. Sign in with the Neon CLI (`npx neon@latest login`) and run `npx neon@latest env pull --service postgres --service auth --service realtime` from this project if the Neon variables are not already in `.env.local`.
2. Install packages with `npm install`.
3. Build the browser bundle with `npm run build`.
4. Start with `npm start` and open `http://localhost:3101` for this checkout. Port 3000 is already in use on this machine, so the ignored local `.env.local` sets `PORT=3101`.

The local `.env.local` file is ignored by Git. It contains the pooled `DATABASE_URL`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_JWKS_URL`, `NEON_REALTIME_URL`, and secret `NEON_REALTIME_SECRET` values. The app uses the pooled URL for normal queries. For initial schema work, `npm run db:migrate` prefers `DATABASE_URL_UNPOOLED`; it aborts if public application tables already exist. Do not point it at a populated database without reviewing the schema first.

The initial schema has already been applied to the specified Neon production branch. It contains no seeded portal users. Each Neon Auth identity must be provisioned with a portal profile in `public.users`, including the Auth user's ID in `auth_user_id`, a role, and the appropriate tenant/department. Keep account provisioning restricted to authorized university administrators. Neon Auth handles passwords and sessions; the portal profile stores only application role and organization information.

## API

- `GET /api/health` — verifies the database connection and reports whether Auth and Realtime environment settings are present.
- `GET /api/config` — sends the public Auth and Realtime URLs to the browser; never returns Realtime secrets.
- `GET /api/auth/me` — validates a Neon Auth JWT and returns the matching active portal profile.
- `GET /api/courses` — returns courses scoped to tenant, department, faculty assignment or student enrollment.
- `GET /api/realtime/notifications` — returns a short-lived sealed Realtime query scoped to the authenticated portal user.

## Next milestones

1. Add formal versioned migrations and a secure account provisioning workflow.
2. Build validated APIs for department, class, enrollment, documents and question approval.
3. Add approved document storage, extraction and source/version citations.
4. Add assessment scheduling and server-owned attempt timers.
5. Add a separate isolated execution worker (ephemeral containers or microVMs, strict resource limits and no network). Never run student programs in this web server.
6. Add assessment-policy-aware AI and optional speech services.
7. Add locally generated certificate downloads, live analytics, notifications, automated security/accessibility/performance coverage and application deployment automation.

## Security boundary

The API verifies Neon Auth tokens and applies tenant/role filters. This is an early development foundation, not a production-certified system. Before real student data, add rate limits, staff MFA (Managed Auth does not provide MFA), upload scanning, database row-level tenant policies, retention controls, comprehensive audit coverage and security testing.
