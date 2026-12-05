# SmartCompile n8n workflows

Eleven importable workflows that connect n8n to the SmartCompile API. Import each JSON file in n8n (Workflows > Import from file), add the credentials below, then activate it.

| File | Trigger | What it does | SmartCompile routes |
| --- | --- | --- | --- |
| `01-error-alerts.json` | Any workflow fails | Sends the failed workflow, node and error to Telegram and email | none |
| `02-health-monitor.json` | Every 5 minutes | Alerts by email and Telegram when `/api/health` fails or does not answer `ok: true` (or `status: "ok"`) | `GET /api/health` |
| `03-weekly-platform-report.json` | Mondays 8 AM | Emails the platform CSV report as an attachment | `POST /api/auth/login`, `GET /api/reports/export/csv` |
| `04-security-alert-digest.json` | Hourly | Sends the last hour's blocked logins, failed access and exam activity events to Telegram | `POST /api/auth/login`, `GET /api/audit-logs` |
| `05-pending-questions-reminder.json` | Weekdays 9 AM | Emails faculty a count, by topic, of questions waiting for approval | `POST /api/auth/login`, `GET /api/questions` |
| `06-student-csv-import.json` | n8n form | Upload a CSV of students and import them into a university | `POST /api/auth/login`, `POST /api/users/import-csv` |
| `07-at-risk-student-alerts.json` | Mondays 8 AM | E-mails each department the students who have gone quiet or are falling behind, with the figures behind each one | `POST /api/auth/login`, `GET /api/engagement/at-risk` |
| `08-build-lab-test-cases.json` | Every 15 minutes | Has the AI build the hidden answer key and test cases for newly confirmed syllabus experiments (up to 5 per run), and sends faculty one kind note when the AI's three answer programs disagree | `POST /api/auth/login`, `GET /api/automation/answer-keys/pending`, `POST /api/faculty/experiments/:id/answer-key/generate` |
| `09-weekly-lab-insights.json` | Every Monday, 8 AM | Writes a short, kind lab report for each faculty member (their labs), each HOD (the department) and management (the college), with AI recommendations, and emails it | `POST /api/auth/login`, `POST /api/automation/lab-insights/weekly` |
| `10-weekly-challenges.json` | Every Monday, 7 AM | Creates this week's coding challenge for every lab that has had a lab session, in the slot faculty chose, and has the AI write its Easy (lab-exercise style), Intermediate (HackerRank, HackerEarth, LeetCode style) and Expert (placement written-test style) problems with hidden test cases | `POST /api/auth/login`, `POST /api/automation/challenges/weekly` |
| `11-challenge-reminders.json` | Every day, 6 PM | Emails each student a friendly reminder when their lab's weekly challenge starts within the next day | `POST /api/auth/login`, `GET /api/automation/challenges/reminders` |

All times use the Asia/Kolkata time zone (set in each workflow's settings).

## Setup

1. **Credentials first.** Every notification node names a credential by a fixed id, so the
   credentials have to exist before the workflows are imported, or n8n refuses to start a
   run with "uses invalid credential". Copy `../credentials.example.json`, fill in your own
   SMTP details and Telegram bot token, keep the two `id` values exactly as they are, and
   import it:

   ```
   n8n import:credentials --input=credentials.json
   ```

   Then import the workflows (each file carries a stable id, so re-importing updates the
   workflow in place instead of creating a second copy):

   ```
   n8n import:workflow --separate --input=./automations/n8n
   ```

2. **Environment variables** on the n8n server:
   - `CAMPUS_BASE_URL`, for example `https://campus.example.edu` (no trailing slash)
   - `CAMPUS_AUTOMATION_EMAIL`, `CAMPUS_AUTOMATION_PASSWORD`: a dedicated SmartCompile account. Workflows 03, 04 and 06 call super-admin routes, so this must be a super admin until SmartCompile has a narrower automation role.
   - `TELEGRAM_CHAT_ID`, `ALERT_EMAIL`, `ALERT_FROM_EMAIL`
   - n8n 1.x and later block `$env` in nodes when `N8N_BLOCK_ENV_ACCESS_IN_NODE=true`. Set it to `false`, or replace the `$env` expressions with n8n Variables (`$vars`).
3. **Error workflow**: import `01-error-alerts.json` first, then in each other workflow's Settings choose it as the Error workflow.

## Notes

- SmartCompile now keeps its data in PostgreSQL across 16 tables, so reports and audit logs survive a restart.
- SmartCompile rate-limits sign-ins (10 a minute per IP). Each run signs in once, so the schedules above stay well inside that.
- **Every workflow has been run in a real n8n instance** (n8n 2.35.7, local, 2 Dec 2026)
  against a running SmartCompile server. What that found and fixed:
  - All six shared one tag name, and `n8n import:workflow` cannot create the same tag twice,
    so the import failed outright. The tag is gone; apply one in the editor if you want it.
  - The credential references carried `"id": ""`, which n8n treats as an invalid credential
    and refuses to run, so no workflow could start. They now name the fixed ids in
    `../credentials.example.json`.
  - None of the files had a workflow id, so every import created another copy.
  - The form trigger had no path, so its upload form had no address even when the workflow
    was active. It is now at `/form/campus-code-student-import`.
  - A failing notification node aborted the whole run, so a missing Telegram token also
    suppressed the e-mail. Notification nodes now continue on error, and the other channel
    still goes out.
  - Scheduled and error-triggered workflows cannot be started by hand, so each one also has
    a "Run on demand" entry point for testing. The schedule still drives it in production.
- Verified in that run: the health monitor reads `/api/health` and decides correctly; the
  weekly report signs in, downloads the real 343-byte CSV and delivers it as an attachment;
  the security digest picked up a failed sign-in and built its summary; the error alert
  delivers by e-mail with the Telegram channel broken; the CSV import form uploads, parses,
  signs in and creates the account; and the at-risk alert groups students by department
  and delivers the list.
- Not verified, because they need your own secrets: the Telegram sends (a bot token) and
  delivery to a real mailbox (the runs above used a local SMTP sink).
- The pending-approvals reminder was first written up here as unable to fire, on the
  grounds that SmartCompile had no approval status on a question. That was wrong: a question
  written by faculty is created PENDING and there is an approve route already. It found
  nothing only because every seeded question is already APPROVED. Verified since by writing
  one as faculty and running the workflow, which emailed `1 SmartCompile question is waiting
  for approval`, grouped by topic.
- Reference templates from the n8n-workflows repo are in `../n8n-templates/` for patterns only.
