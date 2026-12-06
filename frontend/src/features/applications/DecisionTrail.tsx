import { formatDateTime } from '@ilgc/credit-domain/format'
import { STAGE_TITLE } from '@ilgc/credit-domain/workflow'
import { Money } from '@/components/ui'
import type { CreditApplication } from '@ilgc/credit-domain/credit'

export function DecisionTrail({ application }: { application: CreditApplication }) {
  return <ol className="space-y-4 text-sm">{application.reviews.length === 0 && <li>No reviews recorded.</li>}
    {application.reviews.map((review, index) => <li key={index} className="border-t border-rule pt-3">
      <strong>{STAGE_TITLE[review.stage]}{review.decision === 'rejected' && ' · Previous rejection'}</strong>
      <p>{review.reviewerName} · {formatDateTime(review.decidedAt)}</p>
      <p className="my-2 whitespace-pre-wrap">{review.observations}</p>
      {review.verification.map(check => <p key={check}>✓ {check}</p>)}
      {review.recommendedLimit !== null && <p><Money amount={review.recommendedLimit} /> · {review.creditPeriod} · {review.modeOfPayment}</p>}
    </li>)}</ol>
}
