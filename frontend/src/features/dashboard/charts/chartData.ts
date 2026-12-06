import { isReturned, DIVISIONS } from '@ilgc/credit-domain/workflow'
import type { CreditApplication, ReviewStage } from '@ilgc/credit-domain/credit'

const DAY_MS = 86_400_000
const monthLabel = new Intl.DateTimeFormat('en-GB', { month: 'short' })
const monthLongLabel = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' })

export interface MonthBucket {
  key: string
  label: string
  longLabel: string
}

function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

/** The last `count` calendar months, oldest first, ending with the current month. */
export function lastMonths(count = 6, now = new Date()): MonthBucket[] {
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (count - 1 - index), 1)
    return { key: monthKey(date), label: monthLabel.format(date), longLabel: monthLongLabel.format(date) }
  })
}

/** Final limit granted at level 3, with the moment it was granted. */
export function finalApproval(app: CreditApplication): { limit: number; decidedAt: string } | null {
  const review = app.reviews.find((item) => item.stage === 'vice_chairman' && item.decision === 'approved')
  return review ? { limit: review.recommendedLimit ?? 0, decidedAt: review.decidedAt } : null
}

export interface MonthlyCreditPoint extends MonthBucket {
  requested: number
  submittedCount: number
  approved: number
  approvedCount: number
}

export function monthlyCredit(applications: CreditApplication[], count = 6, now = new Date()): MonthlyCreditPoint[] {
  const points = lastMonths(count, now).map((month) => ({ ...month, requested: 0, submittedCount: 0, approved: 0, approvedCount: 0 }))
  const byKey = new Map(points.map((point) => [point.key, point]))
  for (const app of applications) {
    const submitted = byKey.get(monthKey(new Date(app.submittedAt)))
    if (submitted) {
      submitted.requested += app.amountRequested
      submitted.submittedCount += 1
    }
    const approval = finalApproval(app)
    const granted = approval && byKey.get(monthKey(new Date(approval.decidedAt)))
    if (approval && granted) {
      granted.approved += approval.limit
      granted.approvedCount += 1
    }
  }
  return points
}

export interface MonthlyCreditSummary {
  months: number
  requested: number
  submittedCount: number
  approved: number
  approvedCount: number
  firstMonth: string
  lastMonth: string
}

export function monthlyCreditSummary(applications: CreditApplication[], count = 6, now = new Date()): MonthlyCreditSummary {
  const points = monthlyCredit(applications, count, now)
  return {
    months: count,
    requested: points.reduce((sum, point) => sum + point.requested, 0),
    submittedCount: points.reduce((sum, point) => sum + point.submittedCount, 0),
    approved: points.reduce((sum, point) => sum + point.approved, 0),
    approvedCount: points.reduce((sum, point) => sum + point.approvedCount, 0),
    firstMonth: points[0].longLabel,
    lastMonth: points[points.length - 1].longLabel,
  }
}

export interface TurnaroundStage {
  stage: ReviewStage
  label: string
  averageDays: number | null
  reviewCount: number
}

const STAGE_LABEL: Record<ReviewStage, string> = {
  sales: 'Sales',
  gm: 'General Manager',
  vice_chairman: 'Vice Chairman',
}

/** Average days each desk held an application, from the hand-off it received to its own decision. */
export function turnaround(applications: CreditApplication[]): TurnaroundStage[] {
  const totals: Record<ReviewStage, { days: number; count: number }> = {
    sales: { days: 0, count: 0 },
    gm: { days: 0, count: 0 },
    vice_chairman: { days: 0, count: 0 },
  }
  for (const app of applications) {
    for (let index = 1; index < app.history.length; index++) {
      const event = app.history[index]
      const prior = app.history[index - 1]
      if (event.role === 'customer' || event.role === 'system' || prior.status === 'submitted') continue
      const elapsed = Date.parse(event.at) - Date.parse(prior.at)
      totals[event.role].days += Math.max(0, elapsed) / DAY_MS
      totals[event.role].count++
    }
  }
  return (Object.keys(totals) as ReviewStage[]).map((stage) => ({
    stage,
    label: STAGE_LABEL[stage],
    averageDays: totals[stage].count ? totals[stage].days / totals[stage].count : null,
    reviewCount: totals[stage].count,
  }))
}

export interface DivisionShare {
  division: string
  requested: number
  count: number
}

export function divisionBreakdown(applications: CreditApplication[]): DivisionShare[] {
  return DIVISIONS.map((division) => {
    const apps = applications.filter((app) => app.division === division)
    return { division, requested: apps.reduce((sum, app) => sum + app.amountRequested, 0), count: apps.length }
  }).sort((a, b) => b.requested - a.requested || a.division.localeCompare(b.division))
}

export type OutcomeKey = 'approved' | 'inReview' | 'returned'

export interface OutcomeSlice {
  key: OutcomeKey
  label: string
  count: number
  amount: number
}

/** Approved slices carry the granted limit; the others carry the amount requested. */
export function outcomeBreakdown(applications: CreditApplication[], customer = false): OutcomeSlice[] {
  const slices: Record<OutcomeKey, OutcomeSlice> = {
    approved: { key: 'approved', label: 'Approved', count: 0, amount: 0 },
    inReview: { key: 'inReview', label: 'In review', count: 0, amount: 0 },
    returned: { key: 'returned', label: 'Awaiting revision', count: 0, amount: 0 },
  }
  for (const app of applications) {
    if (app.status === 'draft') continue
    if (app.status === 'approved') {
      slices.approved.count += 1
      slices.approved.amount += finalApproval(app)?.limit ?? 0
    } else if (isReturned(app.status) && (!customer || app.status === 'returned_applicant')) {
      slices.returned.count += 1
      slices.returned.amount += app.amountRequested
    } else {
      slices.inReview.count += 1
      slices.inReview.amount += app.amountRequested
    }
  }
  return [slices.approved, slices.inReview, slices.returned]
}

/** Round axis ticks with the top tick above the maximum. */
export function niceTicks(max: number, target = 4): number[] {
  if (max <= 0) return [0, 1]
  const rough = max / target
  const magnitude = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 2.5, 5, 10].map((factor) => factor * magnitude).find((candidate) => candidate >= rough) ?? 10 * magnitude
  const top = Math.ceil(max / step) * step === max ? max + step : Math.ceil(max / step) * step
  return Array.from({ length: Math.round(top / step) + 1 }, (_, index) => index * step)
}

/** Compact Dhs for axis ticks only: 0, 500K, 1M, 1.5M. */
export function compactDhs(value: number): string {
  if (value >= 1_000_000) return `${Number((value / 1_000_000).toFixed(2))}M`
  if (value >= 1_000) return `${Number((value / 1_000).toFixed(1))}K`
  return String(value)
}
