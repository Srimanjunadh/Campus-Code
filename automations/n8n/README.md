# Campus Code n8n workflows

Six importable workflows that connect n8n to the Campus Code API. Import each JSON file in n8n (Workflows > Import from file), add the credentials below, then activate it.

| File | Trigger | What it does | Campus Code routes |
| --- | --- | --- | --- |
| `01-error-alerts.json` | Any workflow fails | Sends the failed workflow, node and error to Telegram and email | none |
| `02-health-monitor.json` | Every 5 minutes | Alerts on Telegram when `/api/health` fails or is not `ok` | `GET /api/health` |
| `03-weekly-platform-report.json` | Mondays 8 AM | Emails the platform CSV report as an attachment | `POST /api/auth/login`, `GET /api/reports/export/csv` |
| `04-security-alert-digest.json` | Hourly | Sends the last hour's blocked logins, failed access and exam activity events to Telegram | `POST /api/auth/login`, `GET /api/audit-logs` |
| `05-pending-questions-reminder.json` | Weekdays 9 AM | Emails faculty a count, by topic, of AI-drafted questions waiting for approval | `POST /api/auth/login`, `GET /api/questions` |
| `06-student-csv-import.json` | n8n form | Upload a CSV of students and import them into a university | `POST /api/auth/login`, `POST /api/users/import-csv` |

All times use the Asia/Kolkata time zone (set in each workflow's settings).

## Setup

1. **Environment variables** on the n8n server:
   - `CAMPUS_BASE_URL`, for example `https://campus.example.edu` (no trailing slash)
   - `CAMPUS_AUTOMATION_EMAIL`, `CAMPUS_AUTOMATION_PASSWORD`: a dedicated Campus Code account. Workflows 03, 04 and 06 call super-admin routes, so this must be a super admin until Campus Code has a narrower automation role.
   - `TELEGRAM_CHAT_ID`, `ALERT_EMAIL`, `ALERT_FROM_EMAIL`
   - n8n 1.x and later block `$env` in nodes when `N8N_BLOCK_ENV_ACCESS_IN_NODE=true`. Set it to `false`, or replace the `$env` expressions with n8n Variables (`$vars`).
2. **Credentials** in n8n: a Telegram bot ("Campus Code Telegram bot") and SMTP ("Campus Code SMTP"). Open each Telegram and Email node and select them.
3. **Error workflow**: import `01-error-alerts.json` first, then in each other workflow's Settings choose it as the Error workflow.

## Notes

- Campus Code still keeps most data in memory, so reports and logs reset when its server restarts. These workflows will give fuller results once data moves to PostgreSQL.
- Campus Code rate-limits sign-ins (10 a minute per IP). Each run signs in once, so the schedules above stay well inside that.
- The API calls and code steps were dry-run against a local Campus Code server on 1 Dec 2026. The workflows have not yet been run inside n8n itself.
- Reference templates from the n8n-workflows repo are in `../n8n-templates/` for patterns only.
