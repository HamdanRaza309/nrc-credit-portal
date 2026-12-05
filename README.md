# Ibrahim Lootah Group credit facility portal

National Readymix and ESI share one customer application based on form QMS-NRC/CCFAF-F06. The customer submits to a division, a salesperson claims the file, the General Manager reviews it, and the Vice Chairman approves it or returns it to the divisional GM. Both the applicant and the assigned salesperson can track the outcome.

## Run locally

```sh
npm ci
npm run dev
npm test
npm run lint
npm run build
```

Open the local URL printed by Vite. The portal uses React, TypeScript, Zustand and hash routing. The account guide includes a walkthrough for both divisions. [Demo accounts and workflow](ACCOUNTS.md)

## Demo data and review rules

The browser starts with nine synthetic applications, one per status, shared between two applicants and two divisions. Use one tab and switch demo accounts to move a file between desks. New application resumes the applicant’s current draft. Each saved draft can also be reopened from its own tracking page. Applicants can submit additional applications. The reference reserved for a draft stays with it after submission. Reset demo data restores the samples. The browser migration replaces untouched version 1 samples and retains customer-created applications, edited drafts, and samples advanced through review. Existing references, attachments, and historical actors stay with those records.

Application and supporting-document checks run before submission. The store checks the signed-in identity, division, assignment and stage on each review action. Staff see prior recommendations and verification. Customer tracking, printing and CSV exports omit reviewer identities and internal notes. Approval by the Vice Chairman closes the application. Each reviewer can also choose **Return for revision**. Sales writes an applicant-facing reason. The GM returns work to the assigned salesperson, and the Vice Chairman returns it to the division’s GM, with internal reasons. Recipients see the current reason on their dashboard and can reopen the same reference. An applicant can save corrections and replace documents before resubmitting. Each revised staff recommendation is appended to the review trail.

Version 3 reopens previously rejected applications for GM review. It preserves the recorded decision and adds a separate migration event. Existing approved applications stay final.

## Business confirmation

- The application page headed **Application for Credit Facility** provides the request and items 1–11. The page beginning with UAE subsidiaries provides items 12–13, the declaration, sign-off and seven document categories. The other two pages contain review recommendations.
- The trade-reference column ends at “Period of”. The demo accepts free text and interprets it as the credit period allowed by that supplier. Confirm its meaning and unit.
- Confirm the shared form for ESI and whether the Divisional Manager, Credit Controller, CCD/Legal and Chairman need additional sign-offs. The demo uses one GM per division and one group-wide Vice Chairman.
- Signature strokes and the typed company seal are simulated. The declaration is displayed for acceptance. The portal performs no surcharge calculations or payment enforcement.

## Before accepting real applications

Demo accounts, files and history live in browser storage accessible to the person using the browser. Use dummy files only. Production requires authenticated identities, server-side authorization and customer-specific response fields, atomic claims and decisions with concurrency checks, and durable append-only audit records. Store passports, bank statements and cheques in private encrypted object storage with upload validation, malware scanning, access logging, short-lived access links and agreed retention and deletion rules.

Repository: [HamdanRaza309/nrc-credit-portal](https://github.com/HamdanRaza309/nrc-credit-portal)

## Project credits

The original project credits Aamir K. as author and Claude Opus 5.5 as co-author.
