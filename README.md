# Ibrahim Lootah Group credit facility portal

National Readymix and ESI share one customer application based on form QMS-NRC/CCFAF-F06. The customer submits to a division, a salesperson claims the file, the General Manager reviews it, and the Vice Chairman approves it or returns it to the divisional GM. Both the applicant and the assigned salesperson can track the outcome.

## Run locally

Use Node 22.23 or later. Start the packages in separate terminals from the repository root.

| | Install | Start | Check |
| --- | --- | --- | --- |
| Backend | `npm --prefix backend ci` | `npm --prefix backend run dev` | `npm --prefix backend test`, `npm --prefix backend run lint`, `npm --prefix backend run build` |
| Frontend | `npm --prefix frontend ci` | `npm --prefix frontend run dev` | `npm --prefix frontend run lint`, `npm --prefix frontend run build` |

You can also run `npm ci` and `npm run dev` directly inside either package. Keep both terminals open to see Vite startup and hot-reload logs in the frontend terminal and HTTP request logs in the backend terminal. Press Ctrl+C in either terminal to stop that service. Each has its own package.json, lockfile, dependencies and TypeScript configuration. Open the local URL printed by Vite (normally http://localhost:5173). The frontend proxies /api to http://127.0.0.1:3000. To override the API port, set PORT in backend/.env and set PORTAL_API_ORIGIN to the corresponding loopback origin when launching the frontend. [Demo accounts and workflow](ACCOUNTS.md)

## Repository layout

- `frontend/` contains React, Zustand, assets, Vite, and the browser build in `frontend/dist/`.
- `backend/` contains the API, authentication, workflow, documents, email, tests, and server environment. Its `domain/` directory is a local npm dependency containing only the public credit models, rules and fixtures used by both packages.
- New databases default to `backend/.private/`. Existing root .private databases are recognized. To relocate one, stop the old API and move the whole directory, including SQLite sidecar files, before restarting. Explicit relative DATABASE_PATH settings retain their original repository-root base. Applications, documents and queued messages are in the same database.

## Demo data and review rules

The demo database starts with nine synthetic applications, one per status, shared between two applicants and two divisions. Use one tab and switch demo accounts to move a file between desks. New application resumes the applicant’s current draft. Each saved draft can also be reopened from its own tracking page. Applicants can submit additional applications. The reference reserved for a draft stays with it after submission. Reset demo data restores the samples. The server owns applications, assignments, document bytes and history. Zustand holds the signed-in account’s latest server response. The original browser storage is left intact. Its identities and decisions are never imported as trusted records.


Application and supporting-document checks run before submission. The server checks the signed-in identity, division, assignment and stage on each review action. Staff see prior recommendations and verification. Customer tracking, printing and CSV exports omit reviewer identities and internal notes. Approval by the Vice Chairman closes the application. Each reviewer can also choose **Return for revision**. Sales writes an applicant-facing reason. The GM returns work to the assigned salesperson, and the Vice Chairman returns it to the division’s GM, with internal reasons. Recipients see the current reason on their dashboard and can reopen the same reference. An applicant can save corrections and replace documents before resubmitting. Each revised staff recommendation is appended to the review trail.

## Submission email setup

Local development and CI use the capture adapter. No SMTP account is needed. Each successful submission creates an applicant confirmation and a separate Sales notification. Unassigned applications go to the division intake inbox. Applicant resubmissions go to the assigned salesperson. Sales forwards notify the division GM. GM forwards notify the Vice Chairman. Returns notify the person responsible for corrections, and final approval notifies the applicant and assigned salesperson. Opening a record or claiming it sends no additional email. Tracking URLs open the existing sign-in-protected application detail screen. Only the provisioned account mailbox is used for applicant or assigned Sales mail. Changing the business contact on the form cannot redirect messages.

Copy `backend/.env.example` to `backend/.env`, or inject these variables as server process secrets. Restrict permissions on that file. The browser needs none of them.

| Variable | Configuration |
| --- | --- |
| EMAIL_TRANSPORT | `capture` for development and CI, `gmail` for delivery |
| APP_BASE_URL | Public HTTPS origin used in tracking links and secure cookies. Local HTTP is accepted on localhost or 127.0.0.1. |
| EMAIL_RECIPIENT_OVERRIDE | Set an inbox for a single-inbox test: every role goes there, including queued retries. With Gmail this permits local demo accounts. Switch back to capture before disabling the override for demo use. |
| EMAIL_FROM_NAME | Optional sender display name |
| EMAIL_FROM | Dedicated sending address or an authorized Gmail send-as alias |
| NRC_INTAKE_EMAIL / ESI_INTAKE_EMAIL | Separate operational routing settings for the two unassigned Sales queues |
| GMAIL_SMTP_USER | Dedicated sending Google account's full email address |
| GMAIL_APP_PASSWORD | Google App Password for that account, stored as a secret |
| GMAIL_SMTP_PORT | 465 for implicit TLS or 587 for required STARTTLS |
| DATABASE_PATH | Persistent SQLite path on a private volume. Defaults are backend/.private/demo.sqlite and backend/.private/portal.sqlite. |
| DEMO_MODE / PORT | Set DEMO_MODE=false for private capture. Gmail with ordinary recipient routing disables demo authentication. Built server listens on loopback port 3000 by default. |

Enable two-step verification on the dedicated Google account, then generate an App Password if the organization's policy allows it. Rotate the secret when revoked or the account password changes. Where App Passwords are disabled, use an approved alternative provider or OAuth adapter. [Google App Passwords](https://support.google.com/accounts/answer/185833)

Build the frontend, serve frontend/dist as static files, and proxy /api to the backend on the same HTTPS origin. Run `npm start` in backend/. For a local build preview, use `npm run preview` in frontend/ with the API running. Install runtime TypeScript tooling with dependencies. Use one persistent SQLite volume and the same configuration for provisioning and serving. Private mode starts empty. Provision each participating roster ID after independently verifying the account holder controls the email address. Run `npm run provision < /secure/path/account.json` using a permissions-restricted temporary input outside the repository. The input object has fields `id`, `verifiedEmail`, and `password` (12–256 characters). Reprovisioning rotates credentials and invalidates active sessions. Private mode uses hashed passwords and expiring HttpOnly session cookies. A separate real identity directory and self-service verification are future work.

### Delivery operations

A SQLite transaction commits the application and its notification jobs together. An asynchronous worker leases due jobs and tracks each recipient independently. It retries after 30, 60, 120 and 240 seconds, then marks a fifth failed attempt for follow-up. The application remains submitted during outages. The unique event, message purpose and recipient identify each job. An applicant revision creates a distinct event. SMTP acceptance records the provider handoff. If the worker crashes after that handoff and before recording acceptance, a retry can deliver a duplicate with the same Message-ID.

Inspect jobs on the server with the SQLite CLI against the configured database:

```sql
SELECT id,event,kind,recipient,transport,status,attempts,last_error FROM mail_jobs ORDER BY id DESC;
SELECT message FROM mail_jobs WHERE transport='capture' ORDER BY id DESC LIMIT 2;
```

Investigate failed jobs and sender quotas before retrying. After resolving the cause, reset a specific failed row with a bound job ID: `UPDATE mail_jobs SET status='retry',attempts=0,due=0 WHERE id=? AND status='failed'`. Restrict operational access to the database. A capture delivery never connects to Gmail.

To switch providers, implement the typed `EmailTransport.send(message)` contract in `backend/src/email`, register its configuration in `backend/src/config.ts` and factory in `transports.ts`, and select it with EMAIL_TRANSPORT. All transactional templates live in `backend/src/email/templates/`: edit an individual role/event entry in `registry.ts`, or update the shared branded layout in `render.ts`. The registry keeps each subject, preview, heading, body and button label together, and the renderer produces both HTML and plain text. Keep routing, the outbox worker and the Gmail adapter separate from templates. Drain the old provider before switching, or stop workers and deliberately reassign pending/retry rows to the new provider after checking acceptance. Keep capture jobs isolated.

### Designated inbox smoke test

1. On staging, configure Gmail, HTTPS and two intake aliases delivering to a designated test inbox. Provision an applicant and a salesperson for each division using verified test aliases. Use dummy documents only.
2. Submit once per division. Confirm two distinct messages per event, the correct intake alias, submission wording and matching reference. Open a tracking link signed out, sign in as the applicant, and confirm the application opens. Another applicant should have no access.
3. Claim and return one application as Sales. Correct it and resubmit as the applicant. Confirm the new confirmation says “resubmitted” and the Sales copy reaches the assigned test alias. Compare inbox messages with accepted outbox rows.

Google lists a daily sending limit of 2,000 messages for paid Workspace users and 500 for trial accounts, measured over a rolling 24 hours. Personal Gmail may restrict sending after 500 messages per day. Recipient limits and other account activity also count. Each first submission or applicant resubmission consumes two messages, so allow headroom for retries and other mail. Sending can be suspended for up to 24 hours. [Workspace limits](https://support.google.com/a/answer/166852) · [Personal Gmail limits](https://support.google.com/mail/answer/22839)

## Business confirmation

- The application page headed **Application for Credit Facility** provides the request and items 1–11. The page beginning with UAE subsidiaries provides items 12–13, the declaration, sign-off and seven document categories. The other two pages contain review recommendations.
- The trade-reference column ends at “Period of”. The demo accepts free text and interprets it as the credit period allowed by that supplier. Confirm its meaning and unit.
- Confirm the shared form for ESI and whether the Divisional Manager, Credit Controller, CCD/Legal and Chairman need additional sign-offs. The demo uses one GM per division and one group-wide Vice Chairman.
- Signature strokes and the typed company seal are simulated. The declaration is displayed for acceptance. The portal performs no surcharge calculations or payment enforcement.

## Before accepting real applications

Use synthetic files for this rollout. SQLite persists the decision trail and attachment bytes on the server. Before accepting actual passports, bank statements or cheques, configure encryption and tested backups, private document storage with malware screening, access auditing and retention, and tamper-evident decision history. Confirm staff identity provisioning, division assignments and mailbox verification with the business.

Repository: [HamdanRaza309/nrc-credit-portal](https://github.com/HamdanRaza309/nrc-credit-portal)

## Project credits

The original project credits Aamir K. as author and Claude Opus 5.5 as co-author.

## Managing demo accounts

Edit the typed roster in `backend/src/roster.ts` and run `npm --prefix backend run sync-accounts`, or restart the backend. Stable IDs preserve assignments and history. The eleven demo accounts may share one notification email while retaining distinct username logins. Role and division changes affecting assigned applications stop synchronization with an error. Intake mailboxes remain in `backend/.env`. Frontend profiles come from `/api/state`. Real passwords and Gmail secrets remain in backend/.env.

The current Gmail smoke returned SMTP 535 authentication failure. Gmail accepted no test messages. Replace the App Password in backend/.env before repeating a live test.
