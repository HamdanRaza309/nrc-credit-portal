import { Money, SignatureView } from '@/components/ui'
import { formatDate, formatDateTime } from '@/lib/format'
import { STAGE_TITLE } from '@/lib/workflow'
import type { ApprovalStageData, CreditApplication } from '@/types/credit'

function RecommendationFigures({ review }: { review: ApprovalStageData }) {
  return (
    <dl className="mt-3 grid grid-cols-3 gap-3 rounded-control bg-raised px-3 py-2.5">
      <div className="min-w-0">
        <dt className="text-[11px] text-muted">Credit limit</dt>
        <dd className="mt-0.5 text-[13px] leading-[18px]">
          <Money amount={review.recommendedLimit} />
        </dd>
      </div>
      <div className="min-w-0">
        <dt className="text-[11px] text-muted">Credit period</dt>
        <dd className="mt-0.5 text-[13px] leading-[18px]">{review.creditPeriod || <span className="text-muted">-</span>}</dd>
      </div>
      <div className="min-w-0">
        <dt className="text-[11px] text-muted">Mode of payment</dt>
        <dd className="mt-0.5 text-[13px] leading-[18px]">{review.modeOfPayment || <span className="text-muted">-</span>}</dd>
      </div>
    </dl>
  )
}

export function ReviewEntry({ review }: { review: ApprovalStageData }) {
  const rejected = review.decision === 'rejected'
  return (
    <article className="py-4 first:pt-0 last:pb-0">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium leading-5">{STAGE_TITLE[review.stage]}</p>
        <span
          className={`inline-flex h-5 flex-none items-center rounded-full px-2 text-[11px] font-medium ${rejected ? 'bg-pill-negative-bg text-pill-negative-ink' : 'bg-pill-positive-bg text-pill-positive-ink'}`}
        >
          {rejected ? 'Rejected' : 'Approved'}
        </span>
      </div>
      <p className="mt-2 whitespace-pre-line text-sm leading-6">{review.observations}</p>
      {!rejected && <RecommendationFigures review={review} />}
      <p className="mt-2.5 text-xs text-muted">
        {review.reviewerName}, {review.reviewerTitle} · {formatDateTime(review.decidedAt)}
      </p>
    </article>
  )
}

export function DecisionTrail({ application }: { application: CreditApplication }) {
  const { sales, reviews } = application
  return (
    <div className="flex flex-col divide-y divide-rule">
      <article className="pb-4">
        <div className="flex items-start justify-between gap-3">
          <p className="text-[13px] font-medium leading-5">Dealing sales staff</p>
          <span className="inline-flex h-5 flex-none items-center rounded-full bg-pill-neutral-bg px-2 text-[11px] font-medium text-pill-neutral-ink">
            Submitted
          </span>
        </div>
        <p className="mt-2 whitespace-pre-line text-sm leading-6">{sales.comments}</p>
        <div className="mt-2.5 flex items-end justify-between gap-3">
          <p className="text-xs text-muted">
            {sales.staffName} · {formatDate(sales.date)}
          </p>
          <SignatureView path={sales.signature} className="h-8 w-24" />
        </div>
      </article>
      {reviews.map((review) => (
        <ReviewEntry key={review.stage} review={review} />
      ))}
      {reviews.length === 0 && <p className="pt-4 text-[13px] text-muted">No management review yet.</p>}
    </div>
  )
}
