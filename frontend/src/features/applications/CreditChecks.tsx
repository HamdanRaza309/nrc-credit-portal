import { CircleAlert, CircleCheck, CircleX } from 'lucide-react'
import { Panel } from '@/components/ui'
import { formatDate } from '@ilgc/credit-domain/format'
import { DOCUMENTS } from '@ilgc/credit-domain/workflow'
import type { CreditApplication } from '@ilgc/credit-domain/credit'

type Level = 'pass' | 'warn' | 'fail'

interface Check {
  label: string
  detail: string
  level: Level
}

const DAY_MS = 86_400_000

function runChecks(app: CreditApplication, now = Date.now()): Check[] {
  const checks: Check[] = []
  const { company } = app

  const expiry = company.tradeLicenseExpiry ? new Date(company.tradeLicenseExpiry).getTime() : NaN
  const daysLeft = Math.floor((expiry - now) / DAY_MS)
  checks.push(
    Number.isNaN(expiry)
      ? { label: 'Trade license', detail: 'No expiry date given', level: 'fail' }
      : daysLeft < 0
        ? { label: 'Trade license', detail: `Expired on ${formatDate(company.tradeLicenseExpiry)}`, level: 'fail' }
        : daysLeft < 90
          ? { label: 'Trade license', detail: `Expires in ${daysLeft} days`, level: 'warn' }
          : { label: 'Trade license', detail: `Valid until ${formatDate(company.tradeLicenseExpiry)}`, level: 'pass' },
  )

  const missing = DOCUMENTS.filter((doc) => !app.documents[doc.key])
  checks.push(
    missing.length === 0
      ? { label: 'Documents', detail: `All ${DOCUMENTS.length} attached`, level: 'pass' }
      : {
          label: 'Documents',
          detail: `${missing.length} missing: ${missing.map((doc) => doc.label.replace(/^Copy of valid /, '')).join(', ')}`,
          level: app.documents.securityCheque ? 'warn' : 'fail',
        },
  )

  const years = new Date(now).getFullYear() - Number(company.establishedYear)
  if (company.establishedYear && !Number.isNaN(years)) {
    checks.push(
      years < 3
        ? { label: 'Time in business', detail: `${years < 1 ? 'Under a year' : `${years} ${years === 1 ? 'year' : 'years'}`}, established ${company.establishedYear}`, level: 'warn' }
        : { label: 'Time in business', detail: `${years} years, established ${company.establishedYear}`, level: 'pass' },
    )
  }

  const annualSales = Number(company.estimatedAnnualSales.replace(/[^\d]/g, ''))
  if (annualSales > 0) {
    const share = (app.amountRequested / annualSales) * 100
    checks.push({
      label: 'Request against annual sales',
      detail: `${share.toFixed(1)}% of estimated annual sales`,
      level: share > 15 ? 'fail' : share > 7.5 ? 'warn' : 'pass',
    })
  }

  checks.push(
    app.tradeReferences.length
      ? { label: 'Trade references', detail: `${app.tradeReferences.length} supplier ${app.tradeReferences.length === 1 ? 'reference' : 'references'}`, level: 'pass' }
      : { label: 'Trade references', detail: 'None given', level: 'warn' },
  )

  return checks
}

const ICON: Record<Level, { icon: typeof CircleCheck; className: string; label: string }> = {
  pass: { icon: CircleCheck, className: 'text-positive', label: 'Passed' },
  warn: { icon: CircleAlert, className: 'text-pill-warning-ink', label: 'Needs attention' },
  fail: { icon: CircleX, className: 'text-negative', label: 'Failed' },
}

/** Automatic checks on the submitted form, to support the credit decision. */
export function CreditChecks({ application }: { application: CreditApplication }) {
  const checks = runChecks(application)
  const flagged = checks.filter((check) => check.level !== 'pass').length

  return (
    <Panel
      title="Credit checks"
      description={flagged ? `${flagged} of ${checks.length} need a closer look` : `All ${checks.length} checks passed`}
      className="print-break"
    >
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
        {checks.map((check) => {
          const { icon: Icon, className, label } = ICON[check.level]
          return (
            <li key={check.label} className="flex items-start gap-2.5">
              <Icon className={`mt-0.5 size-4 flex-none ${className}`} strokeWidth={1.75} aria-label={label} />
              <div className="min-w-0 leading-5">
                <p className="text-[13px] font-medium">{check.label}</p>
                <p className="text-[13px] text-muted">{check.detail}</p>
              </div>
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}
