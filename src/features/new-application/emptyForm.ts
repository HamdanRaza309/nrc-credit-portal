import { createId, todayIso } from '@/lib/format'
import type { Affiliate, BankAccount, CreditApplicationForm, Partner, Signatory, TradeReference } from '@/types/credit'

export const newPartner = (): Partner => ({ id: createId(), name: '', nationality: '', position: '' })

export const newBank = (): BankAccount => ({ id: createId(), bankName: '', branch: '', accountNo: '' })

export const newTradeReference = (): TradeReference => ({
  id: createId(),
  supplier: '',
  tel: '',
  fax: '',
  creditLimit: '',
  creditPeriod: '',
})

export const newSignatory = (): Signatory => ({ id: createId(), name: '', position: '', chequeOrLpo: '', specimen: '' })

export const newAffiliate = (): Affiliate => ({ id: createId(), name: '', businessType: '', poBox: '', tel: '', fax: '' })

export function createEmptyForm(staffName = ''): CreditApplicationForm {
  return {
    applicationDate: todayIso(),
    amountRequested: 0,
    division: '',
    company: {
      businessName: '',
      natureOfBusiness: '',
      poBox: '',
      emirate: '',
      address: '',
      tel: '',
      fax: '',
      email: '',
      firmType: 'llc',
      establishedYear: '',
      estimatedAnnualSales: '',
      tradeLicenseNo: '',
      tradeLicenseExpiry: '',
      sponsorName: '',
      sponsorAddress: '',
    },
    partners: [newPartner()],
    banks: [newBank()],
    tradeReferences: [newTradeReference()],
    signatories: [newSignatory()],
    affiliates: [newAffiliate()],
    undertaking: {
      paymentTerms: '',
      agreed: false,
      signerName: '',
      signerTitle: '',
      signerCompany: '',
      signature: '',
    },
    documents: {},
    sales: {
      comments: '',
      staffName,
      signature: '',
      date: todayIso(),
    },
  }
}

/** True when every editable field of a row is blank. */
export function isBlankRow(row: { id: string }): boolean {
  return Object.entries(row).every(([key, value]) => key === 'id' || !String(value).trim())
}

/** Drops rows the user added but never filled, before the form is submitted. */
export function withoutBlankRows(form: CreditApplicationForm): CreditApplicationForm {
  return {
    ...form,
    partners: form.partners.filter((row) => !isBlankRow(row)),
    banks: form.banks.filter((row) => !isBlankRow(row)),
    tradeReferences: form.tradeReferences.filter((row) => !isBlankRow(row)),
    signatories: form.signatories.filter((row) => !isBlankRow(row)),
    affiliates: form.affiliates.filter((row) => !isBlankRow(row)),
  }
}
