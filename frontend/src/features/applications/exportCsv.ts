import { visibleStatus } from '@ilgc/credit-domain/workflow'
import type { CreditApplication, UserRole } from '@ilgc/credit-domain/credit'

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
]

function cell(value: string | number | null | undefined): string {
  const text = value === null || value === undefined ? '' : String(value)
  // Quote every cell and neutralise spreadsheet formulas.
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text
  return `"${safe.replace(/"/g, '""')}"`
}

export function downloadApplicationsCsv(applications: CreditApplication[], role: UserRole) {
  const rows = applications.map((app) => {
    const last = app.reviews.at(-1)
    const final = app.status === 'approved' ? last : undefined
    return [
      app.id,
      app.company.businessName,
      app.division,
      app.company.emirate,
      app.amountRequested,
      visibleStatus(app.status, role),
      app.submittedAt.slice(0, 10),
      app.submittedBy,
      final?.recommendedLimit ?? '',
      final?.creditPeriod ?? '',
      final?.modeOfPayment ?? '',
      ...(role === 'customer' ? [] : [last ? last.reviewerName + ' (' + last.reviewerTitle + ')' : '']),

    ]
  })
  const headers = role === 'customer' ? HEADERS : [...HEADERS, 'Last decision by']
  const csv = [headers, ...rows].map((row) => row.map(cell).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `credit-applications-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}
