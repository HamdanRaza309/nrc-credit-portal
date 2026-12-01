import type { CompanyProfile, CreditApplicationForm, SalesRecommendation, Undertaking } from '@/types/credit'
import type { FormErrors } from '../validation'

export interface StepProps {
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
    sales: <K extends keyof SalesRecommendation>(key: K, value: SalesRecommendation[K]) =>
      setForm((form) => ({ ...form, sales: { ...form.sales, [key]: value } })),
  }
}
