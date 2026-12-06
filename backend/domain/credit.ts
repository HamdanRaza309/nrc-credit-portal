export type UserRole = 'customer' | 'sales' | 'gm' | 'vice_chairman'

export type ReviewStage = Exclude<UserRole, 'customer'>

export type ApplicationStatus = 'draft' | 'submitted' | 'sales_review' | 'gm_review' | 'vc_review' | 'approved' | 'returned_applicant' | 'returned_sales' | 'returned_gm'

export type FirmType = 'sole_proprietor' | 'partnership' | 'llc' | 'corporation'

export type DocumentKey =
  | 'tradeLicense'
  | 'chamberOfCommerce'
  | 'vatCertificate'
  | 'bankStatement'
  | 'ownerPassport'
  | 'signatoryPassport'
  | 'securityCheque'

export interface Partner {
  id: string
  name: string
  nationality: string
  position: string
}

export interface BankAccount {
  id: string
  bankName: string
  branch: string
  accountNo: string
}

export interface TradeReference {
  id: string
  supplier: string
  tel: string
  fax: string
  creditLimit: string
  creditPeriod: string
}

export interface Signatory {
  id: string
  name: string
  position: string
  chequeOrLpo: string
  specimen: string
}

export interface Affiliate {
  id: string
  name: string
  businessType: string
  poBox: string
  tel: string
  fax: string
}

export interface AttachedDocument {
  contentUrl: string
  fileName: string
  sizeKb: number
}

export interface CompanyProfile {
  businessName: string
  natureOfBusiness: string
  poBox: string
  emirate: string
  address: string
  tel: string
  fax: string
  email: string
  firmType: FirmType
  establishedYear: string
  estimatedAnnualSales: string
  tradeLicenseNo: string
  tradeLicenseExpiry: string
  sponsorName: string
  sponsorAddress: string
}

export interface Undertaking {
  paymentTerms: string
  seal: string
  agreed: boolean
  signerName: string
  signerTitle: string
  signerCompany: string
  signature: string
}

export interface CreditApplicationForm {
  applicationDate: string
  amountRequested: number
  division: string
  company: CompanyProfile
  partners: Partner[]
  banks: BankAccount[]
  tradeReferences: TradeReference[]
  signatories: Signatory[]
  affiliates: Affiliate[]
  undertaking: Undertaking
  documents: Partial<Record<DocumentKey, AttachedDocument>>
  formKey: string
  ownerId: string
}

export interface UserAccount {
  id: string
  username: string
  /** Demo only. Real auth replaces this in Phase 2. */
  password: string
  name: string
  title: string
  email: string
  role: UserRole
  /** Divisions this person covers; 'all' for group-wide roles. */
  divisions: string[] | 'all'
}

export interface ApprovalStageData {
  verification: string[]
  customerMessage: string
  stage: ReviewStage
  reviewerId: string
  decision: 'approved' | 'rejected'
  observations: string
  recommendedLimit: number | null
  creditPeriod: string
  modeOfPayment: string
  reviewerName: string
  reviewerTitle: string
  decidedAt: string
}

export interface CreditApplication extends CreditApplicationForm {
  id: string
  status: ApplicationStatus
  revisionDraft?: CreditApplicationForm
  assignedSalesId: string | null
  history: WorkflowEvent[]
  submittedAt: string
  submittedById: string
  submittedBy: string
  reviews: ApprovalStageData[]
}

export interface WorkflowEvent {
  action?: 'returned' | 'resubmitted' | 'reopened'
  reason?: string
  actorId: string
  role: UserRole | 'system'
  at: string
  status: ApplicationStatus | 'rejected'
}
