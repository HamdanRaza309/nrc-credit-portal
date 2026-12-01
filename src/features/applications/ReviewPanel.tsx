import { useState, type FormEvent } from 'react'
import { ArrowLeftRight, Check, CircleCheck, CircleX, X } from 'lucide-react'
import { toast } from 'sonner'
import { PersonAvatar } from '@/components/layout/PersonAvatar'
import { Button, Dialog, Money, Panel, SelectField, TextAreaField, TextField } from '@/components/ui'
import { formatDateTime, formatDhs } from '@/lib/format'
import { USERS } from '@/data/users'
import { APPROVE_LABEL, LEVELS, PAYMENT_MODES, STAGE_TITLE, isWaitingOn, nextStatus, stageAwaiting } from '@/lib/workflow'
import { useCreditStore, useSignedInUser } from '@/store/useCreditStore'
import type { CreditApplication, ReviewStage, UserAccount } from '@/types/credit'

const OBSERVATION_LABEL: Record<ReviewStage, string> = {
  divisional: "Divisional Manager's and Credit Controller observations/recommendations for credit limit and credit period",
  cfo: 'Group CFO observations/recommendations for credit limit and credit period',
  chairman: 'G.M. - CCD and Legal / Chairman / Vice Chairman observations/recommendations for credit limit and credit period',
}

const PERIOD_SUGGESTIONS = ['30 days', '45 days', '60 days', '75 days', '90 days']

function parseAmount(text: string): number | null {
  const digits = text.replace(/[^\d]/g, '')
  return digits ? Number(digits) : null
}

export function ReviewPanel({ application }: { application: CreditApplication }) {
  const user = useSignedInUser()
  const switchUser = useCreditStore((state) => state.switchUser)
  const awaiting = stageAwaiting(application.status)

  if (!awaiting) return <FinalOutcome application={application} />

  if (!isWaitingOn(application, user)) {
    const eligible = USERS.filter((item) => isWaitingOn(application, item))
    return (
      <Panel
        title="Management review"
        id="review"
        className="no-print"
        description={`This application is with the ${LEVELS[awaiting].levelName} desk: ${STAGE_TITLE[awaiting]}. Any of the people below can approve or reject it.`}
      >
        <ul className="flex flex-col gap-2">
          {eligible.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-raised px-4 py-3">
              <span className="flex min-w-0 items-center gap-3">
                <PersonAvatar name={item.name} id={item.id} />
                <span className="min-w-0 leading-tight">
                  <span className="block truncate text-[13px] font-medium">{item.name}</span>
                  <span className="block truncate text-xs text-muted">{item.title}</span>
                </span>
              </span>
              <Button
                variant="outline"
                size="sm"
                icon={<ArrowLeftRight className="size-3.5" strokeWidth={1.75} />}
                onClick={() => {
                  switchUser(item.id)
                  toast(`Signed in as ${item.name}`, { description: item.title })
                }}
              >
                Sign in as {item.name.split(' ')[0]}
              </Button>
            </li>
          ))}
        </ul>
      </Panel>
    )
  }

  return <ReviewForm key={`${application.id}-${awaiting}`} application={application} stage={awaiting} reviewer={user} />
}

function ReviewForm({ application, stage, reviewer }: { application: CreditApplication; stage: ReviewStage; reviewer: UserAccount }) {
  const recordDecision = useCreditStore((state) => state.recordDecision)
  const switchUser = useCreditStore((state) => state.switchUser)
  const previous = application.reviews.at(-1)

  const [observations, setObservations] = useState('')
  const [limitText, setLimitText] = useState(formatDhs(previous?.recommendedLimit ?? application.amountRequested))
  const [creditPeriod, setCreditPeriod] = useState(previous?.creditPeriod ?? '60 days')
  const [modeOfPayment, setModeOfPayment] = useState(previous?.modeOfPayment ?? PAYMENT_MODES[0])
  const [reviewerName, setReviewerName] = useState(reviewer.name)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [rejectOpen, setRejectOpen] = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const [rejectError, setRejectError] = useState('')

  const limit = parseAmount(limitText)

  const handleApprove = (event: FormEvent) => {
    event.preventDefault()
    const nextErrors: Record<string, string> = {}
    if (observations.trim().length < 5) nextErrors.observations = 'Write your observations before approving.'
    if (!limit) nextErrors.limit = 'Enter the credit limit you recommend.'
    if (!creditPeriod.trim()) nextErrors.creditPeriod = 'Enter a credit period.'
    if (!reviewerName.trim()) nextErrors.reviewerName = 'Enter your name to sign off.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    const saved = recordDecision(application.id, {
      decision: 'approved',
      observations: observations.trim(),
      recommendedLimit: limit,
      creditPeriod: creditPeriod.trim(),
      modeOfPayment,
      reviewerName: reviewerName.trim(),
    })
    if (!saved) return toast.error('This application has already moved on. Refresh and try again.')

    const updated = useCreditStore.getState().applications.find((app) => app.id === application.id)!
    const nextReviewer = USERS.find((item) => isWaitingOn(updated, item))
    if (nextStatus(stage, 'approved') === 'approved') {
      toast.success('Application final approved', {
        description: `${application.company.businessName} is accepted with a Dhs ${formatDhs(limit!)} limit.`,
      })
    } else if (nextReviewer) {
      toast.success(`Approved and forwarded to the ${LEVELS[nextReviewer.role].shortLabel}`, {
        description: `Sign in as ${nextReviewer.name} to continue the approval.`,
        action: { label: 'Switch account', onClick: () => switchUser(nextReviewer.id) },
      })
    }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const openReject = () => {
    setRejectReason(observations)
    setRejectError('')
    setRejectOpen(true)
  }

  const handleReject = () => {
    if (rejectReason.trim().length < 5) {
      setRejectError('Give the reason for rejecting. It is shown to everyone on this application.')
      return
    }
    const saved = recordDecision(application.id, {
      decision: 'rejected',
      observations: rejectReason.trim(),
      recommendedLimit: null,
      creditPeriod: '',
      modeOfPayment: '',
      reviewerName: reviewerName.trim() || reviewer.name,
    })
    setRejectOpen(false)
    if (saved) {
      toast.error('Application rejected', { description: 'The workflow has stopped and the reason is logged.' })
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  return (
    <Panel
      id="review"
      className="no-print ring-2 ring-hue/25"
      title={`Your review: ${STAGE_TITLE[stage]}`}
      description="This application is waiting on you. Your decision is signed with your name and the time."
    >
      {application.reviews.length > 0 && (
        <div className="mb-5">
          <p className="text-xs text-muted">Earlier recommendations</p>
          <ul className="mt-2 flex flex-col gap-2">
            {application.reviews.map((review) => (
              <li key={review.stage} className="grid gap-1 rounded-control bg-raised px-3 py-2.5 text-[13px] sm:grid-cols-[1fr_auto] sm:items-center sm:gap-4">
                <span className="min-w-0 truncate font-medium">{STAGE_TITLE[review.stage]}</span>
                <span className="num flex flex-wrap gap-x-3 text-muted">
                  <Money amount={review.recommendedLimit} className="text-ink" />
                  <span>{review.creditPeriod}</span>
                  <span>{review.modeOfPayment}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <form onSubmit={handleApprove} noValidate className="flex flex-col gap-5">
        <TextAreaField
          label={OBSERVATION_LABEL[stage]}
          value={observations}
          onValueChange={setObservations}
          error={errors.observations}
          rows={5}
          required
          placeholder="Payment record, bank references, exposure, and the limit you recommend"
        />

        <div className="grid gap-4 sm:grid-cols-3">
          <TextField
            label={stage === 'chairman' ? 'Final approved credit limit' : 'Recommended credit limit'}
            prefix="Dhs"
            inputMode="numeric"
            value={limitText}
            onValueChange={(text) => {
              const amount = parseAmount(text)
              setLimitText(amount === null ? '' : formatDhs(amount))
            }}
            error={errors.limit}
            hint={`Requested: Dhs ${formatDhs(application.amountRequested)}`}
            required
          />
          <TextField label="Credit period" value={creditPeriod} onValueChange={setCreditPeriod} list="period-suggestions" error={errors.creditPeriod} required />
          <datalist id="period-suggestions">
            {PERIOD_SUGGESTIONS.map((period) => (
              <option key={period} value={period} />
            ))}
          </datalist>
          <SelectField label="Mode of payment" value={modeOfPayment} onValueChange={setModeOfPayment} options={PAYMENT_MODES} />
        </div>

        <div className="grid gap-4 rounded-card bg-raised p-4 sm:grid-cols-[1fr_auto] sm:items-end">
          <TextField label="Name (sign-off)" value={reviewerName} onValueChange={setReviewerName} error={errors.reviewerName} required />
          <p className="text-xs leading-5 text-muted sm:pb-2.5 sm:text-right">
            {reviewer.title}
            <br />
            Approval time is stamped on submit
          </p>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-rule pt-5 sm:flex-row sm:justify-end">
          <Button variant="danger" onClick={openReject} icon={<X className="size-4" strokeWidth={2} />}>
            Reject application
          </Button>
          <Button type="submit" variant="primary" icon={<Check className="size-4" strokeWidth={2} />}>
            {APPROVE_LABEL[stage]}
          </Button>
        </div>
      </form>

      <Dialog
        open={rejectOpen}
        onClose={() => setRejectOpen(false)}
        title="Reject this application?"
        description={`${application.company.businessName} will be marked as rejected and the approval chain stops here. This can't be undone in the demo.`}
      >
        <TextAreaField
          label="Reason for rejection"
          value={rejectReason}
          onValueChange={setRejectReason}
          error={rejectError}
          rows={4}
          required
          placeholder="For example: returned cheques on the bank statement, missing documents"
        />
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => setRejectOpen(false)}>
            Cancel
          </Button>
          <Button className="!bg-negative !text-white hover:!bg-[#a81e23]" onClick={handleReject} icon={<X className="size-4" strokeWidth={2} />}>
            Reject application
          </Button>
        </div>
      </Dialog>
    </Panel>
  )
}

function FinalOutcome({ application }: { application: CreditApplication }) {
  const finalReview = application.reviews.at(-1)
  if (!finalReview) return null
  const approved = application.status === 'approved'

  return (
    <section
      id="review"
      className={`print-break flex flex-col gap-4 rounded-card border px-5 py-4 sm:flex-row sm:items-center sm:justify-between ${approved ? 'border-[#bfe5cb] bg-[#f3fbf5]' : 'border-[#f2c6c2] bg-[#fff6f5]'}`}
    >
      <div className="flex items-start gap-3">
        {approved ? (
          <CircleCheck className="mt-0.5 size-5 flex-none text-positive" strokeWidth={1.75} />
        ) : (
          <CircleX className="mt-0.5 size-5 flex-none text-negative" strokeWidth={1.75} />
        )}
        <div>
          <h2 className="text-[15px] font-semibold">{approved ? 'Credit facility accepted' : 'Application rejected'}</h2>
          <p className="mt-0.5 text-[13px] text-muted">
            {approved ? 'Final approved' : 'Rejected'} by {finalReview.reviewerName}, {STAGE_TITLE[finalReview.stage]}, on {formatDateTime(finalReview.decidedAt)}.
          </p>
          {!approved && <p className="mt-2 max-w-[75ch] text-sm leading-6">Reason: {finalReview.observations}</p>}
        </div>
      </div>
      {approved && (
        <dl className="num flex flex-none gap-6 text-sm sm:text-right">
          <div>
            <dt className="text-xs text-muted">Approved limit</dt>
            <dd className="mt-0.5">
              <Money amount={finalReview.recommendedLimit} bold />
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Period</dt>
            <dd className="mt-0.5">{finalReview.creditPeriod}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Payment</dt>
            <dd className="mt-0.5">{finalReview.modeOfPayment}</dd>
          </div>
        </dl>
      )}
    </section>
  )
}
