# NRC Operations Portal: demo guide and accounts

This is the first module of the National Readymix operations portal. It turns the paper **Application for Credit
Facility** (form QMS-NRC/CCFAF-F06) into an online form with the full management approval chain:
Sales Staff, then Divisional Manager / Group Credit Controller, then Group CFO, then G.M. - CCD and Legal /
Chairman / Vice Chairman.

Original project's live demo: **https://nrc-credit-portal.vercel.app**

## How to sign in

Every demo account uses the same password: **`Nrc@2026`**

On the sign-in page you can also click any person in the **Demo accounts** list to fill in their details. Once
inside, the account menu (top right) lets you jump straight to another person without signing out, which makes
it easy to walk one application through the whole chain.

## Accounts

One person per level, with the titles exactly as printed on the form's review sheets.

| Level | Name | Username | Title |
| --- | --- | --- | --- |
| Applicant | Fahad Al Hashmi | `fahad` | Sales Staff |
| Level 1 | Suresh Menon | `suresh` | Divisional Manager / Group Credit Controller |
| Level 2 | Priya Nair | `priya` | Group CFO |
| Level 3 (final) | Khalid Al Suwaidi | `khalid` | G.M. - CCD and Legal / Chairman / Vice Chairman |

## What each person sees after signing in

- **Fahad (Sales Staff):** a dashboard of his own applications:
  - how many are with approvers, approved and rejected
  - where each one sits in the chain
  - his credit requests by month
  - how his applications ended

  He is the only one who can start a **New application**.
- **Suresh, Priya and Khalid (the three approval levels):** a dashboard built around their own desk:
  - what is **waiting on them**, oldest first, with anything over 3 days marked **Overdue**
  - their recent decisions
  - the credit sitting at each desk
  - credit requested and approved by month
  - the average days each desk takes, with their own desk highlighted
  - credit requested by division
  - outcomes
- **Everyone:** the full applications list with status filters and search, and the complete application page:
  - an approval progress tracker
  - the whole form as submitted
  - every recommendation so far
  - **Print**

## The approval chain

The order follows the paper form.

| Status | Who acts next |
| --- | --- |
| Pending Level 1 | Divisional Manager / Group Credit Controller |
| Pending Group CFO | Group CFO |
| Pending Chairman | G.M. - CCD and Legal / Chairman / Vice Chairman (final sign-off) |
| Approved | Final. The credit facility is accepted |
| Rejected | Final. Any approver can reject at their stage, with a reason that everyone can read |

Each approver writes their observations and recommends a credit limit, credit period and mode of payment, just like
the review sheets. Their name and the time are recorded with the decision, and the next level sees the earlier
recommendations before deciding.

## Try it in five minutes

1. Sign in as **Fahad** and press **New application**. Fill in the seven short steps (the form saves as you type)
   and submit.
2. From the account menu (top right), switch to **Suresh**. The new application is waiting on him. Open it, write a
   recommendation and press **Approve & forward to Group CFO**.
3. Switch to **Priya** (Group CFO) and approve, then to **Khalid** (G.M. - CCD and Legal / Chairman) and give the
   final approval.
4. To see a rejection, open any application waiting on Priya or Khalid and press **Reject application**.
5. **Reset demo data** in the side menu brings back the original samples at any time.

## Sample data

The portal starts with 32 sample applications from the last six months, from realistic (but made up) UAE
contractors and traders, in every state. All companies, people, amounts and documents are invented for the demo.

## Added beyond the brief

These are small additions that directly support the credit decision:

- **Credit checks** on every application. The system automatically flags:
  - an expired or soon-to-expire trade license
  - missing documents
  - a company under three years old
  - a large request compared with the company's annual sales
  - missing trade references
- **Overdue flags:** anything waiting at one desk for more than 3 days is marked, so nothing gets stuck.
- **Export to CSV:** download the applications list (with the current filter) as a spreadsheet.
- **Draft autosave:** a half-filled application is saved on the device and restored next time.
- **Drawn signatures:** sign with a mouse or finger for the undertaking, specimen signatures and the sales
  recommendation.
- **Print view:** a clean printout of the full application and its approvals.

## Good to know

- This is a demo. Data is saved in the browser you use, so each person testing on their own computer starts with
  the same sample data. Signing in is for demonstration only; real company sign-in comes with the backend in the
  next phase.
- File uploads record the file name only. Real document storage comes with the backend.
- Coming next in the side menu (HR requests, Procurement, Fleet operations, Plant & batching) shows where the
  portal can grow.
