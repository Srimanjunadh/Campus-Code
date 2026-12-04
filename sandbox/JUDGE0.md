# Running Judge0 for Campus Code

Judge0 is Campus Code's main code runner. It runs every student program in its own isolated
box with CPU, memory and time limits, on a server the institution controls. Campus Code calls
it over HTTP; when it is down or its queue is full, the next runner takes over (Piston if
`PISTON_URL` / `PISTON_BACKUP_URL` are set, then OneCompiler if `ONECOMPILER_API_KEY` is set).

## The server

- **Its own Linux machine or VM**, not the app server, so a lab full of heavy programs cannot
  slow down the portal. Judge0 only supports Linux; Ubuntu 22.04 is the tested choice.
- **Size:** 4 vCPU and 8 GB RAM for up to about 300 students in one slot; 8 vCPU and 16 GB for
  about 500. The 500-student load test peaked at roughly 55 runs at the same moment.
- **Cost:** a VM of that size is roughly ₹4,000 to ₹8,000 a month, less if it is started only for
  lab hours and exam days. Nothing is charged per run.
- **Docker and Docker Compose** installed.
- **cgroup v1.** Judge0 1.13.1's sandbox needs it. On Ubuntu 22.04, add
  `systemd.unified_cgroup_hierarchy=0` to `GRUB_CMDLINE_LINUX` in `/etc/default/grub`, run
  `sudo update-grub` and reboot. (This is also why Judge0 does not work properly under WSL on
  Windows: use a real Linux machine or cloud VM.)

## Install (Judge0 CE v1.13.1, unchanged)

```
wget https://github.com/judge0/judge0/releases/download/v1.13.1/judge0-v1.13.1.zip
unzip judge0-v1.13.1.zip
cd judge0-v1.13.1
```

Edit `judge0.conf`:

| Setting | Value | Why |
| --- | --- | --- |
| `REDIS_PASSWORD`, `POSTGRES_PASSWORD` | two long random strings | Judge0's own database and queue |
| `AUTHN_TOKEN` | a long random string | Only Campus Code can submit code. Put the same value in Campus Code's `JUDGE0_AUTH_TOKEN`. |
| `COUNT` | the number of vCPUs (e.g. `8`) | Programs run at the same time |
| `MAX_QUEUE_SIZE` | `1000` | The default of 100 is too small for a full slot; each test case is one entry |
| `ENABLE_BATCHED_SUBMISSIONS` | `true` (the default) | Campus Code sends a submission's test cases as one batch |
| `MAX_SUBMISSION_BATCH_SIZE` | `20` (the default) | Campus Code sends at most 20 per batch |
| `ENABLE_NETWORK` | `false` (the default) | Student programs cannot reach the network |

Then start it:

```
docker-compose up -d db redis
sleep 10s
docker-compose up -d
sleep 5s
```

Check it answers: `curl -H "X-Auth-Token: <AUTHN_TOKEN>" http://<server>:2358/about`.

**Network:** allow port 2358 only from the Campus Code app server (security group or
firewall). Judge0 must never be open to the internet.

Judge0 sends anonymous usage telemetry by default; `TELEMETRY.md` in the release explains it
and how to turn it off.

## Point Campus Code at it

```
JUDGE0_URL=http://<judge0-server-private-ip>:2358
JUDGE0_AUTH_TOKEN=<the AUTHN_TOKEN above>
```

Optional:

| Variable | Default | Meaning |
| --- | --- | --- |
| `JUDGE0_MAX_CONCURRENT` | `40` | Submissions this app keeps in flight on Judge0 at once; the rest wait in line |
| `JUDGE0_QUEUE_TIMEOUT_MS` | `20000` | How long a submission waits for a place before the backup runner is used |
| `JUDGE0_LANGUAGE_IDS` | CE 1.13.1 ids | e.g. `python=92,cpp=76` if the server has other compiler versions (see `/languages` on the server) |
| `PISTON_URL`, `PISTON_BACKUP_URL` | | Backup runners if Judge0 is down |
| `ONECOMPILER_API_KEY` | | Paid backup, charged per run |

Restart Campus Code. "Ready for lab day?" on each lab now checks that Judge0 answers and has
workers free, and `/api/sandbox/status` (HOD and platform admin) shows its version, queue and
how many submissions this app has in flight.

## No server: hosted Judge0 on RapidAPI

Until a college has its own Judge0 server, Campus Code can use the hosted Judge0 CE that its
makers sell on RapidAPI (https://rapidapi.com/judge0-official/api/judge0-ce). Nothing to install:

1. Subscribe to a Judge0 CE plan on RapidAPI and copy the application key
   (RapidAPI, Judge0 CE, "Authorization" or "Headers" tab, `X-RapidAPI-Key`).
2. On the Campus Code server set `JUDGE0_API_KEY=<that key>`. Leave `JUDGE0_URL` empty: the
   key alone means `https://judge0-ce.p.rapidapi.com`, and the `X-RapidAPI-Host` header follows
   from the address. Never commit the key or paste it into chat.
3. Restart Campus Code. Code runs show `judge0-rapidapi` as the runner, and "Ready for lab day?"
   says whether the hosted Judge0 answers.

What changes for a hosted Judge0, because every call counts against the plan:

| Variable | Default on RapidAPI | Meaning |
| --- | --- | --- |
| `JUDGE0_MAX_CONCURRENT` | `10` | Submissions in flight at once (40 for your own server) |
| `JUDGE0_PAUSE_MS` | `300000` | After RapidAPI answers 429 (plan limit reached), the backup runners take over for this long |

Results are asked for once a second rather than every 0.3 s, and the health check asks only
`/about`, at most every 10 minutes. Each test case is one Judge0 submission, so a run with 6
test cases uses 6 of the plan's daily submissions. Keep `PISTON_URL` / `ONECOMPILER_API_KEY` set
so a used-up plan does not stop a lab. Moving to your own server later is just setting
`JUDGE0_URL` and `JUDGE0_AUTH_TOKEN` (and removing `JUDGE0_API_KEY`).

Using the hosted service is not distributing Judge0, so the licence steps below apply only to a
server you install.

## Licence (GPL-3.0): what to do when installing on a college's cloud

Judge0 is licensed under the GNU General Public License v3.0. Campus Code stays private because
it does not include, link or modify any Judge0 code: Judge0 runs unchanged as a separate program
on its own server, and the two talk over HTTP.

When you install Judge0 for a college (on their cloud or yours), you are distributing it, so:

1. Use the official release unchanged. If you ever change Judge0 itself, those changes must be
   released under GPL-3.0 too.
2. Give the college Judge0's licence and source: keep the release zip (it contains `LICENSE`)
   alongside the installation, and include in the handover documents a line such as:
   *"This system uses Judge0 CE v1.13.1 (https://github.com/judge0/judge0), licensed under
   GPL-3.0. Its complete source code is available at
   https://github.com/judge0/judge0/releases/tag/v1.13.1 or from us on request."*
3. Do not describe Judge0 as your own software in contracts or marketing; "powered by Judge0
   (open source)" is accurate.

This is a practical summary, not legal advice; have a lawyer confirm it before the first sale.
