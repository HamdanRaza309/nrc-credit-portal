import { daysSince } from '@/lib/format'
import type { ApplicationStatus, CreditApplication, DocumentKey, FirmType, ReviewStage, UserAccount, UserRole } from '@/types/credit'

export interface LevelProfile {
  role: UserRole
  label: string
  shortLabel: string
  levelName: string
}

// Titles exactly as printed on the review sheets of form QMS-NRC/CCFAF-F06.
const TITLE_L1 = 'Divisional Manager / Group Credit Controller'
const TITLE_L2 = 'Group CFO'
const TITLE_L3 = 'G.M. - CCD and Legal / Chairman / Vice Chairman'

export const LEVELS: Record<UserRole, LevelProfile> = {
  sales: { role: 'sales', label: 'Sales Staff', shortLabel: 'Sales', levelName: 'Applicant' },
  divisional: { role: 'divisional', label: TITLE_L1, shortLabel: 'Credit Controller', levelName: 'Level 1' },
  cfo: { role: 'cfo', label: TITLE_L2, shortLabel: 'Group CFO', levelName: 'Level 2' },
  chairman: { role: 'chairman', label: TITLE_L3, shortLabel: 'GM / Chairman', levelName: 'Level 3' },
}

export const ROLE_ORDER: UserRole[] = ['sales', 'divisional', 'cfo', 'chairman']

export const REVIEW_STAGES: ReviewStage[] = ['divisional', 'cfo', 'chairman']

/** Which status an application sits in while it waits for each reviewer. */
export const STATUS_AWAITING: Record<ReviewStage, ApplicationStatus> = {
  divisional: 'pending_l1',
  cfo: 'pending_cfo',
  chairman: 'pending_chairman',
}

const NEXT_STATUS_ON_APPROVE: Record<ReviewStage, ApplicationStatus> = {
  divisional: 'pending_cfo',
  cfo: 'pending_chairman',
  chairman: 'approved',
}

export const STATUS_LABEL: Record<ApplicationStatus, string> = {
  pending_l1: 'Pending Level 1',
  pending_cfo: 'Pending Group CFO',
  pending_chairman: 'Pending Chairman',
  approved: 'Approved',
  rejected: 'Rejected',
}

export const STATUS_DESCRIPTION: Record<ApplicationStatus, string> = {
  pending_l1: `Submitted, waiting for the ${TITLE_L1}`,
  pending_cfo: `Level 1 approved, waiting for the ${TITLE_L2}`,
  pending_chairman: `Level 2 approved, waiting for the ${TITLE_L3}`,
  approved: 'Final approved. Credit facility accepted',
  rejected: 'Rejected. The workflow has stopped',
}

export const STAGE_TITLE: Record<ReviewStage, string> = {
  divisional: TITLE_L1,
  cfo: TITLE_L2,
  chairman: TITLE_L3,
}

export const STAGE_SHORT: Record<ReviewStage, string> = {
  divisional: 'Divisional Manager / Group Credit Controller',
  cfo: 'Group CFO',
  chairman: 'G.M. - CCD and Legal / Chairman',
}

export function stageAwaiting(status: ApplicationStatus): ReviewStage | null {
  const match = REVIEW_STAGES.find((stage) => STATUS_AWAITING[stage] === status)
  return match ?? null
}

export function coversDivision(user: UserAccount, division: string): boolean {
  return user.divisions === 'all' || user.divisions.includes(division)
}

/** Sales staff see their own submissions, divisional managers their divisions, everyone else the group. */
export function canSee(user: UserAccount, application: CreditApplication): boolean {
  if (user.role === 'sales') return application.submittedById === user.id
  if (user.role === 'divisional') return coversDivision(user, application.division)
  return true
}

/** True when this person can approve or reject the application right now. */
export function isWaitingOn(application: CreditApplication, user: UserAccount): boolean {
  return user.role !== 'sales' && application.status === STATUS_AWAITING[user.role] && coversDivision(user, application.division)
}

export function scopeLabel(user: UserAccount): string {
  if (user.role === 'sales') return 'Your submissions'
  return user.divisions === 'all' ? 'All divisions' : user.divisions.join(', ')
}

export function isInReview(status: ApplicationStatus): boolean {
  return status === 'pending_l1' || status === 'pending_cfo' || status === 'pending_chairman'
}

export function nextStatus(stage: ReviewStage, decision: 'approved' | 'rejected'): ApplicationStatus {
  return decision === 'rejected' ? 'rejected' : NEXT_STATUS_ON_APPROVE[stage]
}

export const APPROVE_LABEL: Record<ReviewStage, string> = {
  divisional: 'Approve & forward to Group CFO',
  cfo: 'Approve & forward to GM / Chairman',
  chairman: 'Final approve application',
}

export const FIRM_TYPES: { value: FirmType; label: string }[] = [
  { value: 'sole_proprietor', label: 'Sole Proprietor' },
  { value: 'partnership', label: 'Partnership' },
  { value: 'llc', label: 'LLC' },
  { value: 'corporation', label: 'Corporation' },
]

export const FIRM_TYPE_LABEL = Object.fromEntries(FIRM_TYPES.map((t) => [t.value, t.label])) as Record<FirmType, string>

export const DOCUMENTS: { key: DocumentKey; label: string }[] = [
  { key: 'tradeLicense', label: 'Copy of valid Trade License' },
  { key: 'chamberOfCommerce', label: 'Copy of valid Chamber of Commerce' },
  { key: 'vatCertificate', label: 'VAT Certificate' },
  { key: 'bankStatement', label: 'Bank Statement of Account (3 months)' },
  { key: 'ownerPassport', label: 'Copy of valid Passport of General Manager or Owner' },
  { key: 'signatoryPassport', label: 'Copy of valid Passport of cheque signatory' },
  { key: 'securityCheque', label: 'Security Cheque' },
]

export const DIVISIONS = ['Readymix Concrete', 'Concrete Blocks', 'Precast', 'Aggregates & Sand']

export const EMIRATES = ['Dubai', 'Abu Dhabi', 'Sharjah', 'Ajman', 'Umm Al Quwain', 'Ras Al Khaimah', 'Fujairah']

export const PAYMENT_MODES = ['Post-dated cheque', 'Bank transfer', 'Current-dated cheque', 'Letter of credit']

export const UNDERTAKING_CLAUSES = [
  'Payments shall be made by us within the permitted credit period, failing which we accept to pay 12% surcharge for the delayed period.',
  'While settling your invoices on due dates, no deductions shall be made by us, whatsoever, without your written acceptance.',
  'Payments shall be made to you directly without adjustments with any of your Group Companies.',
]

export const UNDERTAKING_INTRO =
  'We believe and assure you that our firm is financially sound enough and able to meet any commitments we have made to pay your invoices according to mutually agreed terms. In this regard, you may check with our Bankers for which we have no objections. We further undertake to abide by the following:'

/** Service level for each desk; past this an application is flagged overdue. */
export const DESK_SLA_DAYS = 3

/** When the application arrived at the desk it is waiting on. */
export function waitingSince(application: CreditApplication): string {
  return application.reviews.at(-1)?.decidedAt ?? application.submittedAt
}

export function isOverdue(application: CreditApplication): boolean {
  return isInReview(application.status) && daysSince(waitingSince(application)) > DESK_SLA_DAYS
}
