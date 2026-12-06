import { DIVISIONS, DOCUMENTS } from './workflow.ts'
import { todayIso } from './format.ts'
import type { CreditApplicationForm } from './credit.ts'
import { isBlankRow } from './emptyForm'

export type FormErrors = Record<string, string>

export type StepKey = 'request' | 'company' | 'people' | 'references' | 'terms' | 'review'

export const STEPS: { key: StepKey; title: string; description: string }[] = [
  { key: 'request', title: 'Request', description: 'How much credit the customer is asking for, and from which division.' },
  { key: 'company', title: 'Company profile', description: "The customer's business details, as on their trade license." },
  { key: 'people', title: 'Partners and banks', description: 'Who owns or runs the business, and where they bank.' },
  { key: 'references', title: 'References and signatories', description: 'Other suppliers who give them credit, who signs for them, and related companies.' },
  { key: 'terms', title: 'Terms and documents', description: 'The payment terms the customer agrees to, and the documents they hand over.' },
  { key: 'review', title: 'Review and submit', description: 'Check everything once before it goes to the division’s Sales queue.' },
]

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

const required = (errors: FormErrors, key: string, value: string, message: string) => {
  if (!value.trim()) errors[key] = message
}

function validateRequest(form: CreditApplicationForm, errors: FormErrors) {
  if (!Number.isFinite(form.amountRequested) || form.amountRequested <= 0) errors.amountRequested = 'Enter the credit amount the customer is asking for.'
  if (!DIVISIONS.includes(form.division)) errors.division = 'Choose a division.'
  if (!/^\d{4}-\d{2}-\d{2}$/.test(form.applicationDate) || !Number.isFinite(Date.parse(form.applicationDate)))
    errors.applicationDate = 'Enter a valid application date.'
}

function validateCompany(form: CreditApplicationForm, errors: FormErrors) {
  const { company } = form
  required(errors, 'company.businessName', company.businessName, 'Enter the business name.')
  required(errors, 'company.natureOfBusiness', company.natureOfBusiness, 'Describe what the business does.')
  required(errors, 'company.emirate', company.emirate, 'Choose the emirate.')
  required(errors, 'company.tel', company.tel, 'Enter a telephone number.')
  if (!company.email.trim()) errors['company.email'] = 'Enter an email address.'
  else if (!EMAIL_PATTERN.test(company.email.trim())) errors['company.email'] = 'This email address does not look right.'
  required(errors, 'company.tradeLicenseNo', company.tradeLicenseNo, 'Enter the trade license number.')
  if (!company.tradeLicenseExpiry) errors['company.tradeLicenseExpiry'] = 'Enter the date the trade license is valid up to.'
  else if (company.tradeLicenseExpiry < todayIso()) errors['company.tradeLicenseExpiry'] = 'This trade license has expired.'
  for (const field of ['address', 'establishedYear', 'estimatedAnnualSales'] as const)
    required(errors, 'company.' + field, company[field], 'Complete this field.')
  const year = company.establishedYear.trim()
  if (year && (!/^\d{4}$/.test(year) || Number(year) < 1900 || Number(year) > new Date().getFullYear())) {
    errors['company.establishedYear'] = 'Enter a four digit year, for example 2014.'
  }
}

function validatePeople(form: CreditApplicationForm, errors: FormErrors) {
  const partners = form.partners.filter((row) => !isBlankRow(row))
  if (!partners.length) errors[`partners.${form.partners[0]?.id}.name`] = 'Add at least one partner or director.'
  for (const row of partners) for (const field of ['name','nationality','position'] as const)
    required(errors, `partners.${row.id}.${field}`, row[field], 'Complete this field.')

  const banks = form.banks.filter((row) => !isBlankRow(row))
  if (!banks.length) errors[`banks.${form.banks[0]?.id}.bankName`] = 'Add at least one bank account.'
  for (const row of banks) {
    required(errors, `banks.${row.id}.branch`, row.branch, 'Enter the bank branch.')
    if (!row.bankName.trim()) errors[`banks.${row.id}.bankName`] = 'Enter the bank name.'
    if (!row.accountNo.trim()) errors[`banks.${row.id}.accountNo`] = 'Enter the account number.'
  }
}

function validateReferences(form: CreditApplicationForm, errors: FormErrors) {
  for (const row of form.tradeReferences) {
    if (!isBlankRow(row) && !row.supplier.trim()) errors[`tradeReferences.${row.id}.supplier`] = 'Enter the supplier name.'
  }
  const signatories = form.signatories.filter((row) => !isBlankRow(row))
  if (!signatories.length) errors[`signatories.${form.signatories[0]?.id}.name`] = 'Add at least one authorized signatory.'
  for (const row of signatories) for (const field of ['name','position','chequeOrLpo','specimen'] as const)
    required(errors, `signatories.${row.id}.${field}`, row[field], 'Complete this field.')
  for (const row of form.affiliates) {
    if (!isBlankRow(row) && !row.name.trim()) errors[`affiliates.${row.id}.name`] = 'Enter the company name.'
  }
}

function validateTerms(form: CreditApplicationForm, errors: FormErrors) {
  const { undertaking } = form
  required(errors, 'undertaking.paymentTerms', undertaking.paymentTerms, 'Enter the payment terms applied for.')
  if (!undertaking.agreed) errors['undertaking.agreed'] = 'The customer needs to agree to the undertaking.'
  required(errors, 'undertaking.signerName', undertaking.signerName, 'Enter the name of the person signing.')
  for (const field of ['signerTitle', 'signerCompany', 'seal'] as const) {
    required(errors, 'undertaking.' + field, undertaking[field], 'Complete this field.')
  }
  if (DOCUMENTS.some(({ key }) => !(form.documents[key]?.contentUrl.startsWith('data:') || form.documents[key]?.contentUrl.startsWith('/api/documents/')) || !form.documents[key]?.fileName?.trim() || !(form.documents[key]!.sizeKb > 0))) errors.documents = 'Attach all seven supporting documents.'
  if (!undertaking.signature) errors['undertaking.signature'] = 'Ask the customer to sign here.'
}

const VALIDATORS: Record<StepKey, (form: CreditApplicationForm, errors: FormErrors) => void> = {
  request: validateRequest,
  company: validateCompany,
  people: validatePeople,
  references: validateReferences,
  terms: validateTerms,
  review: () => {},
}

export function validateStep(step: StepKey, form: CreditApplicationForm): FormErrors {
  const errors: FormErrors = {}
  VALIDATORS[step](form, errors)
  return errors
}

/** Index of the first step with errors, or -1 when the whole form is valid. */
export function firstInvalidStep(form: CreditApplicationForm): number {
  return STEPS.findIndex((step) => Object.keys(validateStep(step.key, form)).length > 0)
}
