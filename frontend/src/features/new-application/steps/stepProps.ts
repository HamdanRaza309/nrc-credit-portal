import type { CompanyProfile, CreditApplicationForm, Undertaking } from '@ilgc/credit-domain/credit'
import type { FormErrors } from '@ilgc/credit-domain/validation'

export interface StepProps {
  divisionLocked?: boolean
  form: CreditApplicationForm
  setForm: (update: (form: CreditApplicationForm) => CreditApplicationForm) => void
  errors: FormErrors
}

/** Small setters so steps can patch one nested field without spreading by hand. */
export function fieldSetters(setForm: StepProps['setForm']) {
  return {
    company: <K extends keyof CompanyProfile>(key: K, value: CompanyProfile[K]) =>
      setForm((form) => ({ ...form, company: { ...form.company, [key]: value } })),
    undertaking: <K extends keyof Undertaking>(key: K, value: Undertaking[K]) =>
      setForm((form) => ({ ...form, undertaking: { ...form.undertaking, [key]: value } })),
  }
}
