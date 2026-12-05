# Running SmartCompile on E2E Networks with auto-scaling

One college = one separate setup: its own database, its own scale group, its own load
balancer. Students reach the load balancer; it shares them out over 2 or more copies of the
app; E2E adds copies when the copies are busy and removes them when they are quiet.

```
 students ──► Application Load Balancer (HTTPS) ──► copy 1 ┐
                                                ──► copy 2 ├──► PostgreSQL (one, shared)
                                                ──► copy n ┘
                                         code runs ──► Judge0 on RapidAPI
```

## How the copies stay in step

Each copy keeps the college's data in memory for speed. With `MULTI_INSTANCE=true`
(already set in the Docker image):

- every change is written to PostgreSQL record by record before the person gets an answer,
  and logged in `app_changes`; every copy reads that log about twice a second and applies the
  other copies' changes (`lib/cluster-sync.mjs`);
- the browser keeps a cookie (`cc_seq`) naming the newest change it saved, so if the load
  balancer sends its next click to another copy, that copy catches up first. A student never
  sees their own work disappear, even with plain round-robin balancing;
- timed jobs (the daily data-retention sweep, clearing expired sign-ins, trimming the change
  log, boot-time corrections) run on one copy only: the one holding the lease in `app_leader`.
  If it stops, another copy takes over within 30 seconds;
- sign-ins with a college's SSO or Moodle/Canvas (LTI) are kept in `app_short_lived`, so the
  return trip can land on any copy;
- nothing is stored on a copy's disk: logos, signatures and syllabi are in the database.
  A copy can be thrown away at any time.

Two people changing the very same record in the same instant: the later write wins, as with a
single server.

## What to create on E2E

1. **Database** — a PostgreSQL (version 14 or newer) database, either E2E's managed
   database (DBaaS) or Postgres on its own node. Keep it in the same region and VPC as the
   app nodes. Allow enough connections: copies × `DB_POOL_MAX` + 20. With the default
   `DB_POOL_MAX=10` and at most 6 copies that is 80; Postgres's default limit is 100.
2. **App image** — a node (for example 4 vCPU / 8 GB) with Docker. Build and run the image
   once (steps below) with `--restart always`, check it, then save the node as an image
   ("My Images"). The scale group starts every new copy from this image, so the container
   must start by itself at boot.
3. **Scale group** (Auto Scaling) — from that image. Minimum **2** nodes (so one can fail
   during an exam), maximum as your budget allows (for example 6). Policy: "Elastic Policy",
   add a node when CPU is more than 60, remove one when less than 30 (E2E's defaults). For
   exam days you can add a "Scheduled Policy" that scales up at 8:30 and down at 18:00.
4. **Application Load Balancer** — Frontend: "Both (HTTP and HTTPS)" with "HTTP Redirect"
   ticked and the college's SSL certificate. Backend group: "Backend Type" = "Auto Scale
   Group", the group above, port **3101**. **"Routing Policy": "Round Robin" or "Least
   Connection" — not "Source IP Hash"**: a whole campus usually reaches the internet from one
   address, and Source IP Hash would send every student to the same copy. Tick "Health
   Check": E2E sends `HEAD /`, which SmartCompile answers with 200 only while that copy can
   reach the database and keep in step.
5. **DNS** — point the college's address (for example `code.college.edu`) at the load
   balancer's public IP.

## Build and run the image on the template node

```sh
git clone https://github.com/Srimanjunadh/Campus-Code.git && cd Campus-Code
docker build -t campus-code .
docker run -d --name campus-code --restart always -p 3101:3101 --env-file /etc/campus-code.env campus-code
curl -s localhost:3101/api/health     # {"ok":true,"database":"saving","instance":...}
```

`/etc/campus-code.env` (one per college; the same file on every copy — it is baked into the
saved image, so keep that image private):

| Variable | Value |
|---|---|
| `DATABASE_URL` | `postgres://user:password@db-host:5432/campus` |
| `DATABASE_SSL` | `false` only if the database is on the private network without SSL |
| `DB_POOL_MAX` | `10` (see the connection sum above) |
| `JWT_SECRET` | a long random value, **the same on every copy** (`openssl rand -hex 32`) |
| `LTI_PRIVATE_KEY` | only if the college uses Moodle/Canvas: the same RSA key on every copy |
| `PUBLIC_BASE_URL` | `https://code.college.edu` |
| `JUDGE0_API_KEY` | the RapidAPI key for hosted Judge0 |
| `GROQ_API_KEY` | the AI key |
| `MULTI_INSTANCE` | already `true` in the image |
| `NODE_ENV` | already `production` in the image |

Do not set `ALLOW_DEMO_LOGIN` on a college's real site.

## Things to know

- **First start**: the first copy to start copies the existing data into the new tables
  (`app_records`); the others then load from them. To move an existing Railway/Neon college
  over, point `DATABASE_URL` at that database and start one copy first.
- **Going back** to one server: the copy holding the lease keeps writing the old
  `app_state` snapshot as well, so turning `MULTI_INSTANCE` off still starts from current data.
- **Code runner**: each copy sends at most 10 code runs to Judge0 at once, so 4 copies can
  send 40. Check the RapidAPI plan's limits for exam days.
- **Rate limits** (failed sign-ins, code runs per minute) are counted per copy, so with 3
  copies a person can make up to 3 times the per-copy allowance.
- **Admin "response time" panel** shows the copy that answered, not the whole cluster.
- **Scaling down**: E2E stops a node; the app finishes its requests, writes what is waiting
  and hands the timed jobs over before it exits.

## Checking it on your own computer

```sh
createdb campus_load
node scripts/load-test.mjs --instances 2 --database-url postgres://postgres@localhost:5432/campus_load
```

starts 2 copies sharing that throwaway database behind a round-robin balancer, runs 500
students through exam and lab slots, and checks that both copies show the same data at the end.
