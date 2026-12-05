import { createEmptyForm } from '@/features/new-application/emptyForm'
import { sampleSignature } from '@/lib/signature'
import { CHECKLIST, DIVISIONS, DOCUMENTS, RETURN_TO, nextStatus, workflowEvent } from '@/lib/workflow'
import type { ApplicationStatus, CreditApplication, CreditApplicationForm, DocumentKey } from '@/types/credit'
import { USERS_BY_ID } from './users'

export function sampleForm(ownerId: string, index = 0): CreditApplicationForm {
  const form = createEmptyForm(ownerId)
  const businessName = ['Dune Works', 'Palm Trading', 'Oasis Supplies', 'Crescent Builders'][index % 4] + ' Demo ' + (index + 1)
  const signer = USERS_BY_ID[ownerId].name
  const division = DIVISIONS[index % 2]
  const sampleDetails: Record<DocumentKey, string> = {
    tradeLicense: 'Trade licence DEMO-' + (1001 + index) + ', valid through ' + (new Date().getFullYear() + 2),
    chamberOfCommerce: 'Demo chamber membership in good standing through ' + (new Date().getFullYear() + 2),
    vatCertificate: 'Training VAT registration DEMO-VAT-' + index,
    bankStatement: 'Example Bank, synthetic three-month statement (AED): Month 1 closing 60000, Month 2 closing 72000, Month 3 closing 69000.',
    ownerPassport: 'Example owner passport: ' + signer + ', ID DEMO-OWNER. Valid for training review.',
    signatoryPassport: 'Example cheque signatory passport: ' + signer + ', ID DEMO-SIGNATORY. Valid for training review.',
    securityCheque: 'VOID TRAINING CHEQUE. Example Bank / DEMO-1001. No monetary value.',
  }
  return {
    ...form, division, amountRequested: 50000 + index * 2500,
    company: {
      businessName, natureOfBusiness: 'Building supplies', address: 'Example Industrial Estate, Unit 4',
      tel: '000-000-0101', fax: '', poBox: '1001', emirate: 'Dubai', email: 'office@example.invalid',
      firmType: 'llc', establishedYear: '2014', estimatedAnnualSales: '800000',
      tradeLicenseNo: 'DEMO-' + (1001 + index), tradeLicenseExpiry: (new Date().getFullYear() + 2) + '-12-31',
      sponsorName: '', sponsorAddress: '',
    },
    partners: [{ ...form.partners[0], name: signer, nationality: 'UAE', position: 'Director' }],
    banks: [{ ...form.banks[0], bankName: 'Example Bank', branch: 'Demo branch', accountNo: 'DEMO-1001' }],
    tradeReferences: [{ ...form.tradeReferences[0], supplier: 'Sample Materials', tel: '000-000-0102', creditLimit: '25000', creditPeriod: '30 days' }],
    signatories: [{ ...form.signatories[0], name: signer, position: 'Director', chequeOrLpo: 'Both', specimen: sampleSignature(signer) }],
    affiliates: [],
    undertaking: { agreed: true, paymentTerms: '30 days', signerName: signer, signerTitle: 'Director',
      signature: sampleSignature(signer), signerCompany: businessName, seal: businessName + ' demo seal' },
    documents: Object.fromEntries(DOCUMENTS.map(({ key, label }) => [key, {
      fileName: key + '-sample.txt', sizeKb: 1,
      contentUrl: 'data:text/plain;charset=utf-8,' + encodeURIComponent(['SYNTHETIC DEMO DOCUMENT', label, businessName, sampleDetails[key]].join('\n')),
    }])),
  }
}

export function createSeedApplications(): CreditApplication[] {
  const stages: ApplicationStatus[] = ['draft', 'submitted', 'sales_review', 'gm_review', 'vc_review', 'approved', 'returned_gm', 'returned_sales', 'returned_applicant']
  return stages.map((status, i) => {
    const owner = USERS_BY_ID[i % 4 < 2 ? 'fahad' : 'noor']
    const form = sampleForm(owner.id, i)
    const created = Date.now() - (i + 2) * 86400000
    const at = (hours: number) => new Date(created + hours * 3600000).toISOString()
    const esi = form.division === 'ESI'
    const salesperson = esi ? USERS_BY_ID.omar : USERS_BY_ID.suresh
    const gm = esi ? USERS_BY_ID.nadia : USERS_BY_ID.priya
    const app: CreditApplication = { ...form, applicationDate: at(0).slice(0,10), id: 'CFA-DEMO-' + String(i + 1).padStart(4, '0'),
      submittedAt: status === 'draft' ? '' : at(1), submittedById: owner.id, submittedBy: owner.name,
      assignedSalesId: null, status, reviews: [], history: [workflowEvent(owner, 'draft', at(0))] }
    if (status !== 'draft') app.history.push(workflowEvent(owner, 'submitted', at(1)))
    if (status !== 'draft' && status !== 'submitted') {
      app.assignedSalesId = salesperson.id
      app.history.push(workflowEvent(salesperson, 'sales_review', at(2)))
      for (const [j, reviewer] of [salesperson, gm, USERS_BY_ID.khalid].entries()) {
        if (app.history.at(-1)?.status === status || reviewer.role === 'customer') break
        const decidedAt = at(3+j)
        if (RETURN_TO[reviewer.role] === status) {
          const reasons = { sales: 'Please replace the sample security cheque with a legible copy.',
            gm: 'Please reconcile the recommended limit with the bank statement.',
            vice_chairman: 'Please reassess the proposed credit period against the account history.' }
          app.history.push({ ...workflowEvent(reviewer, status, decidedAt), action: 'returned', reason: reasons[reviewer.role] })
          break
        }
        app.reviews.push({ stage: reviewer.role, reviewerId: reviewer.id, reviewerName: reviewer.name, reviewerTitle: reviewer.title,
          decision: 'approved', decidedAt, observations: 'Sample records checked against requested terms.',
          verification: reviewer.role === 'vice_chairman' ? [] : [...CHECKLIST], customerMessage: '',
          recommendedLimit: form.amountRequested - 1000*j, creditPeriod: '30 days', modeOfPayment: 'Bank transfer' })
        app.history.push(workflowEvent(reviewer, nextStatus(reviewer.role), decidedAt))
      }
    }
    return app
  })
}
