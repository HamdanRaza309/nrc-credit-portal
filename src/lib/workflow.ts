import { daysSince } from '@/lib/format'
import type { ApplicationStatus, CreditApplication, DocumentKey, FirmType, ReviewStage, UserAccount, UserRole, WorkflowEvent } from '@/types/credit'

export interface LevelProfile {
  role: UserRole
  label: string
  shortLabel: string
  levelName: string
}

export const LEVELS: Record<UserRole, LevelProfile> = {
  customer: { role: 'customer', label: 'Customer', shortLabel: 'Customer', levelName: 'Applicant' },
  sales: { role: 'sales', label: 'Sales', shortLabel: 'Sales', levelName: 'Sales review' },
  gm: { role: 'gm', label: 'General Manager', shortLabel: 'GM', levelName: 'GM review' },
  vice_chairman: { role: 'vice_chairman', label: 'Vice Chairman', shortLabel: 'Vice Chairman', levelName: 'Final decision' },
}
export const REVIEW_STAGES: ReviewStage[] = ['sales', 'gm', 'vice_chairman']
export const STATUS_AWAITING: Record<ReviewStage, ApplicationStatus> = {
  sales: 'sales_review', gm: 'gm_review', vice_chairman: 'vc_review',
}
export const STATUS_LABEL: Record<ApplicationStatus, string> = {
  draft: 'Draft', submitted: 'Submitted', sales_review: 'Sales Review', gm_review: 'GM Review',
  vc_review: 'Vice Chairman Review', approved: 'Approved',
  returned_applicant: 'Returned to Applicant', returned_sales: 'Returned to Sales', returned_gm: 'Returned to GM',
}
export const STAGE_TITLE = { sales: 'Sales', gm: 'General Manager', vice_chairman: 'Vice Chairman' }
export const CHECKLIST = ['Business and licence verified', 'Supporting documents reviewed', 'Bank details and requested terms checked']
export function workflowEvent(user: UserAccount, status: ApplicationStatus, at = new Date().toISOString()): WorkflowEvent {
  return { actorId: user.id, role: user.role, status, at }
}

export function coversDivision(user: UserAccount, division: string) {
  return user.divisions === 'all' || user.divisions.includes(division)
}
export function canSee(user: UserAccount, app: CreditApplication) {
  if (user.role === 'customer') return app.submittedById === user.id
  return app.status !== 'draft' && coversDivision(user, app.division)
}
export function canClaim(app: CreditApplication, user: UserAccount) {
  return user.role === 'sales' && coversDivision(user, app.division) && app.status === 'submitted' && !app.assignedSalesId
}
export const RETURN_TO = {
  sales: 'returned_applicant', gm: 'returned_sales', vice_chairman: 'returned_gm',
} as const

export function isReturned(status: ApplicationStatus) {
  return status === 'returned_applicant' || status === 'returned_sales' || status === 'returned_gm'
}

export function deskForStatus(status: ApplicationStatus): ReviewStage | null {
  if (status === 'submitted' || status === 'returned_sales') return 'sales'
  if (status === 'returned_gm') return 'gm'
  return REVIEW_STAGES.find(stage => STATUS_AWAITING[stage] === status) ?? null
}

export function visibleStatus(status: ApplicationStatus, role: UserRole) {
  if (role === 'customer' && (status === 'returned_sales' || status === 'returned_gm')) return 'Under review'
  return STATUS_LABEL[status]
}

export function isWaitingOn(app: CreditApplication, user: UserAccount) {
  if (user.role === 'customer') return app.status === 'returned_applicant' && app.submittedById === user.id
  if (!coversDivision(user, app.division)) return false
  if (canClaim(app, user)) return true
  if (user.role === 'sales') return app.assignedSalesId === user.id && ['sales_review', 'returned_sales'].includes(app.status)
  if (user.role === 'gm') return app.status === 'gm_review' || app.status === 'returned_gm'
  return app.status === 'vc_review'
}
export function scopeLabel(user: UserAccount) {
  if (user.role === 'customer') return 'Your applications'
  return user.divisions === 'all' ? 'Both divisions' : user.divisions.join(', ')
}
export function isInReview(status: ApplicationStatus) {
  return status !== 'draft' && status !== 'approved'
}
export function nextStatus(stage: ReviewStage): ApplicationStatus {
  if (stage === 'sales') return 'gm_review'
  if (stage === 'gm') return 'vc_review'
  return 'approved'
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

export const DIVISIONS = ['National Readymix', 'ESI']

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
  return application.history.at(-1)?.at ?? application.submittedAt
}

export function isOverdue(application: CreditApplication): boolean {
  return isInReview(application.status) && daysSince(waitingSince(application)) > DESK_SLA_DAYS
}
