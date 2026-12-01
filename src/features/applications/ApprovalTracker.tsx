import { motion } from 'motion/react'
import { Check, Clock3, X } from 'lucide-react'
import { formatDate, waitingFor } from '@/lib/format'
import { LEVELS, REVIEW_STAGES, STAGE_SHORT, stageAwaiting } from '@/lib/workflow'
import type { CreditApplication } from '@/types/credit'

type StepState = 'done' | 'current' | 'rejected' | 'upcoming' | 'skipped' | 'accepted'

interface Step {
  key: string
  title: string
  detail: string
  state: StepState
}

function buildSteps(app: CreditApplication): Step[] {
  const awaiting = stageAwaiting(app.status)
  const rejectedAt = app.reviews.find((review) => review.decision === 'rejected')?.stage
  const steps: Step[] = [
    { key: 'sales', title: 'Sales submitted', detail: `${app.submittedBy} · ${formatDate(app.submittedAt)}`, state: 'done' },
  ]

  for (const stage of REVIEW_STAGES) {
    const review = app.reviews.find((item) => item.stage === stage)
    const lastDecision = app.reviews.at(-1)?.decidedAt ?? app.submittedAt
    let state: StepState = 'upcoming'
    let detail = LEVELS[stage].levelName
    if (review) {
      state = review.decision === 'approved' ? 'done' : 'rejected'
      detail = `${review.reviewerName} · ${formatDate(review.decidedAt)}`
    } else if (awaiting === stage) {
      state = 'current'
      detail = `On this desk, waiting ${waitingFor(lastDecision)}`
    } else if (rejectedAt) {
      state = 'skipped'
      detail = 'Not reached'
    }
    steps.push({ key: stage, title: STAGE_SHORT[stage], detail, state })
  }

  const finalState: StepState = app.status === 'approved' ? 'accepted' : app.status === 'rejected' ? 'rejected' : 'upcoming'
  const finalDetail = app.status === 'approved' ? 'Credit facility accepted' : app.status === 'rejected' ? 'Workflow stopped' : 'Pending'
  steps.push({ key: 'final', title: 'Final status', detail: finalDetail, state: finalState })
  return steps
}

const DOT_CLASS: Record<StepState, string> = {
  done: 'bg-primary text-white',
  accepted: 'bg-positive text-white',
  current: 'bg-surface text-hue ring-2 ring-hue',
  rejected: 'bg-negative text-white',
  upcoming: 'bg-surface text-[#9a9a9a] ring-1 ring-control',
  skipped: 'bg-raised text-[#9a9a9a] ring-1 ring-line',
}

function StepIcon({ state, index }: { state: StepState; index: number }) {
  if (state === 'done' || state === 'accepted') return <Check className="size-3.5" strokeWidth={2.5} />
  if (state === 'rejected') return <X className="size-3.5" strokeWidth={2.5} />
  if (state === 'current') return <Clock3 className="size-3.5" strokeWidth={2} />
  return <span className="num text-[11px] font-medium">{index + 1}</span>
}

const isFilled = (state: StepState) => state === 'done' || state === 'accepted' || state === 'rejected'

export function ApprovalTracker({ application }: { application: CreditApplication }) {
  const steps = buildSteps(application)

  return (
    <ol className="grid gap-0 md:grid-cols-5" aria-label="Approval progress">
      {steps.map((step, index) => {
        const next = steps[index + 1]
        const lineFilled = next ? isFilled(step.state) && (isFilled(next.state) || next.state === 'current') : false
        return (
          <li key={step.key} className="relative flex gap-3 pb-6 last:pb-0 md:flex-col md:gap-3 md:pb-0 md:pr-4">
            {next && (
              <>
                {/* connector: vertical on phone, horizontal from md */}
                <span className="absolute left-[13px] top-7 h-[calc(100%-28px)] w-0.5 bg-line md:left-7 md:top-[13px] md:h-0.5 md:w-[calc(100%-28px)]" aria-hidden />
                <motion.span
                  className="absolute left-[13px] top-7 h-[calc(100%-28px)] w-0.5 origin-top bg-primary md:left-7 md:top-[13px] md:h-0.5 md:w-[calc(100%-28px)] md:origin-left"
                  initial={{ scale: 0 }}
                  animate={{ scale: lineFilled ? 1 : 0 }}
                  transition={{ type: 'spring', bounce: 0, duration: 0.5, delay: 0.08 * index }}
                  aria-hidden
                />
              </>
            )}
            <motion.span
              className={`relative z-10 flex size-7 flex-none items-center justify-center rounded-full ${DOT_CLASS[step.state]}`}
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', bounce: 0, duration: 0.4, delay: 0.08 * index }}
            >
              <StepIcon state={step.state} index={index} />
            </motion.span>
            <div className="min-w-0 pt-0.5 md:pt-0">
              <p
                className={`text-[13px] font-medium leading-5 ${step.state === 'current' ? 'text-hue' : step.state === 'rejected' ? 'text-negative' : step.state === 'accepted' ? 'text-positive' : step.state === 'upcoming' || step.state === 'skipped' ? 'text-muted' : 'text-ink'}`}
              >
                {step.title}
              </p>
              <p className="mt-0.5 text-xs leading-4 text-muted">{step.detail}</p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
