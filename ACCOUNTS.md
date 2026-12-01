# NRC Operations Portal: demo guide and accounts

This is the first module of the National Readymix operations portal. It turns the paper **Application for Credit
Facility** (form QMS-NRC/CCFAF-F06) into an online form with the full management approval chain:
Sales, then Divisional Manager / Credit Controller, then General Manager / Group CFO, then CEO / Chairman / Vice Chairman.

Live link: **https://nrc-credit-portal.vercel.app**

## How to sign in

Every demo account uses the same password: **`Nrc@2026`**

On the sign-in page you can also click any person in the **Demo accounts** list to fill in their details. Once
inside, the account menu (top right) lets you jump straight to another person without signing out, which makes
it easy to walk one application through the whole chain.

## Accounts

### Sales staff (start applications)

| Name | Username | Title | Sees |
| --- | --- | --- | --- |
| Faisal Rahman | `faisal.rahman` | Sales Executive | Only the applications he submitted (Readymix Concrete) |
| Aisha Khan | `aisha.khan` | Senior Sales Executive | Only her applications (Readymix Concrete, Aggregates & Sand) |
| Omar Haddad | `omar.haddad` | Sales Engineer | Only his applications (Concrete Blocks, Precast) |

### Level 1: Divisional Manager & Credit Controller

| Name | Username | Title | Sees and approves |
| --- | --- | --- | --- |
| Suresh Menon | `suresh.menon` | Group Credit Controller | All divisions |
| Mariam Al Ali | `mariam.alali` | Divisional Manager, Readymix | Readymix Concrete, Aggregates & Sand |
| George Thomas | `george.thomas` | Divisional Manager, Blocks & Precast | Concrete Blocks, Precast |

### Level 2: General Manager (CCD & Legal) / Group CFO

| Name | Username | Title | Sees and approves |
| --- | --- | --- | --- |
| Khalid Al Suwaidi | `khalid.alsuwaidi` | GM, CCD & Legal | All divisions |
| Priya Nair | `priya.nair` | Group CFO | All divisions |

### Level 3: CEO / Chairman / Vice Chairman (final sign-off)

| Name | Username | Title | Sees and approves |
| --- | --- | --- | --- |
| Hamad Al Nuaimi | `hamad.alnuaimi` | Chief Executive Officer | All divisions |
| Sultan Al Marzouqi | `sultan.almarzouqi` | Chairman | All divisions |
| Ahmed Al Zaabi | `ahmed.alzaabi` | Vice Chairman | All divisions |

Anyone on a level can act for that level. For example, either the GM or the Group CFO can approve at Level 2.

## What each person sees after signing in

- **Sales staff:** a dashboard of their own applications: how many are with approvers, approved and rejected, where
  each one sits in the chain, their credit requests by month, and how their applications ended. They are the only
  ones who can start a **New application**.
- **Approvers (all three levels):** a dashboard built around their own desk:
  - what is **waiting on them**, oldest first, with anything over 3 days marked **Overdue**
  - their recent decisions
  - the credit sitting at each desk
  - credit requested and approved by month
  - the average days each desk takes, with their own desk highlighted
  - credit requested by division
  - outcomes
  
  Divisional managers only see their own divisions.
- **Everyone:** the full applications list with status filters and search, and the complete application page:
  - an approval progress tracker
  - the whole form as submitted
  - all recommendations so far
  - **Print**

## The approval chain

| Status | Who acts next |
| --- | --- |
| Pending Level 1 | Divisional Manager or Group Credit Controller for that division |
| Pending GM | GM (CCD & Legal) or Group CFO |
| Pending CEO | CEO, Chairman or Vice Chairman |
| Approved | Final. The credit facility is accepted |
| Rejected | Final. Any approver can reject at their stage, with a reason that everyone can read |

Each approver writes their observations and recommends a credit limit, credit period and mode of payment. Their
name and the time are recorded with the decision, and the next level sees the earlier recommendations before deciding.

## Try it in five minutes

1. Sign in as **Faisal Rahman** and press **New application**. Fill in the seven short steps (the form saves as
   you type) and submit.
2. From the account menu, switch to **Mariam Al Ali**. The new application is waiting on her. Open it, write a
   recommendation and press **Approve & forward to GM**.
3. Switch to **Priya Nair** (Group CFO) and approve, then to **Hamad Al Nuaimi** (CEO) and give the final approval.
4. To see a rejection, sign in as **Khalid Al Suwaidi**, open any application waiting on him and press
   **Reject application**.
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
