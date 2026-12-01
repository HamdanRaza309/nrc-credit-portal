import { useMemo } from 'react'
import type { CreditApplication, ReviewStage } from '@/types/credit'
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

  if (stages.every((stage) => stage.reviewCount === 0)) {
    return <p className="text-[13px] text-muted">No decisions yet, so there is no turnaround to measure.</p>
  }

  return (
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
  )
}
