import { visibleStatus } from '@ilgc/credit-domain/workflow'
import type { ApplicationStatus, UserRole } from '@ilgc/credit-domain/credit'

const STATUS_CLASS: Record<ApplicationStatus, string> = {
  draft: 'bg-raised text-muted',
  submitted: 'bg-hue-soft text-hue',
  sales_review: 'bg-pill-neutral-bg text-pill-neutral-ink',
  gm_review: 'bg-pill-neutral-bg text-pill-neutral-ink',
  vc_review: 'bg-pill-neutral-bg text-pill-neutral-ink',
  approved: 'bg-pill-positive-bg text-pill-positive-ink',
  returned_sales: 'bg-pill-warning-bg text-pill-warning-ink',
  returned_gm: 'bg-pill-warning-bg text-pill-warning-ink',
  returned_applicant: 'bg-pill-warning-bg text-pill-warning-ink',

}

interface StatusPillProps {
  status: ApplicationStatus
  role: UserRole
  waitingOnMe?: boolean
}

export function StatusPill({ status, role, waitingOnMe = false }: StatusPillProps) {
  const tone = waitingOnMe ? 'bg-hue-soft text-hue' : STATUS_CLASS[status]
  return (
    <span className={`inline-flex h-6 flex-none items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-medium ${tone}`}>
      {waitingOnMe && <span className="size-1.5 rounded-full bg-hue" aria-hidden />}
      {visibleStatus(status, role)}
    </span>
  )
}
