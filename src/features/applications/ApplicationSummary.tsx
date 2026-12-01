import type { ReactNode } from 'react'
import { CircleCheck, CircleDashed, FileText } from 'lucide-react'
import { Money, SignatureView } from '@/components/ui'
import { formatDate } from '@/lib/format'
import { DOCUMENTS, FIRM_TYPE_LABEL, UNDERTAKING_CLAUSES, UNDERTAKING_INTRO } from '@/lib/workflow'
import type { CreditApplicationForm } from '@/types/credit'

function Section({ title, item, children }: { title: string; item?: string; children: ReactNode }) {
  return (
    <section className="print-break border-t border-rule px-5 py-5 first:border-t-0">
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h3 className="text-[15px] font-semibold">{title}</h3>
        {item && <span className="flex-none text-xs text-muted">{item}</span>}
      </div>
      {children}
    </section>
  )
}

function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
      {rows.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-xs text-muted">{label}</dt>
          <dd className="mt-0.5 break-words text-sm">{value || <span className="text-muted">-</span>}</dd>
        </div>
      ))}
    </dl>
  )
}

interface Column<Row> {
  label: string
  render: (row: Row) => ReactNode
  align?: 'right'
}

function MiniTable<Row extends { id: string }>({ rows, columns, empty }: { rows: Row[]; columns: Column<Row>[]; empty: string }) {
  if (!rows.length) return <p className="text-[13px] text-muted">{empty}</p>
  return (
    <>
      <div className="hidden overflow-x-auto sm:block">
        <table className="num w-full text-left text-sm">
          <thead>
            <tr className="text-xs text-muted">
              {columns.map((column) => (
                <th key={column.label} className={`pb-2 pr-4 font-normal last:pr-0 ${column.align === 'right' ? 'text-right' : ''}`}>
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-rule">
                {columns.map((column) => (
                  <td key={column.label} className={`py-2.5 pr-4 align-middle last:pr-0 ${column.align === 'right' ? 'text-right' : ''}`}>
                    {column.render(row) || <span className="text-muted">-</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="flex flex-col gap-2 sm:hidden">
        {rows.map((row) => (
          <li key={row.id} className="rounded-card bg-raised px-4 py-3">
            {columns.map((column) => (
              <div key={column.label} className="flex items-baseline justify-between gap-4 py-0.5 text-sm">
                <span className="text-xs text-muted">{column.label}</span>
                <span className="min-w-0 text-right">{column.render(row) || '-'}</span>
              </div>
            ))}
          </li>
        ))}
      </ul>
    </>
  )
}

export function ApplicationSummary({ form }: { form: CreditApplicationForm }) {
  const { company, undertaking, sales } = form
  const attachedCount = DOCUMENTS.filter((doc) => form.documents[doc.key]).length

  return (
    <div className="rounded-card border border-line bg-surface">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-line px-5 py-4">
        <div>
          <p className="text-[15px] font-semibold">Application for Credit Facility</p>
          <p className="mt-0.5 text-xs text-muted">To National Readymix Concrete Co. L.L.C, P.O. Box 10631, Rashidiya, Dubai</p>
        </div>
        <p className="text-right text-xs leading-5 text-muted">
          Document code <span className="font-mono text-ink">QMS-NRC/CCFAF-F06</span>
          <br />
          Effective date 12 Dec 2024
        </p>
      </header>

      <Section title="Request">
        <Facts
          rows={[
            ['Date', formatDate(form.applicationDate)],
            ['Credit facility requested', <Money key="amount" amount={form.amountRequested} bold />],
            ['For purchase from division', form.division],
          ]}
        />
      </Section>

      <Section title="Company profile" item="Items 1 to 7">
        <Facts
          rows={[
            ['Business name', company.businessName],
            ['Nature of business', company.natureOfBusiness],
            ['Address', [company.address, company.emirate].filter(Boolean).join(', ')],
            ['P.O. Box', company.poBox],
            ['Telephone', company.tel],
            ['Fax', company.fax],
            ['Email', company.email],
            ['Type of firm', FIRM_TYPE_LABEL[company.firmType]],
            ['Established in', company.establishedYear],
            ['Estimated annual sales', company.estimatedAnnualSales ? `Dhs ${company.estimatedAnnualSales}` : ''],
            ['Trade license no.', company.tradeLicenseNo],
            ['Trade license valid up to', company.tradeLicenseExpiry ? formatDate(company.tradeLicenseExpiry) : ''],
            ["Sponsor's name", company.sponsorName],
            ["Sponsor's address", company.sponsorAddress],
          ]}
        />
      </Section>

      <Section title="Partners and directors" item="Item 8">
        <MiniTable
          rows={form.partners}
          empty="No partners listed."
          columns={[
            { label: 'Name', render: (row) => row.name },
            { label: 'Nationality', render: (row) => row.nationality },
            { label: 'Position', render: (row) => row.position },
          ]}
        />
      </Section>

      <Section title="Bank details" item="Item 9">
        <MiniTable
          rows={form.banks}
          empty="No bank accounts listed."
          columns={[
            { label: "Bank's name", render: (row) => row.bankName },
            { label: 'Branch', render: (row) => row.branch },
            { label: 'Account no.', render: (row) => <span className="font-mono text-[13px]">{row.accountNo}</span>, align: 'right' },
          ]}
        />
      </Section>

      <Section title="Trade references" item="Item 10">
        <MiniTable
          rows={form.tradeReferences}
          empty="No trade references given."
          columns={[
            { label: "Supplier's name", render: (row) => row.supplier },
            { label: 'Tel. no.', render: (row) => row.tel },
            { label: 'Fax no.', render: (row) => row.fax },
            { label: 'Credit limit allowed', render: (row) => (row.creditLimit ? `Dhs ${row.creditLimit}` : ''), align: 'right' },
            { label: 'Period of credit', render: (row) => row.creditPeriod, align: 'right' },
          ]}
        />
      </Section>

      <Section title="Authorized signatories" item="Item 11">
        <MiniTable
          rows={form.signatories}
          empty="No signatories listed."
          columns={[
            { label: 'Name', render: (row) => row.name },
            { label: 'Position', render: (row) => row.position },
            { label: 'Cheque / LPO', render: (row) => row.chequeOrLpo },
            { label: 'Specimen signature', render: (row) => <SignatureView path={row.specimen} className="ml-auto h-9 w-28 sm:ml-0" /> },
          ]}
        />
      </Section>

      <Section title="Subsidiary and affiliate companies in UAE" item="Item 12">
        <MiniTable
          rows={form.affiliates}
          empty="No subsidiary or affiliate companies."
          columns={[
            { label: 'Name', render: (row) => row.name },
            { label: 'Type of business', render: (row) => row.businessType },
            { label: 'P.O. Box', render: (row) => row.poBox },
            { label: 'Tel. no.', render: (row) => row.tel },
            { label: 'Fax no.', render: (row) => row.fax },
          ]}
        />
      </Section>

      <Section title="Terms and undertaking" item="Item 13">
        <Facts rows={[['Terms of payment applied for', undertaking.paymentTerms]]} />
        <p className="mt-4 text-[13px] leading-5 text-muted">{UNDERTAKING_INTRO}</p>
        <ol className="mt-2 flex flex-col gap-1.5 text-[13px] leading-5">
          {UNDERTAKING_CLAUSES.map((clause, index) => (
            <li key={clause} className="flex gap-2">
              <span className="w-4 flex-none font-medium">{String.fromCharCode(65 + index)}.</span>
              <span>{clause}</span>
            </li>
          ))}
        </ol>
        <div className="mt-4 grid gap-4 rounded-card bg-raised px-4 py-3.5 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.4fr_auto] lg:items-end">
          {[
            ['Name', undertaking.signerName],
            ['Title', undertaking.signerTitle],
            ['Company', undertaking.signerCompany],
          ].map(([label, value]) => (
            <div key={label} className="min-w-0">
              <p className="text-xs text-muted">{label}</p>
              <p className="mt-0.5 text-sm">{value || <span className="text-muted">-</span>}</p>
            </div>
          ))}
          <div>
            <p className="text-xs text-muted">{undertaking.agreed ? 'Agreed and signed' : 'Not yet agreed'}</p>
            <SignatureView path={undertaking.signature} className="h-10 w-32" />
          </div>
        </div>
      </Section>

      <Section title="Documents included" item={`${attachedCount} of ${DOCUMENTS.length} attached`}>
        <ul className="grid gap-x-8 gap-y-2 sm:grid-cols-2">
          {DOCUMENTS.map((doc) => {
            const file = form.documents[doc.key]
            return (
              <li key={doc.key} className="flex items-start gap-2.5 text-sm">
                {file ? (
                  <CircleCheck className="mt-0.5 size-4 flex-none text-positive" strokeWidth={1.75} aria-label="Attached" />
                ) : (
                  <CircleDashed className="mt-0.5 size-4 flex-none text-negative" strokeWidth={1.75} aria-label="Missing" />
                )}
                <span className="min-w-0">
                  <span className="block">{doc.label}</span>
                  <span className={`flex items-center gap-1 text-xs ${file ? 'text-muted' : 'text-negative'}`}>
                    {file ? (
                      <>
                        <FileText className="size-3" strokeWidth={1.75} />
                        <span className="truncate">{file.fileName}</span>
                      </>
                    ) : (
                      'Missing'
                    )}
                  </span>
                </span>
              </li>
            )
          })}
        </ul>
      </Section>

      <Section title="For official use: dealing sales staff">
        <p className="text-xs text-muted">Comments and recommendation for credit limit and credit period</p>
        <p className="mt-1 whitespace-pre-line text-sm leading-6">{sales.comments || <span className="text-muted">-</span>}</p>
        <div className="mt-4 flex flex-wrap items-end gap-x-10 gap-y-3">
          <Facts rows={[['Sales staff', sales.staffName]]} />
          <Facts rows={[['Date', formatDate(sales.date)]]} />
          <div>
            <p className="text-xs text-muted">Signature</p>
            <SignatureView path={sales.signature} className="h-10 w-32" />
          </div>
        </div>
      </Section>
    </div>
  )
}
