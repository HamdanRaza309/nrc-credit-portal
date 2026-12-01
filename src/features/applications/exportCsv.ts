import { STATUS_LABEL } from '@/lib/workflow'
import type { CreditApplication } from '@/types/credit'

const HEADERS = [
  'Application ID',
  'Business name',
  'Division',
  'Emirate',
  'Requested (Dhs)',
  'Status',
  'Submitted',
  'Submitted by',
  'Final limit (Dhs)',
  'Credit period',
  'Mode of payment',
  'Last decision by',
]

function cell(value: string | number | null | undefined): string {
  const text = value === null || value === undefined ? '' : String(value)
  // Quote every cell and neutralise spreadsheet formulas.
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text
  return `"${safe.replace(/"/g, '""')}"`
}

export function downloadApplicationsCsv(applications: CreditApplication[]) {
  const rows = applications.map((app) => {
    const last = app.reviews.at(-1)
    const final = app.status === 'approved' ? last : undefined
    return [
      app.id,
      app.company.businessName,
      app.division,
      app.company.emirate,
      app.amountRequested,
      STATUS_LABEL[app.status],
      app.submittedAt.slice(0, 10),
      app.submittedBy,
      final?.recommendedLimit ?? '',
      final?.creditPeriod ?? '',
      final?.modeOfPayment ?? '',
      last ? `${last.reviewerName} (${last.reviewerTitle})` : '',
    ]
  })
  const csv = [HEADERS, ...rows].map((row) => row.map(cell).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `credit-applications-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}
