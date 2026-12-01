# NRC Operations Portal (MVP)

Operations portal for National Readymix Concrete Co. L.L.C (Ibrahim Lootah Group of Companies).
This first module digitises the **Application for Credit Facility** (form `QMS-NRC/CCFAF-F06`) and its
three-level management approval.

Repository: [HamdanRaza309/nrc-credit-portal](https://github.com/HamdanRaza309/nrc-credit-portal)

Original project's live demo: https://nrc-credit-portal.vercel.app

## Project credits

This snapshot derives from [aamir-067/nrc-credit-portal at 498bd77](https://github.com/aamir-067/nrc-credit-portal/tree/498bd775777d711e91fe96551c41d0ddcccc73b4).
The upstream commits credit Aamir K. as author and Claude Opus 5.5 as co-author.

## Trying the demo

See [ACCOUNTS.md](ACCOUNTS.md) for every demo account (password `Nrc@2026`), what each person sees, and a
five-minute walkthrough. Data is saved in the browser; **Reset demo data** in the menu restores the samples.

## Approval workflow

| Status | Waiting on |
| --- | --- |
| Pending Level 1 | Divisional Manager / Group Credit Controller |
| Pending Group CFO | Group CFO |
| Pending Chairman | G.M. - CCD and Legal / Chairman / Vice Chairman |
| Approved | Final. Credit facility accepted |
| Rejected | Final. Any approver can reject at their stage; the reason is logged |

The rules live in `src/lib/workflow.ts`.

## Development

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```

Stack: React 19, TypeScript, Vite, Tailwind CSS 4, Zustand (persisted to localStorage), Motion, Lucide icons, Sonner.

## Structure

```
src/
  types/credit.ts          CreditApplication, ApprovalStageData, UserRole
  lib/workflow.ts          roles, statuses, stage transitions, form constants
  store/useCreditStore.ts  in-memory store persisted to localStorage
  data/seed.ts             32 sample applications (demo only)
  data/users.ts            4 demo accounts, one per level
  components/              shell, account menu, UI primitives
  features/dashboard       overview: KPIs, approval chain, queue
  features/applications    list, detail, approval tracker, review panel
  features/new-application multi-step application form
```

## Phase 2: real backend

Components read and write only through `useCreditStore`. To move to a REST or GraphQL API, replace the store
actions (`submitApplication`, `recordDecision`, `resetDemo`) with API calls and load `applications` from the
server. Replace the demo accounts in `src/data/users.ts` and the `login` action with real sign-in.

## Sample content to replace before launch

All companies, people, amounts and file names in `src/data/seed.ts`, and the accounts in `src/data/users.ts`,
are made up for the demo.
