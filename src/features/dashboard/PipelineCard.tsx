import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { ChevronRight } from 'lucide-react'
import { Money, Panel } from '@/components/ui'
import { formatDhs, waitingFor } from '@/lib/format'
import { SPRING_UI } from '@/lib/motion'
import type { UserRole } from '@/types/credit'
import { waitingSince } from '@/lib/workflow'
import { finalLimit, type PipelineStage, type useDashboardData } from './useDashboardData'

// Neutrals darken as credit moves up the chain; the viewer's own stage takes the one hue.
const STAGE_TONE: Record<PipelineStage['key'], string> = {
  divisional: '#b4b4b2',
  cfo: '#8a8a88',
  chairman: '#5c5c5a',
  approved: '#141414',
}
const HUE = '#1d5fbf'

function isMine(stage: PipelineStage['key'], role: UserRole): boolean {
  return role === 'sales' ? stage === 'approved' : stage === role
}

export function PipelineCard({ role, data }: { role: UserRole; data: ReturnType<typeof useDashboardData> }) {
  const { pipeline, rejected, totals } = data
  const chainTotal = pipeline.reduce((total, stage) => total + stage.amount, 0)

  return (
    <Panel
      title="Credit in the approval chain"
      description="Requested amounts, by the desk each application is sitting with"
      className="flex flex-col"
      bodyClassName="flex flex-1 flex-col px-5 pb-5 pt-4"
    >
      <p className="num text-[13px] text-muted">
        <span className="text-[22px] font-semibold leading-8 tracking-[-0.01em] text-ink">Dhs {formatDhs(chainTotal)}</span>
        <span className="ml-2">across {pipeline.reduce((n, s) => n + s.applications.length, 0)} live and approved applications</span>
      </p>

      <div className="mt-4 flex h-3 gap-[2px] overflow-hidden rounded-full bg-raised" role="img" aria-label="Share of requested credit at each stage">
        {pipeline.map((stage) => (
          <motion.div
            key={stage.key}
            className="h-full"
            initial={{ flexGrow: 0 }}
            animate={{ flexGrow: stage.amount, backgroundColor: isMine(stage.key, role) ? HUE : STAGE_TONE[stage.key] }}
            transition={SPRING_UI}
            style={{ flexBasis: 0, flexShrink: 0 }}
          />
        ))}
      </div>

      <ol className="mb-5 mt-5 grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] sm:gap-x-3">
        {pipeline.map((stage, index) => {
          const mine = isMine(stage.key, role)
          const oldest = stage.applications.map(waitingSince).sort()[0]
          const approvedLimits = stage.applications.reduce((sum, app) => sum + (finalLimit(app) ?? 0), 0)
          return (
            <Fragment key={stage.key}>
              {index > 0 && <ChevronRight className="mt-0.5 hidden size-4 text-[#a8a8a8] sm:block" strokeWidth={1.5} aria-hidden />}
              <li className="min-w-0">
                <p className="flex items-center gap-2 text-[13px]">
                  <span className="size-2 flex-none rounded-full" style={{ backgroundColor: mine ? HUE : STAGE_TONE[stage.key] }} aria-hidden />
                  <span className={`truncate ${mine ? 'font-medium text-hue' : 'text-ink'}`}>{stage.label}</span>
                </p>
                <p className="num mt-2 text-lg font-medium leading-6">
                  {stage.applications.length}
                  <span className="ml-1 text-xs font-normal text-muted">{stage.applications.length === 1 ? 'application' : 'applications'}</span>
                </p>
                <Money amount={stage.amount} className="mt-0.5 block text-[13px]" />
                <p className="num mt-1 text-xs text-muted">
                  {stage.key === 'approved'
                    ? `Dhs ${formatDhs(approvedLimits)} granted`
                    : oldest
                      ? `Oldest waiting ${waitingFor(oldest)}`
                      : 'Clear'}
                </p>
                {stage.applications.length > 0 && (
                  <ul className="mt-2.5 hidden flex-col gap-1 sm:flex">
                    {stage.applications.slice(0, 2).map((app) => (
                      <li key={app.id} className="min-w-0">
                        <Link to={`/applications/${app.id}`} className="block truncate text-xs text-ink underline-offset-2 hover:underline">
                          {app.company.businessName}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            </Fragment>
          )
        })}
      </ol>

      <p className="num mt-auto border-t border-rule pt-4 text-xs text-muted">
        {rejected.length
          ? `${rejected.length} rejected ${rejected.length === 1 ? 'application has' : 'applications have'} left the chain (Dhs ${formatDhs(totals.rejected)} requested).`
          : 'No applications have been rejected.'}
      </p>
    </Panel>
  )
}
