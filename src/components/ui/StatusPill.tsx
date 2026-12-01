import { STATUS_LABEL } from '@/lib/workflow'
import type { ApplicationStatus } from '@/types/credit'

const STATUS_CLASS: Record<ApplicationStatus, string> = {
  pending_l1: 'bg-pill-neutral-bg text-pill-neutral-ink',
  pending_cfo: 'bg-pill-neutral-bg text-pill-neutral-ink',
  pending_chairman: 'bg-pill-neutral-bg text-pill-neutral-ink',
  approved: 'bg-pill-positive-bg text-pill-positive-ink',
  rejected: 'bg-pill-negative-bg text-pill-negative-ink',
}

interface StatusPillProps {
  status: ApplicationStatus
  waitingOnMe?: boolean
}

export function StatusPill({ status, waitingOnMe = false }: StatusPillProps) {
  const tone = waitingOnMe ? 'bg-hue-soft text-hue' : STATUS_CLASS[status]
  return (
    <span className={`inline-flex h-6 flex-none items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-medium ${tone}`}>
      {waitingOnMe && <span className="size-1.5 rounded-full bg-hue" aria-hidden />}
      {waitingOnMe ? 'Waiting on you' : STATUS_LABEL[status]}
    </span>
  )
}
