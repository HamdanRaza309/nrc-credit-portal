import { useMemo } from 'react'
import { formatDhs } from '@ilgc/credit-domain/format'
import type { CreditApplication } from '@ilgc/credit-domain/credit'
import { BarList } from './BarList'
import { divisionBreakdown } from './chartData'

const HUE = '#1d5fbf'
const INK = '#141414'
const GREY = '#b4b4b2'

interface DivisionBreakdownProps {
  applications: CreditApplication[]
  /** Divisions drawn in the hue (the viewer's own); otherwise the top division is drawn in ink. */
  highlightDivisions?: string[]
}

export function DivisionBreakdown({ applications, highlightDivisions }: DivisionBreakdownProps) {
  const shares = useMemo(() => {
    const all = divisionBreakdown(applications)
    // A viewer scoped to some divisions only sees those rows, not zero rows for the rest.
    return highlightDivisions?.length ? all.filter((share) => highlightDivisions.includes(share.division)) : all
  }, [applications, highlightDivisions])

  return (
    <BarList
      thickness={6}
      rows={shares.map((share, index) => {
        const color = highlightDivisions?.length
          ? highlightDivisions.includes(share.division)
            ? HUE
            : GREY
          : index === 0 && share.requested > 0
            ? INK
            : GREY
        return {
          key: share.division,
          label: share.division,
          value: share.requested,
          valueLabel: `Dhs ${formatDhs(share.requested)}`,
          meta: `${share.count} ${share.count === 1 ? 'application' : 'applications'}`,
          color,
          ariaLabel: `${share.division}: Dhs ${formatDhs(share.requested)} requested across ${share.count} applications`,
        }
      })}
    />
  )
}
