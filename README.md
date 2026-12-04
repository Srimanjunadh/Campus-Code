# CampusCode University Portal

A multi-tenant coding learning and assessment portal for universities: students practise and sit
assessments, faculty set and mark them, heads of department see their department, and a platform
administrator sees the campuses.

Node.js 22, a single-file HTTP server (`server.mjs`), a browser bundle built with esbuild, and
PostgreSQL for persistence.

> **This README was wrong for a long time.** It described Neon Managed Auth, Neon Realtime and a
> `NEON_REALTIME_SECRET`, none of which this application uses, and listed as "future milestones"
> several things that were already built. If something below does not match the code, the code is
> right and this file is the thing to fix.

## How it is put together

The authoritative copy of the data is an in-memory store (`dbStore`), written through to
PostgreSQL on every change. Two persistence paths run side by side:

- `lib/state-store.mjs` saves the whole store as one JSON document in `app_state`.
- `lib/collection-store.mjs` and `lib/collections.mjs` write each collection to its own table,
  with real columns for the fields that are queried and the whole record in a `data jsonb`
  column. Adding a field therefore needs no schema change.

Both batch their writes, coalescing a burst into one save but never deferring a save
indefinitely — a steady stream of writes used to postpone the save for as long as it continued,
so the busiest period was the one during which nothing was persisted.

Non-`GET` requests trigger the save from the dispatcher, so a route handler must not call a save
function itself.

## What is built

- Student, faculty, head of department and platform administrator portals.
- Email/roll-number sign-in with bcrypt password hashes and JWTs (`jose`), rate limited per
  address and per identifier.
- Courses, classes, departments, tenants, explicit per-course enrolment, labs and experiments.
- Assessments and assignments with server-owned timers, proctored exam mode, submissions and
  marking.
- Code execution on the institution's own Judge0 server (see `sandbox/JUDGE0.md`), with
  Piston and OneCompiler as automatic fallbacks.
  Student code is never run in this process unless `ALLOW_LOCAL_CODE_EXECUTION=true` outside
  production, which exists for local debugging and should stay off.
- An AI tutor via Groq. When the model is unreachable the route returns 503: it does not
  substitute a canned reply, because a canned reply reads as a review of code nothing looked at.
- Certificates, issued per course from the holder's graded work, with a public verification page
  at `/verify/:id` that takes no session.
- Contests, practice, placement preparation, guardian links, viva scheduling, LTI and SSO.
- Department reports and platform metrics, with CSV export.
- Offline submission queueing and a service worker.
- An audit log of privileged actions.

### Figures on screen

Every figure a screen shows is either measured from the records or shown as absent. This is worth
stating because it was not true until recently: dashboards carried stored numbers nothing kept
up to date, counts derived from a row's position in a list, and percentages with no data behind
them at all. If you add a figure, measure it, and where it cannot be measured render it as
unknown rather than as a number. The shared rules live in `lib/grading-scale.mjs`,
`lib/enrolment.mjs`, `lib/student-progress.mjs` and `lib/people.mjs` — use them rather than
writing a second pass mark or a second definition of "active".

## Run locally

Requirements: Node.js 22+ and a PostgreSQL database.

```
npm install
npm run build          # builds public/app.bundle.js from public/app.js
npm start              # http://127.0.0.1:3101
```

`npm run dev` restarts on change. The bundle is not rebuilt automatically, so run `npm run build`
after editing `public/app.js`.

### Configuration

`.env.local` is gitignored and holds the secrets. Nothing in it belongs in a commit.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string. Without it the app runs in memory and **nothing is saved**. |
| `JWT_SECRET` | Signing key for session tokens. Generated per process if unset, which invalidates every session on restart. |
| `PORT`, `HOST` | Defaults are 3101 and 127.0.0.1. |
| `PUBLIC_BASE_URL` | Used in certificate verification links. |
| `JUDGE0_URL`, `JUDGE0_AUTH_TOKEN` | The main code runner, a self-hosted Judge0 (`sandbox/JUDGE0.md`). |
| `JUDGE0_API_KEY` | Instead of a server of your own: the hosted Judge0 CE on RapidAPI. The key alone is enough (`sandbox/JUDGE0.md`, "No server: hosted Judge0 on RapidAPI"). |
| `PISTON_URL`, `PISTON_BACKUP_URL`, `ONECOMPILER_API_KEY` | Fallback code runners, tried in that order. |
| `GROQ_API_KEY` | All AI features (Groq). |
| `GROQ_MODEL`, `GROQ_FAST_MODEL`, `GROQ_VISION_MODEL` | Optional model overrides. Defaults: `openai/gpt-oss-120b` (main work), `openai/gpt-oss-20b` (student hints), `qwen/qwen3.8-27b` (scanned-page OCR). See `lib/ai-models.mjs`. |
| `OCR_API_KEY`, `SARVAM_API_KEY` | Document extraction and speech. |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID` | Guardian notifications. |
| `LTI_PRIVATE_KEY` | LTI 1.3 signing key. |
| `ALLOW_DEMO_LOGIN` | **Development only.** Lets `1122` and `CampusCode2026!` sign in to *any* account. Ignored when `NODE_ENV=production`, but never set it anywhere real. |
| `ALLOW_LOCAL_CODE_EXECUTION` | **Development only.** Runs student code in this process. Ignored in production. |

### Schema

`npm run db:migrate` applies the schema and `npm run db:seed` seeds demonstration data. Both
write to whatever `DATABASE_URL` points at, so neither should be run against a populated or
shared database without checking first.

## Tests

```
npm test          # the unit and rule suites
```

Around 600 tests over the shared rule modules. Individual suites have their own scripts
(`npm run test:security`, `npm run test:exam`, and so on).

`scripts/test-all.mjs`, `scripts/test-student-flow.mjs` and `scripts/test-faculty-flow.mjs` are
separate: they drive a running server over HTTP and reach external services, so they are not part
of `npm test`.

Two habits worth keeping. First, after a suite passes, break each rule it covers and check a test
fails — a rule nothing objects to is a rule nothing tests. Several tests here looked thorough and
verified nothing until a mutation run showed it, and the ones that have been through that say so
in a comment. Second, a test whose fixture differs on two axes at once cannot tell you which
check is load-bearing.

## Security boundary

This is a development system and has not been through a security review.

What is in place: bcrypt password hashing, JWT sessions, per-address and per-identifier rate
limits on sign-in and password changes, tenant and role scoping on every route, an audit log,
code execution outside this process, and temporary passwords from the cryptographic generator
that carry nothing from the account they belong to.

What is not, and is needed before real student data:

- Staff MFA.
- Row-level tenant policies in the database. Tenant scoping is enforced in the application only,
  so a bug in a route is a cross-tenant disclosure.
- Upload scanning.
- A horizontally scalable design. One process owns the authoritative store, so a second instance
  would diverge from the first. The rate limiter is per process and resets on restart.
- Retention and deletion controls.
- Secret rotation. Treat any key that has appeared in a screenshot, a log or a chat as burned.
- Test coverage of `public/app.js`. The server and the rule modules are well covered; the
  rendering code is almost entirely untested, and that is where the last several defects were
  found — including certificates minted in the browser and a cohort's credentials sent to it.
