import { formatDhs } from '@/lib/format'
import type { UserRole } from '@/types/credit'
import type { useDashboardData } from './useDashboardData'

interface KpiStripProps {
  role: UserRole
  data: ReturnType<typeof useDashboardData>
}

interface Kpi {
  label: string
  value: number
  note: string
  highlight?: boolean
}

export function KpiStrip({ role, data }: KpiStripProps) {
  const { applications, waitingOnMe, inReview, approved, rejected, totals } = data
  const isSales = role === 'sales'

  const kpis: Kpi[] = [
    { label: 'Total applications', value: applications.length, note: `Dhs ${formatDhs(totals.requested)} requested` },
    isSales
      ? { label: 'In review', value: inReview.length, note: `Dhs ${formatDhs(totals.inReview)} with approvers` }
      : {
          label: 'Pending my approval',
          value: waitingOnMe.length,
          note: waitingOnMe.length ? `Dhs ${formatDhs(totals.waitingOnMe)} to decide` : 'Nothing waiting on you',
          highlight: waitingOnMe.length > 0,
        },
    { label: 'Fully approved', value: approved.length, note: `Dhs ${formatDhs(totals.approvedLimits)} in approved limits` },
    { label: 'Rejected', value: rejected.length, note: rejected.length ? `Dhs ${formatDhs(totals.rejected)} declined` : 'None declined' },
  ]

  return (
    <section aria-label="Summary" className="grid grid-cols-2 overflow-hidden rounded-card border border-line bg-surface lg:grid-cols-4">
      {kpis.map((kpi, index) => (
        <div
          key={kpi.label}
          className={`flex flex-col gap-1 px-5 py-4 ${index % 2 === 1 ? 'border-l border-line' : ''} ${index >= 2 ? 'border-t border-line lg:border-t-0' : ''} ${index === 2 ? 'lg:border-l' : ''}`}
        >
          <p className="text-[13px] text-muted">{kpi.label}</p>
          <p className={`num text-[28px] font-medium leading-9 tracking-[-0.01em] ${kpi.highlight ? 'text-hue' : kpi.value === 0 ? 'text-muted' : 'text-ink'}`}>
            {kpi.value}
          </p>
          <p className="num text-xs text-muted lg:truncate">{kpi.note}</p>
        </div>
      ))}
    </section>
  )
}
