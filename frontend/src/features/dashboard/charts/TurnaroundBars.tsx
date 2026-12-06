import { useMemo } from 'react'
import { DESK_SLA_DAYS, LEVELS, REVIEW_STAGES, deskForStatus, isOverdue } from '@ilgc/credit-domain/workflow'
import type { CreditApplication, ReviewStage } from '@ilgc/credit-domain/credit'
import { BarList } from './BarList'
import { turnaround } from './chartData'

const HUE = '#1d5fbf'
const INK = '#141414'

interface TurnaroundBarsProps {
  applications: CreditApplication[]
  highlightStage?: ReviewStage
}

function formatDays(days: number): string {
  return `${days.toFixed(1)} ${days.toFixed(1) === '1.0' ? 'day' : 'days'}`
}

export function TurnaroundBars({ applications, highlightStage }: TurnaroundBarsProps) {
  const stages = useMemo(() => turnaround(applications), [applications])
  const waiting = useMemo(
    () =>
      REVIEW_STAGES.map((stage) => {
        const atDesk = applications.filter((app) => deskForStatus(app.status) === stage)
        return { stage, count: atDesk.length, overdue: atDesk.filter(isOverdue).length }
      }),
    [applications],
  )

  if (stages.every((stage) => stage.reviewCount === 0)) {
    return <p className="text-[13px] text-muted">No decisions yet, so there is no turnaround to measure.</p>
  }

  return (
    <div className="flex flex-col">
      <BarList
        rows={stages.map((stage) => ({
          key: stage.stage,
          label: stage.label,
          value: stage.averageDays,
          valueLabel: stage.averageDays === null ? <span className="text-muted">-</span> : formatDays(stage.averageDays),
          meta: `${stage.reviewCount} ${stage.reviewCount === 1 ? 'review' : 'reviews'}`,
          color: stage.stage === highlightStage ? HUE : INK,
          ariaLabel:
            stage.averageDays === null
              ? `${stage.label}: no decisions yet`
              : `${stage.label}: ${formatDays(stage.averageDays)} on average over ${stage.reviewCount} reviews`,
        }))}
      />
      <div className="mt-5 border-t border-rule pt-4">
        <p className="text-xs text-muted">Waiting right now</p>
        <ul className="mt-2 flex flex-col gap-1.5">
          {waiting.map((row) => (
            <li key={row.stage} className="flex items-baseline justify-between gap-4 text-[13px]">
              <span className={row.stage === highlightStage ? 'text-hue' : 'text-ink'}>{LEVELS[row.stage].shortLabel}</span>
              <span className="num text-muted">
                <span className={row.count ? 'text-ink' : ''}>{row.count} waiting</span>
                {' · '}
                <span className={row.overdue > 0 ? 'font-medium text-negative' : ''}>{row.overdue} overdue</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted">Target is {DESK_SLA_DAYS} days per desk.</p>
      </div>
    </div>
  )
}
