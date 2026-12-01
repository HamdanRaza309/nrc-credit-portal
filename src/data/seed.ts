import { USERS_BY_ID } from '@/data/users'
import { sampleSignature } from '@/lib/signature'
import { PAYMENT_MODES } from '@/lib/workflow'
import type {
  ApplicationStatus,
  ApprovalStageData,
  CreditApplication,
  CreditApplicationForm,
  DocumentKey,
  FirmType,
  ReviewStage,
  UserAccount,
} from '@/types/credit'

// TODO: sample data for the demo only. Replace with API data in Phase 2.

const DAY_MS = 86_400_000

/** A moment `days` back at the given hour, never later than a few minutes ago. */
function pastDate(days: number, hour: number): string {
  const date = new Date(Date.now() - days * DAY_MS)
  date.setHours(hour, 15, 0, 0)
  const latest = Date.now() - 5 * 60_000
  return new Date(Math.min(date.getTime(), latest)).toISOString()
}

function futureDate(days: number): string {
  return new Date(Date.now() + days * DAY_MS).toISOString().slice(0, 10)
}

// The generator below was written for a larger team; every seat now maps to the one person on that level.
const SEAT_TO_ACCOUNT: Record<string, string> = {
  'faisal.rahman': 'fahad',
  'aisha.khan': 'fahad',
  'omar.haddad': 'fahad',
  'suresh.menon': 'suresh',
  'mariam.alali': 'suresh',
  'george.thomas': 'suresh',
  'khalid.alsuwaidi': 'priya',
  'priya.nair': 'priya',
  'hamad.alnuaimi': 'khalid',
  'sultan.almarzouqi': 'khalid',
  'ahmed.alzaabi': 'khalid',
}

function user(id: string): UserAccount {
  return USERS_BY_ID[SEAT_TO_ACCOUNT[id] ?? id]
}

type ReviewFields = Pick<ApprovalStageData, 'observations' | 'recommendedLimit' | 'creditPeriod' | 'modeOfPayment'>

function review(
  stage: ReviewStage,
  reviewerId: string,
  decision: ApprovalStageData['decision'],
  decidedAt: string,
  fields: ReviewFields,
): ApprovalStageData {
  const reviewer = user(reviewerId)
  return {
    stage,
    reviewerId: reviewer.id,
    decision,
    ...fields,
    reviewerName: reviewer.name,
    reviewerTitle: reviewer.title,
    decidedAt,
  }
}

const ALL_DOCUMENTS: DocumentKey[] = [
  'tradeLicense',
  'chamberOfCommerce',
  'vatCertificate',
  'bankStatement',
  'ownerPassport',
  'signatoryPassport',
  'securityCheque',
]

const DOCUMENT_FILE: Record<DocumentKey, [suffix: string, ext: string, sizeKb: number]> = {
  tradeLicense: ['trade-license', 'pdf', 412],
  chamberOfCommerce: ['chamber-certificate', 'pdf', 288],
  vatCertificate: ['vat-certificate', 'pdf', 196],
  bankStatement: ['bank-statement-3-months', 'pdf', 1240],
  ownerPassport: ['owner-passport', 'pdf', 534],
  signatoryPassport: ['signatory-passport', 'pdf', 498],
  securityCheque: ['security-cheque', 'jpg', 860],
}

function documentsFor(prefix: string, missing: DocumentKey[] = []): CreditApplicationForm['documents'] {
  const documents: CreditApplicationForm['documents'] = {}
  for (const key of ALL_DOCUMENTS) {
    if (missing.includes(key)) continue
    const [suffix, ext, sizeKb] = DOCUMENT_FILE[key]
    documents[key] = { fileName: `${prefix}-${suffix}.${ext}`, sizeKb }
  }
  return documents
}

type SeedApplication = Omit<CreditApplication, 'id'>

/* ------------------------------------------------------------------ */
/* Five hand-written applications with full detail                     */
/* ------------------------------------------------------------------ */

function handWrittenApplications(): SeedApplication[] {
  const faisal = user('faisal.rahman')
  const aisha = user('aisha.khan')
  const omar = user('omar.haddad')

  const alKhailSubmitted = pastDate(1, 10)
  const gulfSpanSubmitted = pastDate(6, 10)
  const deiraSubmitted = pastDate(11, 10)
  const marinaSubmitted = pastDate(24, 10)
  const coastalSubmitted = pastDate(30, 10)

  return [
    {
      status: 'pending_l1',
      submittedAt: alKhailSubmitted,
      submittedById: faisal.id,
      submittedBy: faisal.name,
      applicationDate: alKhailSubmitted.slice(0, 10),
      amountRequested: 750_000,
      division: 'Readymix Concrete',
      company: {
        businessName: 'Al Khail Heights Contracting LLC',
        natureOfBusiness: 'Residential building contractor',
        poBox: '48211',
        emirate: 'Dubai',
        address: 'Office 1204, Al Khail Gate, Al Quoz 2',
        tel: '+971 4 338 2190',
        fax: '+971 4 338 2191',
        email: 'accounts@alkhailheights.ae',
        firmType: 'llc',
        establishedYear: '2014',
        estimatedAnnualSales: '38,000,000',
        tradeLicenseNo: 'DED-728410',
        tradeLicenseExpiry: futureDate(255),
        sponsorName: 'Obaid Saif Al Falasi',
        sponsorAddress: 'Villa 22, Street 9, Mirdif, Dubai',
      },
      partners: [
        { id: 'p1', name: 'Obaid Saif Al Falasi', nationality: 'Emirati', position: 'Partner' },
        { id: 'p2', name: 'Ramesh Iyer', nationality: 'Indian', position: 'Managing Director' },
      ],
      banks: [{ id: 'b1', bankName: 'Emirates NBD', branch: 'Al Quoz', accountNo: '1015 4428 3301' }],
      tradeReferences: [
        { id: 't1', supplier: 'Gulf Steel Rebar Trading', tel: '+971 4 347 1180', fax: '+971 4 347 1181', creditLimit: '400,000', creditPeriod: '60 days' },
        { id: 't2', supplier: 'Emirates Formwork Supplies', tel: '+971 6 543 2208', fax: '-', creditLimit: '150,000', creditPeriod: '45 days' },
      ],
      signatories: [
        { id: 's1', name: 'Ramesh Iyer', position: 'Managing Director', chequeOrLpo: 'Cheque & LPO', specimen: sampleSignature('Ramesh Iyer') },
      ],
      affiliates: [{ id: 'a1', name: 'Al Khail Interiors LLC', businessType: 'Fit-out', poBox: '48211', tel: '+971 4 338 2200', fax: '-' }],
      undertaking: {
        paymentTerms: '60 days from invoice date',
        agreed: true,
        signerName: 'Ramesh Iyer',
        signerTitle: 'Managing Director',
        signerCompany: 'Al Khail Heights Contracting LLC',
        signature: sampleSignature('Ramesh Iyer'),
      },
      documents: documentsFor('alkhail', ['securityCheque']),
      sales: {
        comments:
          'Two villa projects in Al Barsha South starting in January, about 6,500 m³ of C40 over five months. Good payment record with our blocks division since 2019. Recommend 750,000 with 60 days. Security cheque will be handed over at signing.',
        staffName: faisal.name,
        signature: sampleSignature(faisal.name),
        date: alKhailSubmitted.slice(0, 10),
      },
      reviews: [],
    },
    {
      status: 'pending_cfo',
      submittedAt: gulfSpanSubmitted,
      submittedById: faisal.id,
      submittedBy: faisal.name,
      applicationDate: gulfSpanSubmitted.slice(0, 10),
      amountRequested: 1_200_000,
      division: 'Readymix Concrete',
      company: {
        businessName: 'Gulf Span Engineering & Contracting LLC',
        natureOfBusiness: 'Infrastructure and bridge works',
        poBox: '113560',
        emirate: 'Abu Dhabi',
        address: 'Plot C-41, Mussafah Industrial Area M-26',
        tel: '+971 2 551 7720',
        fax: '+971 2 551 7721',
        email: 'finance@gulfspan.ae',
        firmType: 'llc',
        establishedYear: '2009',
        estimatedAnnualSales: '112,000,000',
        tradeLicenseNo: 'CN-1183942',
        tradeLicenseExpiry: futureDate(119),
        sponsorName: 'Hamdan Rashid Al Mansoori',
        sponsorAddress: 'Khalifa City A, Abu Dhabi',
      },
      partners: [
        { id: 'p1', name: 'Hamdan Rashid Al Mansoori', nationality: 'Emirati', position: 'Chairman' },
        { id: 'p2', name: 'Tarek Haddad', nationality: 'Lebanese', position: 'General Manager' },
        { id: 'p3', name: 'Ali Raza', nationality: 'Pakistani', position: 'Finance Director' },
      ],
      banks: [
        { id: 'b1', bankName: 'First Abu Dhabi Bank', branch: 'Mussafah', accountNo: '7120 0045 8812' },
        { id: 'b2', bankName: 'Abu Dhabi Commercial Bank', branch: 'Khalifa City', accountNo: '1102 7783 4410' },
      ],
      tradeReferences: [
        { id: 't1', supplier: 'Emirates Steel Distribution', tel: '+971 2 507 1100', fax: '-', creditLimit: '900,000', creditPeriod: '90 days' },
        { id: 't2', supplier: 'Al Dhafra Aggregates', tel: '+971 2 884 3012', fax: '+971 2 884 3013', creditLimit: '350,000', creditPeriod: '60 days' },
      ],
      signatories: [
        { id: 's1', name: 'Tarek Haddad', position: 'General Manager', chequeOrLpo: 'Cheque', specimen: sampleSignature('Tarek Haddad') },
        { id: 's2', name: 'Ali Raza', position: 'Finance Director', chequeOrLpo: 'LPO', specimen: sampleSignature('Ali Raza') },
      ],
      affiliates: [],
      undertaking: {
        paymentTerms: '90 days from end of month',
        agreed: true,
        signerName: 'Tarek Haddad',
        signerTitle: 'General Manager',
        signerCompany: 'Gulf Span Engineering & Contracting LLC',
        signature: sampleSignature('Tarek Haddad'),
      },
      documents: documentsFor('gulfspan'),
      sales: {
        comments:
          'Awarded the Mussafah interchange package. Expected volume 18,000 m³ over 10 months. Customer asked for 90 days; I recommend 1,200,000 with 75 days as a middle ground.',
        staffName: faisal.name,
        signature: sampleSignature(faisal.name),
        date: gulfSpanSubmitted.slice(0, 10),
      },
      reviews: [
        review('divisional', 'suresh.menon', 'approved', pastDate(3, 14), {
          observations:
            'Bank references confirmed with FAB. Two trade references paying on time. Annual sales support the limit, but this is a first account with us, so I recommend starting at 1,000,000 and reviewing after six months.',
          recommendedLimit: 1_000_000,
          creditPeriod: '60 days',
          modeOfPayment: 'Post-dated cheque',
        }),
      ],
    },
    {
      status: 'pending_chairman',
      submittedAt: deiraSubmitted,
      submittedById: omar.id,
      submittedBy: omar.name,
      applicationDate: deiraSubmitted.slice(0, 10),
      amountRequested: 500_000,
      division: 'Concrete Blocks',
      company: {
        businessName: 'Deira Waterfront Building Contracting',
        natureOfBusiness: 'Commercial and mixed-use buildings',
        poBox: '6620',
        emirate: 'Dubai',
        address: 'Al Maktoum Road, Port Saeed, Deira',
        tel: '+971 4 295 4410',
        fax: '+971 4 295 4411',
        email: 'procurement@dwbc.ae',
        firmType: 'partnership',
        establishedYear: '2001',
        estimatedAnnualSales: '54,000,000',
        tradeLicenseNo: 'DED-210447',
        tradeLicenseExpiry: futureDate(336),
        sponsorName: 'Juma Ahmed Al Shamsi',
        sponsorAddress: 'Al Garhoud, Dubai',
      },
      partners: [
        { id: 'p1', name: 'Juma Ahmed Al Shamsi', nationality: 'Emirati', position: 'Partner' },
        { id: 'p2', name: 'Vikram Shah', nationality: 'Indian', position: 'Partner' },
      ],
      banks: [{ id: 'b1', bankName: 'Mashreq Bank', branch: 'Deira', accountNo: '0190 2263 1177' }],
      tradeReferences: [{ id: 't1', supplier: 'Dubai Cement Traders', tel: '+971 4 266 0315', fax: '-', creditLimit: '250,000', creditPeriod: '60 days' }],
      signatories: [{ id: 's1', name: 'Vikram Shah', position: 'Partner', chequeOrLpo: 'Cheque & LPO', specimen: sampleSignature('Vikram Shah') }],
      affiliates: [
        { id: 'a1', name: 'Waterfront MEP Services', businessType: 'MEP contracting', poBox: '6620', tel: '+971 4 295 4500', fax: '-' },
        { id: 'a2', name: 'DWBC Plant Hire', businessType: 'Equipment rental', poBox: '6620', tel: '+971 4 295 4600', fax: '-' },
      ],
      undertaking: {
        paymentTerms: '60 days',
        agreed: true,
        signerName: 'Vikram Shah',
        signerTitle: 'Partner',
        signerCompany: 'Deira Waterfront Building Contracting',
        signature: sampleSignature('Vikram Shah'),
      },
      documents: documentsFor('dwbc'),
      sales: {
        comments: 'Long-standing walk-in customer for blocks. Now moving to account terms for the Port Saeed tower. Recommend 500,000 with 60 days.',
        staffName: omar.name,
        signature: sampleSignature(omar.name),
        date: deiraSubmitted.slice(0, 10),
      },
      reviews: [
        review('divisional', 'suresh.menon', 'approved', pastDate(8, 14), {
          observations: 'Cash history since 2021 with no bounced cheques. Recommend 450,000 with 60 days to keep exposure in line with their one active project.',
          recommendedLimit: 450_000,
          creditPeriod: '60 days',
          modeOfPayment: 'Post-dated cheque',
        }),
        review('cfo', 'khalid.alsuwaidi', 'approved', pastDate(4, 14), {
          observations: 'Bank statements and the latest audited figures reviewed. Agree with Credit Control, reduce to 400,000 until the tower reaches structure stage.',
          recommendedLimit: 400_000,
          creditPeriod: '60 days',
          modeOfPayment: 'Post-dated cheque',
        }),
      ],
    },
    {
      status: 'approved',
      submittedAt: marinaSubmitted,
      submittedById: omar.id,
      submittedBy: omar.name,
      applicationDate: marinaSubmitted.slice(0, 10),
      amountRequested: 300_000,
      division: 'Precast',
      company: {
        businessName: 'Marina Blocks Trading LLC',
        natureOfBusiness: 'Building materials trading',
        poBox: '29910',
        emirate: 'Sharjah',
        address: 'Warehouse 14, Industrial Area 6',
        tel: '+971 6 534 1102',
        fax: '+971 6 534 1103',
        email: 'info@marinablocks.ae',
        firmType: 'llc',
        establishedYear: '2017',
        estimatedAnnualSales: '21,500,000',
        tradeLicenseNo: 'SEDD-552017',
        tradeLicenseExpiry: futureDate(202),
        sponsorName: 'Saeed Khalfan Al Ketbi',
        sponsorAddress: 'Al Nahda, Sharjah',
      },
      partners: [{ id: 'p1', name: 'Saeed Khalfan Al Ketbi', nationality: 'Emirati', position: 'Owner' }],
      banks: [{ id: 'b1', bankName: 'Sharjah Islamic Bank', branch: 'Industrial Area', accountNo: '0011 4590 2287' }],
      tradeReferences: [{ id: 't1', supplier: 'Al Ghurair Building Supplies', tel: '+971 6 531 0040', fax: '-', creditLimit: '200,000', creditPeriod: '60 days' }],
      signatories: [
        { id: 's1', name: 'Saeed Khalfan Al Ketbi', position: 'Owner', chequeOrLpo: 'Cheque', specimen: sampleSignature('Saeed Al Ketbi') },
      ],
      affiliates: [],
      undertaking: {
        paymentTerms: '60 days',
        agreed: true,
        signerName: 'Saeed Khalfan Al Ketbi',
        signerTitle: 'Owner',
        signerCompany: 'Marina Blocks Trading LLC',
        signature: sampleSignature('Saeed Al Ketbi'),
      },
      documents: documentsFor('marina'),
      sales: {
        comments: 'Reseller of our precast kerbs and paving in the Northern Emirates. Steady monthly orders around 80,000. Recommend 300,000 with 60 days.',
        staffName: omar.name,
        signature: sampleSignature(omar.name),
        date: marinaSubmitted.slice(0, 10),
      },
      reviews: [
        review('divisional', 'george.thomas', 'approved', pastDate(21, 14), {
          observations: 'Statements show healthy balances. Recommend as requested.',
          recommendedLimit: 300_000,
          creditPeriod: '60 days',
          modeOfPayment: 'Post-dated cheque',
        }),
        review('cfo', 'priya.nair', 'approved', pastDate(17, 14), {
          observations: 'Documents in order. Approve.',
          recommendedLimit: 300_000,
          creditPeriod: '60 days',
          modeOfPayment: 'Post-dated cheque',
        }),
        review('chairman', 'hamad.alnuaimi', 'approved', pastDate(14, 14), {
          observations: 'Approved at 300,000 with 60 days. Review the limit after the first year.',
          recommendedLimit: 300_000,
          creditPeriod: '60 days',
          modeOfPayment: 'Post-dated cheque',
        }),
      ],
    },
    {
      status: 'rejected',
      submittedAt: coastalSubmitted,
      submittedById: aisha.id,
      submittedBy: aisha.name,
      applicationDate: coastalSubmitted.slice(0, 10),
      amountRequested: 900_000,
      division: 'Readymix Concrete',
      company: {
        businessName: 'Sharjah Coastal Builders',
        natureOfBusiness: 'Villa and low-rise construction',
        poBox: '73004',
        emirate: 'Sharjah',
        address: 'Al Khan Street, Al Majaz 3',
        tel: '+971 6 556 7781',
        fax: '-',
        email: 'admin@sharjahcoastal.ae',
        firmType: 'sole_proprietor',
        establishedYear: '2022',
        estimatedAnnualSales: '9,800,000',
        tradeLicenseNo: 'SEDD-904218',
        tradeLicenseExpiry: futureDate(40),
        sponsorName: 'Mohammed Obaid Al Naqbi',
        sponsorAddress: 'Al Rahmaniya, Sharjah',
      },
      partners: [{ id: 'p1', name: 'Imran Qureshi', nationality: 'Pakistani', position: 'Manager' }],
      banks: [{ id: 'b1', bankName: 'RAKBANK', branch: 'Al Majaz', accountNo: '0332 1176 9045' }],
      tradeReferences: [],
      signatories: [{ id: 's1', name: 'Imran Qureshi', position: 'Manager', chequeOrLpo: 'Cheque', specimen: sampleSignature('Imran Qureshi') }],
      affiliates: [],
      undertaking: {
        paymentTerms: '90 days',
        agreed: true,
        signerName: 'Imran Qureshi',
        signerTitle: 'Manager',
        signerCompany: 'Sharjah Coastal Builders',
        signature: sampleSignature('Imran Qureshi'),
      },
      documents: documentsFor('sharjahcoastal', ['chamberOfCommerce', 'securityCheque']),
      sales: {
        comments: 'New contractor with three villa plots in Al Suyoh. Asking for 900,000 with 90 days.',
        staffName: aisha.name,
        signature: sampleSignature(aisha.name),
        date: coastalSubmitted.slice(0, 10),
      },
      reviews: [
        review('divisional', 'mariam.alali', 'approved', pastDate(27, 14), {
          observations:
            'Company is under three years old with no trade references. Recommend a much lower start of 250,000 with 30 days, cheque against delivery after that.',
          recommendedLimit: 250_000,
          creditPeriod: '30 days',
          modeOfPayment: 'Current-dated cheque',
        }),
        review('cfo', 'khalid.alsuwaidi', 'rejected', pastDate(25, 14), {
          observations:
            'Rejected. Bank statement shows two returned cheques in August, Chamber of Commerce certificate missing and no trade references. Customer can continue on cash terms and reapply after 12 months.',
          recommendedLimit: null,
          creditPeriod: '',
          modeOfPayment: 'Cash',
        }),
      ],
    },
  ]
}

/* ------------------------------------------------------------------ */
/* Generated applications                                              */
/* ------------------------------------------------------------------ */

function createRandom(seed: number) {
  let state = seed >>> 0
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return {
    next,
    int: (min: number, max: number) => min + Math.floor(next() * (max - min + 1)),
    pick: <T,>(items: readonly T[]): T => items[Math.floor(next() * items.length)],
    chance: (probability: number) => next() < probability,
  }
}

type Random = ReturnType<typeof createRandom>

type Outcome = 'pending_l1' | 'pending_cfo' | 'pending_chairman' | 'approved' | 'rejected_l1' | 'rejected_cfo' | 'rejected_chairman'

type Division = 'Readymix Concrete' | 'Concrete Blocks' | 'Precast' | 'Aggregates & Sand'

interface CompanySpec {
  name: string
  emirate: string
  nature: string
  division: Division
  amount: number
  daysAgo: number
  outcome: Outcome
}

// Fictional companies. Pending ones are recent; older ones are decided.
const COMPANIES: CompanySpec[] = [
  { name: 'Al Barsha Skyline Contracting LLC', emirate: 'Dubai', nature: 'High-rise residential contractor', division: 'Readymix Concrete', amount: 1_800_000, daysAgo: 176, outcome: 'approved' },
  { name: 'Ajman Bricks & Blocks Trading', emirate: 'Ajman', nature: 'Building materials trading', division: 'Concrete Blocks', amount: 250_000, daysAgo: 166, outcome: 'approved' },
  { name: 'Musaffah Roads & Infrastructure LLC', emirate: 'Abu Dhabi', nature: 'Road and utility works', division: 'Readymix Concrete', amount: 2_500_000, daysAgo: 160, outcome: 'rejected_l1' },
  { name: 'Hatta Quarry Haulage LLC', emirate: 'Dubai', nature: 'Earthmoving and haulage', division: 'Aggregates & Sand', amount: 400_000, daysAgo: 152, outcome: 'approved' },
  { name: 'Ras Al Khaimah Infra Projects LLC', emirate: 'Ras Al Khaimah', nature: 'Infrastructure contractor', division: 'Precast', amount: 850_000, daysAgo: 143, outcome: 'approved' },
  { name: 'Dubai South Logistics Builders LLC', emirate: 'Dubai', nature: 'Warehouse and logistics construction', division: 'Readymix Concrete', amount: 1_350_000, daysAgo: 134, outcome: 'approved' },
  { name: 'Al Reem Coastal Developments', emirate: 'Abu Dhabi', nature: 'Mixed-use property developer', division: 'Readymix Concrete', amount: 2_200_000, daysAgo: 127, outcome: 'rejected_chairman' },
  { name: 'Hamriyah Block Traders', emirate: 'Sharjah', nature: 'Block and cement trading', division: 'Concrete Blocks', amount: 300_000, daysAgo: 121, outcome: 'approved' },
  { name: 'Creek Harbour Structures LLC', emirate: 'Dubai', nature: 'Structural concrete contractor', division: 'Readymix Concrete', amount: 1_600_000, daysAgo: 113, outcome: 'approved' },
  { name: 'Al Ain Asphalt & Paving LLC', emirate: 'Abu Dhabi', nature: 'Asphalt and paving works', division: 'Aggregates & Sand', amount: 650_000, daysAgo: 101, outcome: 'approved' },
  { name: 'Fujairah Port Road Contracting', emirate: 'Fujairah', nature: 'Port and road works', division: 'Precast', amount: 600_000, daysAgo: 92, outcome: 'approved' },
  { name: 'Masfout Construction Supplies', emirate: 'Ajman', nature: 'Construction materials supply', division: 'Concrete Blocks', amount: 200_000, daysAgo: 84, outcome: 'rejected_l1' },
  { name: 'Al Qusais Villa Builders', emirate: 'Dubai', nature: 'Villa construction', division: 'Readymix Concrete', amount: 700_000, daysAgo: 79, outcome: 'approved' },
  { name: 'Mleiha Landscaping & Hardscape', emirate: 'Sharjah', nature: 'Landscaping and hardscape', division: 'Aggregates & Sand', amount: 250_000, daysAgo: 66, outcome: 'approved' },
  { name: 'Al Nahda Fit-out & Masonry LLC', emirate: 'Sharjah', nature: 'Masonry and fit-out contractor', division: 'Concrete Blocks', amount: 350_000, daysAgo: 52, outcome: 'approved' },
  { name: 'Saadiyat Marine Works LLC', emirate: 'Abu Dhabi', nature: 'Marine works and quay walls', division: 'Readymix Concrete', amount: 1_950_000, daysAgo: 47, outcome: 'approved' },
  { name: 'Khor Fakkan Precast Erectors LLC', emirate: 'Sharjah', nature: 'Precast erection contractor', division: 'Precast', amount: 450_000, daysAgo: 41, outcome: 'rejected_cfo' },
  { name: 'Jumeirah Bay Civil Contracting', emirate: 'Dubai', nature: 'Civil and infrastructure works', division: 'Readymix Concrete', amount: 1_100_000, daysAgo: 36, outcome: 'approved' },
  { name: 'Al Dhaid Earthworks Contracting', emirate: 'Sharjah', nature: 'Earthworks and site preparation', division: 'Aggregates & Sand', amount: 500_000, daysAgo: 19, outcome: 'pending_chairman' },
  { name: 'Umm Al Quwain Home Builders', emirate: 'Umm Al Quwain', nature: 'Villa and townhouse builder', division: 'Concrete Blocks', amount: 400_000, daysAgo: 15, outcome: 'pending_chairman' },
  { name: 'Nad Al Sheba Building Contracting LLC', emirate: 'Dubai', nature: 'Residential compounds', division: 'Readymix Concrete', amount: 950_000, daysAgo: 13, outcome: 'pending_cfo' },
  { name: 'Al Hamra Boundary Walls & Fencing', emirate: 'Ras Al Khaimah', nature: 'Boundary walls and fencing', division: 'Precast', amount: 300_000, daysAgo: 9, outcome: 'pending_cfo' },
  { name: 'Yas Gate Engineering Contracting LLC', emirate: 'Abu Dhabi', nature: 'Hotel and leisure construction', division: 'Readymix Concrete', amount: 1_450_000, daysAgo: 4, outcome: 'pending_cfo' },
  { name: 'Al Warsan Industrial Construction', emirate: 'Dubai', nature: 'Factory and shed construction', division: 'Readymix Concrete', amount: 850_000, daysAgo: 5, outcome: 'pending_l1' },
  { name: 'Al Jurf Building Materials LLC', emirate: 'Ajman', nature: 'Building materials trading', division: 'Concrete Blocks', amount: 220_000, daysAgo: 3, outcome: 'pending_l1' },
  { name: 'Kalba Road Base Suppliers', emirate: 'Sharjah', nature: 'Road base and aggregate supply', division: 'Aggregates & Sand', amount: 350_000, daysAgo: 2, outcome: 'pending_l1' },
  { name: 'Dibba Utility Works LLC', emirate: 'Fujairah', nature: 'Drainage and utility works', division: 'Precast', amount: 550_000, daysAgo: 0, outcome: 'pending_l1' },
]

interface EmirateInfo {
  dial: string
  licensePrefix: string
  areas: string[]
  sponsorAreas: string[]
}

const EMIRATES: Record<string, EmirateInfo> = {
  Dubai: {
    dial: '4',
    licensePrefix: 'DED',
    areas: ['Al Quoz Industrial 3', 'Business Bay', 'Al Qusais Industrial 4', 'Dubai Investments Park 2', 'Ras Al Khor Industrial 2', 'Jebel Ali Industrial 1'],
    sponsorAreas: ['Mirdif, Dubai', 'Al Barsha 2, Dubai', 'Al Warqa 1, Dubai', 'Umm Suqeim 3, Dubai'],
  },
  'Abu Dhabi': {
    dial: '2',
    licensePrefix: 'CN',
    areas: ['Mussafah M-12', 'Al Khalidiya', 'ICAD 1', 'Mohammed Bin Zayed City', 'Al Mina'],
    sponsorAreas: ['Khalifa City A, Abu Dhabi', 'Al Bateen, Abu Dhabi', 'Al Shamkha, Abu Dhabi'],
  },
  Sharjah: {
    dial: '6',
    licensePrefix: 'SEDD',
    areas: ['Industrial Area 13', 'Al Majaz 2', 'Al Sajaa Industrial', 'Hamriyah Free Zone', 'Muwaileh Commercial'],
    sponsorAreas: ['Al Rahmaniya, Sharjah', 'Al Nouf, Sharjah', 'Al Khezamia, Sharjah'],
  },
  Ajman: {
    dial: '6',
    licensePrefix: 'AJM',
    areas: ['Al Jurf Industrial 2', 'New Industrial Area', 'Al Nuaimiya 3'],
    sponsorAreas: ['Al Rawda, Ajman', 'Al Mowaihat, Ajman'],
  },
  'Ras Al Khaimah': {
    dial: '7',
    licensePrefix: 'RAK',
    areas: ['Al Hamra Industrial Zone', 'Al Nakheel', 'Khuzam'],
    sponsorAreas: ['Al Dhait South, Ras Al Khaimah', 'Seih Al Uraibi, Ras Al Khaimah'],
  },
  Fujairah: {
    dial: '9',
    licensePrefix: 'FUJ',
    areas: ['Fujairah Industrial Area', 'Hamad Bin Abdulla Road', 'Dibba Al Fujairah'],
    sponsorAreas: ['Sakamkam, Fujairah', 'Murbah, Fujairah'],
  },
  'Umm Al Quwain': {
    dial: '6',
    licensePrefix: 'UAQ',
    areas: ['Umm Al Thuoob Industrial', 'King Faisal Road'],
    sponsorAreas: ['Al Salamah, Umm Al Quwain', 'Al Raas, Umm Al Quwain'],
  },
}

const BANKS_BY_EMIRATE: Record<string, string[]> = {
  Dubai: ['Emirates NBD', 'Mashreq Bank', 'Dubai Islamic Bank', 'Commercial Bank of Dubai', 'Emirates Islamic'],
  'Abu Dhabi': ['First Abu Dhabi Bank', 'Abu Dhabi Commercial Bank', 'Abu Dhabi Islamic Bank'],
  Sharjah: ['Sharjah Islamic Bank', 'RAKBANK', 'Emirates NBD', 'Mashreq Bank'],
  Ajman: ['Ajman Bank', 'Emirates NBD', 'RAKBANK'],
  'Ras Al Khaimah': ['RAKBANK', 'First Abu Dhabi Bank'],
  Fujairah: ['National Bank of Fujairah', 'Emirates NBD'],
  'Umm Al Quwain': ['Emirates NBD', 'Abu Dhabi Commercial Bank'],
}

const PEOPLE: [name: string, nationality: string][] = [
  ['Rashid Saeed Al Ketbi', 'Emirati'],
  ['Mohammed Ali Al Hammadi', 'Emirati'],
  ['Khalifa Juma Al Mheiri', 'Emirati'],
  ['Saif Obaid Al Shehhi', 'Emirati'],
  ['Abdulla Rashed Al Nuaimi', 'Emirati'],
  ['Sanjay Kulkarni', 'Indian'],
  ['Joseph Mathew', 'Indian'],
  ['Anil Varghese', 'Indian'],
  ['Deepak Rao', 'Indian'],
  ['Faisal Mahmood', 'Pakistani'],
  ['Usman Tariq', 'Pakistani'],
  ['Nabil Khoury', 'Lebanese'],
  ['Rami Saade', 'Lebanese'],
  ['Omar Abu Zeid', 'Jordanian'],
  ['Hany Farouk', 'Egyptian'],
  ['Ahmed Samir', 'Egyptian'],
  ['David Morrison', 'British'],
  ['Mark Reyes', 'Filipino'],
  ['Bassel Haddad', 'Syrian'],
  ['Kamal Perera', 'Sri Lankan'],
]

const POSITIONS = ['Managing Director', 'General Manager', 'Partner', 'Owner', 'Director', 'Finance Manager']

const SUPPLIERS = [
  'Emirates Steel Distribution',
  'Gulf Rebar Trading LLC',
  'Al Futtaim Construction Supplies',
  'National Cement Traders',
  'Dubai Formwork Hire',
  'Northern Emirates Aggregates',
  'Al Shirawi Building Materials',
  'Union Paints & Coatings',
  'Jebel Ali Timber Trading',
  'Hilti Emirates',
]

const PROJECTS: Record<Division, string[]> = {
  'Readymix Concrete': [
    'the G+12 residential tower in Al Furjan',
    'a 40-villa compound in Al Barsha South',
    'the warehouse cluster in Dubai South',
    'the hotel podium on Yas Island',
    'the community mall in Al Zahia',
    'a school extension in Mohammed Bin Zayed City',
    'the labour accommodation in Al Sajaa',
  ],
  'Concrete Blocks': [
    'twin villas in Al Rawda, Ajman',
    'a G+4 residential building in Al Nuaimiya',
    'the boundary walls for a farm in Al Dhaid',
    'a row of shops on King Faisal Road',
  ],
  Precast: [
    'the drainage package in Dibba',
    'the boundary wall package in Al Hamra',
    'kerbs and culverts for the Khor Fakkan link road',
    'the jetty refurbishment at Fujairah port',
  ],
  'Aggregates & Sand': [
    'the road base contract for the Kalba bypass',
    'site levelling at the Al Dhaid solar farm',
    'the paving works in Al Ain Industrial',
    'hardscape for a villa community in Al Suyoh',
  ],
}

const VOLUME: Record<Division, (random: Random) => string> = {
  'Readymix Concrete': (random) => `${random.int(3, 22) * 1000} m³`,
  'Concrete Blocks': (random) => `${random.int(18, 90) * 1000} blocks`,
  Precast: (random) => `${random.int(6, 40) * 100} linear metres of precast`,
  'Aggregates & Sand': (random) => `${random.int(8, 45) * 1000} tonnes`,
}

const PERIODS = ['30 days', '45 days', '60 days', '90 days'] as const

const dhs = (amount: number) => amount.toLocaleString('en-US')

interface CommentContext {
  project: string
  volume: string
  months: number
  amount: string
  period: string
  since: number
  monthly: string
}

const SALES_COMMENTS: ((c: CommentContext) => string)[] = [
  (c) => `Awarded ${c.project}. Expected volume around ${c.volume} over the next ${c.months} months. They are asking for ${c.amount} with ${c.period}.`,
  (c) => `Cash customer of ours since ${c.since} and they have never argued an invoice. They now want account terms for ${c.project}. Recommend ${c.amount}, ${c.period}.`,
  (c) => `Referred by our site team at ${c.project}. From what I hear in the market they pay their suppliers on time. Recommend ${c.amount} with ${c.period}.`,
  (c) => `Regular orders of about ${c.monthly} a month. An account will make it easier for them to plan the pours on ${c.project}. Recommend as requested.`,
  (c) => `I met the owner on site at ${c.project}. Small office but a strong partner background. Suggest we start at ${c.amount} with ${c.period}.`,
  (c) => `Second phase of ${c.project} starts next month. They used another supplier on phase one and want to move to us for quality reasons.`,
  (c) => `They lost a supplier mid-project and need a reliable source for ${c.project}, roughly ${c.volume}. Recommend ${c.amount}, ${c.period}, security cheque already collected.`,
  (c) => `Good relationship with their procurement manager. Volumes for ${c.project} are confirmed in their LPO schedule. Recommend ${c.amount} with ${c.period}.`,
]

interface ReviewContext {
  limit: string
  period: string
  bank: string
  years: number
}

const L1_APPROVE: ((c: ReviewContext) => string)[] = [
  (c) => `Statements from ${c.bank} show steady balances over the last quarter with no returned cheques. Trade references confirm payment within terms. Recommend ${c.limit} with ${c.period}.`,
  (c) => `Customer has bought from us on cash for ${c.years} years without a bounced cheque. Comfortable moving them to account terms at ${c.limit}, ${c.period}.`,
  (c) => `Exposure looks manageable against their declared turnover. I would start slightly below the request at ${c.limit} with ${c.period} and review after six months.`,
  (c) => `Called both trade references. One confirms a similar limit paid on time, the other reports occasional delays of a week. Recommend ${c.limit} on ${c.period}, security cheque to be held.`,
  (c) => `Trade license and VAT certificate verified, and ${c.bank} confirmed the account is in good standing. Recommend ${c.limit}, ${c.period}.`,
  (c) => `Average monthly credits on the bank statement cover the expected billing about three times over. Recommend ${c.limit} with ${c.period}.`,
  (c) => `Volumes justify an account, but I would hold the limit at ${c.limit} until we see two months of payments. Credit period ${c.period}.`,
]

const GM_AGREE: ((c: ReviewContext) => string)[] = [
  (c) => `Cash flow in the last three bank statements comfortably covers ${c.limit} with ${c.period}. No objection from Finance.`,
  () => 'Group exposure to this customer stays inside policy at this level. Agree with Credit Control.',
  (c) => `Signatory powers match the memorandum of association. Recommend we proceed at ${c.limit}.`,
  () => 'Reviewed the bank statement and the security cheque. Fine to proceed as recommended.',
]

const GM_REDUCE: ((c: ReviewContext) => string)[] = [
  (c) => `Documents are in order, but I prefer to start at ${c.limit} and let the customer earn a higher limit through payment history.`,
  (c) => `Reducing to ${c.limit}. The project timeline in the sales comments is ambitious and I would rather review in six months.`,
  (c) => `Approve at a lower ${c.limit}. Their other suppliers already carry sizeable exposure on the same project.`,
]

const CEO_APPROVE: ((c: ReviewContext) => string)[] = [
  (c) => `Approved at ${c.limit} with ${c.period}.`,
  () => 'Approved. Review the limit after twelve months of trading.',
  () => 'Trade license, sponsor documents and signatory authority checked by Legal. Approved as recommended.',
  () => 'Approved. Please make sure the security cheque is with Credit Control before the first delivery.',
  (c) => `Approved at ${c.limit}. Sales to keep me informed if monthly billing goes above the limit.`,
]

const REJECTIONS: Record<ReviewStage, string[]> = {
  divisional: [
    'Rejected. The bank statement shows three returned cheques in the last quarter and the trade license expires within two months. Customer can continue on cash.',
    'Rejected at this stage. No trade references were provided and the declared annual sales do not support the amount requested. They can reapply after a year of cash trading.',
  ],
  cfo: [
    'Rejected. Our total exposure to this developer and its affiliates is already above our comfort level. Supply on cash or against a bank guarantee only.',
  ],
  chairman: [
    'Rejected. Legal found that the authorised signatory on the application is not listed in the memorandum of association. The customer may resubmit with corrected documents.',
  ],
}

const SALES_FOR_DIVISION: Record<Division, string[]> = {
  'Readymix Concrete': ['faisal.rahman', 'aisha.khan'],
  'Aggregates & Sand': ['aisha.khan'],
  'Concrete Blocks': ['omar.haddad'],
  Precast: ['omar.haddad'],
}

const MANAGER_FOR_DIVISION: Record<Division, string> = {
  'Readymix Concrete': 'mariam.alali',
  'Aggregates & Sand': 'mariam.alali',
  'Concrete Blocks': 'george.thomas',
  Precast: 'george.thomas',
}

const GM_REVIEWERS = ['khalid.alsuwaidi', 'priya.nair']
const CEO_REVIEWERS = ['hamad.alnuaimi', 'hamad.alnuaimi', 'sultan.almarzouqi', 'hamad.alnuaimi', 'ahmed.alzaabi']

const roundDown50k = (amount: number) => Math.max(100_000, Math.floor(amount / 50_000) * 50_000)

function slug(name: string): string {
  return name
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/\b(llc|l\.l\.c)\b/g, '')
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 18)
}

function phone(random: Random, dial: string): string {
  return `+971 ${dial} ${random.int(220, 889)} ${String(random.int(0, 9999)).padStart(4, '0')}`
}

function accountNo(random: Random): string {
  return Array.from({ length: 3 }, () => String(random.int(0, 9999)).padStart(4, '0')).join(' ')
}

function firmTypeFor(name: string, random: Random): FirmType {
  if (/\bLLC\b/.test(name)) return 'llc'
  return random.pick<FirmType>(['partnership', 'sole_proprietor', 'llc', 'partnership'])
}

/** Splits `available` days into `count` gaps of 1 to 6 days each. */
function decisionGaps(random: Random, available: number, count: number): number[] {
  const gaps: number[] = []
  let remaining = available
  for (let i = 0; i < count; i++) {
    const maxGap = Math.min(6, remaining - (count - i - 1))
    const gap = random.int(1, Math.max(1, maxGap))
    gaps.push(gap)
    remaining -= gap
  }
  return gaps
}

function generateApplication(spec: CompanySpec, index: number, random: Random): SeedApplication {
  const emirate = EMIRATES[spec.emirate]
  const firmType = firmTypeFor(spec.name, random)
  const submitterId = SALES_FOR_DIVISION[spec.division][index % SALES_FOR_DIVISION[spec.division].length]
  const submitter = user(submitterId)
  const submittedAt = pastDate(spec.daysAgo, random.int(8, 12))
  const established = random.int(1998, 2021)
  const domain = `${slug(spec.name)}.ae`

  const peopleOffset = random.int(0, PEOPLE.length - 1)
  const partnerCount = firmType === 'sole_proprietor' ? 1 : random.int(1, 3)
  const partners = Array.from({ length: partnerCount }, (_, i) => {
    const [name, nationality] = PEOPLE[(peopleOffset + i * 7) % PEOPLE.length]
    return { id: `p${i + 1}`, name, nationality, position: i === 0 ? random.pick(['Owner', 'Managing Director', 'Partner']) : random.pick(POSITIONS) }
  })
  const sponsor = PEOPLE.filter(([, nationality]) => nationality === 'Emirati')[index % 5][0]

  const bankNames = BANKS_BY_EMIRATE[spec.emirate]
  const bankCount = random.chance(0.35) ? 2 : 1
  const banks = Array.from({ length: bankCount }, (_, i) => ({
    id: `b${i + 1}`,
    bankName: bankNames[(index + i) % bankNames.length],
    branch: random.pick(emirate.areas).replace(/ \d+$/, ''),
    accountNo: accountNo(random),
  }))

  const referenceCount = spec.outcome === 'rejected_l1' ? 0 : random.int(1, 3)
  const tradeReferences = Array.from({ length: referenceCount }, (_, i) => ({
    id: `t${i + 1}`,
    supplier: SUPPLIERS[(index * 3 + i) % SUPPLIERS.length],
    tel: phone(random, random.pick(['4', '2', '6'])),
    fax: random.chance(0.5) ? phone(random, '4') : '-',
    creditLimit: dhs(random.int(2, 12) * 50_000),
    creditPeriod: random.pick(PERIODS),
  }))

  const signatoryPeople = partners.slice(0, random.chance(0.3) && partners.length > 1 ? 2 : 1)
  const signatories = signatoryPeople.map((person, i) => ({
    id: `s${i + 1}`,
    name: person.name,
    position: person.position,
    chequeOrLpo: i === 0 ? 'Cheque & LPO' : 'LPO',
    specimen: sampleSignature(person.name),
  }))

  const affiliateCount = random.chance(0.6) ? 0 : random.int(1, 2)
  const affiliates = Array.from({ length: affiliateCount }, (_, i) => ({
    id: `a${i + 1}`,
    name: `${spec.name.replace(/ LLC$/, '').split(' ').slice(0, 2).join(' ')} ${['Plant Hire', 'MEP Services', 'Interiors'][i]}`,
    businessType: ['Equipment rental', 'MEP contracting', 'Fit-out'][i],
    poBox: String(random.int(1000, 99999)),
    tel: phone(random, emirate.dial),
    fax: '-',
  }))

  const requestedPeriod = random.pick(PERIODS)
  const missingDocuments: DocumentKey[] =
    spec.outcome === 'rejected_l1' || spec.outcome === 'rejected_cfo'
      ? ['chamberOfCommerce', 'securityCheque']
      : random.chance(0.25)
        ? [random.pick<DocumentKey>(['securityCheque', 'chamberOfCommerce', 'signatoryPassport'])]
        : []

  const commentContext: CommentContext = {
    project: random.pick(PROJECTS[spec.division]),
    volume: VOLUME[spec.division](random),
    months: random.int(4, 14),
    amount: dhs(spec.amount),
    period: requestedPeriod,
    since: random.int(2016, 2023),
    monthly: dhs(roundDown50k(spec.amount / random.int(3, 6))),
  }

  const reviews = buildReviews(spec, index, random, requestedPeriod, banks[0].bankName, established)

  return {
    status: statusFor(spec.outcome),
    submittedAt,
    submittedById: submitter.id,
    submittedBy: submitter.name,
    applicationDate: submittedAt.slice(0, 10),
    amountRequested: spec.amount,
    division: spec.division,
    company: {
      businessName: spec.name,
      natureOfBusiness: spec.nature,
      poBox: String(random.int(1000, 199999)),
      emirate: spec.emirate,
      address: `${random.pick(['Office', 'Warehouse', 'Plot', 'Shop'])} ${random.int(2, 48)}, ${random.pick(emirate.areas)}`,
      tel: phone(random, emirate.dial),
      fax: random.chance(0.6) ? phone(random, emirate.dial) : '-',
      email: `${random.pick(['accounts', 'finance', 'info', 'procurement'])}@${domain}`,
      firmType,
      establishedYear: String(established),
      estimatedAnnualSales: dhs(random.int(8, 140) * 500_000),
      tradeLicenseNo: `${emirate.licensePrefix}-${random.int(100000, 999999)}`,
      tradeLicenseExpiry: futureDate(spec.outcome === 'rejected_l1' ? random.int(20, 50) : random.int(90, 520)),
      sponsorName: sponsor,
      sponsorAddress: random.pick(emirate.sponsorAreas),
    },
    partners,
    banks,
    tradeReferences,
    signatories,
    affiliates,
    undertaking: {
      paymentTerms: `${requestedPeriod} from invoice date`,
      agreed: true,
      signerName: signatories[0].name,
      signerTitle: signatories[0].position,
      signerCompany: spec.name,
      signature: sampleSignature(signatories[0].name),
    },
    documents: documentsFor(slug(spec.name), missingDocuments),
    sales: {
      comments: SALES_COMMENTS[(index * 5) % SALES_COMMENTS.length](commentContext),
      staffName: submitter.name,
      signature: sampleSignature(submitter.name),
      date: submittedAt.slice(0, 10),
    },
    reviews,
  }
}

function statusFor(outcome: Outcome): ApplicationStatus {
  return outcome.startsWith('rejected') ? 'rejected' : (outcome as ApplicationStatus)
}

const STAGES_DECIDED: Record<Outcome, ReviewStage[]> = {
  pending_l1: [],
  pending_cfo: ['divisional'],
  pending_chairman: ['divisional', 'cfo'],
  approved: ['divisional', 'cfo', 'chairman'],
  rejected_l1: ['divisional'],
  rejected_cfo: ['divisional', 'cfo'],
  rejected_chairman: ['divisional', 'cfo', 'chairman'],
}

function buildReviews(
  spec: CompanySpec,
  index: number,
  random: Random,
  requestedPeriod: string,
  bank: string,
  established: number,
): ApprovalStageData[] {
  const stages = STAGES_DECIDED[spec.outcome]
  const rejectedStage: ReviewStage | null = spec.outcome.startsWith('rejected') ? stages[stages.length - 1] : null
  const gaps = decisionGaps(random, spec.daysAgo, stages.length)
  const years = Math.max(2, Math.min(new Date().getFullYear() - established, 9))

  let daysBack = spec.daysAgo
  let limit = spec.amount
  let period = requestedPeriod
  const mode = random.pick(PAYMENT_MODES.slice(0, 3))

  return stages.map((stage, i) => {
    daysBack -= gaps[i]
    const decidedAt = pastDate(daysBack, random.int(13, 17))
    const reviewerId =
      stage === 'divisional'
        ? index % 2 === 0
          ? 'suresh.menon'
          : MANAGER_FOR_DIVISION[spec.division]
        : stage === 'cfo'
          ? GM_REVIEWERS[Math.floor(index / 2) % GM_REVIEWERS.length]
          : CEO_REVIEWERS[index % CEO_REVIEWERS.length]

    if (stage === rejectedStage) {
      return review(stage, reviewerId, 'rejected', decidedAt, {
        observations: REJECTIONS[stage][index % REJECTIONS[stage].length],
        recommendedLimit: null,
        creditPeriod: '',
        modeOfPayment: 'Cash',
      })
    }

    let observations: string
    if (stage === 'divisional') {
      limit = random.chance(0.45) ? spec.amount : roundDown50k(spec.amount * (0.7 + random.next() * 0.25))
      if (period === '90 days' && random.chance(0.6)) period = '60 days'
      observations = L1_APPROVE[(index + 2) % L1_APPROVE.length]({ limit: dhs(limit), period, bank, years })
    } else if (stage === 'cfo') {
      const reduce = limit >= 600_000 && random.chance(0.35)
      if (reduce) limit = roundDown50k(limit * 0.8)
      const pool = reduce ? GM_REDUCE : GM_AGREE
      observations = pool[index % pool.length]({ limit: dhs(limit), period, bank, years })
    } else {
      observations = CEO_APPROVE[index % CEO_APPROVE.length]({ limit: dhs(limit), period, bank, years })
    }

    return review(stage, reviewerId, 'approved', decidedAt, { observations, recommendedLimit: limit, creditPeriod: period, modeOfPayment: mode })
  })
}

/* ------------------------------------------------------------------ */
/* Assembly and checks                                                 */
/* ------------------------------------------------------------------ */

const STAGE_ORDER: ReviewStage[] = ['divisional', 'cfo', 'chairman']

function covers(account: UserAccount, division: string): boolean {
  return account.divisions === 'all' || account.divisions.includes(division)
}

function expectedStatus(reviews: ApprovalStageData[]): ApplicationStatus {
  if (reviews.some((item) => item.decision === 'rejected')) return 'rejected'
  return (['pending_l1', 'pending_cfo', 'pending_chairman', 'approved'] as const)[reviews.length]
}

function checkConsistency(applications: CreditApplication[]) {
  const now = Date.now()
  console.assert(new Set(applications.map((app) => app.id)).size === applications.length, '[seed] application ids are not unique')
  for (const app of applications) {
    const submitter = USERS_BY_ID[app.submittedById]
    console.assert(submitter?.role === 'sales' && covers(submitter, app.division), `[seed] ${app.id} submitter does not cover ${app.division}`)
    console.assert(app.status === expectedStatus(app.reviews), `[seed] ${app.id} status ${app.status} does not match its reviews`)
    console.assert(new Date(app.submittedAt).getTime() <= now, `[seed] ${app.id} submitted in the future`)
    let previous = new Date(app.submittedAt).getTime()
    app.reviews.forEach((item, i) => {
      const reviewer = USERS_BY_ID[item.reviewerId]
      const decided = new Date(item.decidedAt).getTime()
      console.assert(item.stage === STAGE_ORDER[i], `[seed] ${app.id} reviews out of order`)
      console.assert(reviewer?.role === item.stage && covers(reviewer, app.division), `[seed] ${app.id} ${item.stage} reviewer out of scope`)
      console.assert(decided > previous && decided <= now, `[seed] ${app.id} ${item.stage} decision date is out of order`)
      console.assert(item.decision === 'approved' || i === app.reviews.length - 1, `[seed] ${app.id} continues after a rejection`)
      previous = decided
    })
  }
}

export function createSeedApplications(): CreditApplication[] {
  const random = createRandom(20261201)
  const drafts = [...handWrittenApplications(), ...COMPANIES.map((spec, index) => generateApplication(spec, index, random))]

  const ordered = drafts.sort((a, b) => a.submittedAt.localeCompare(b.submittedAt))
  const applications: CreditApplication[] = ordered.map((app, index) => ({
    ...app,
    id: `CFA-${new Date(app.submittedAt).getFullYear()}-${String(101 + index).padStart(4, '0')}`,
  }))

  if (import.meta.env.DEV) checkConsistency(applications)
  return applications.reverse()
}
