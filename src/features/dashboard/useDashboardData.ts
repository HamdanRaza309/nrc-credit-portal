import { useMemo } from 'react'
import { isInReview, isWaitingOn, REVIEW_STAGES, STATUS_AWAITING, waitingSince } from '@/lib/workflow'
import { useVisibleApplications } from '@/store/useCreditStore'
import type { CreditApplication, ReviewStage, UserAccount } from '@/types/credit'

export interface PipelineStage {
  key: ReviewStage | 'approved'
  label: string
  applications: CreditApplication[]
  amount: number
}

const sumRequested = (apps: CreditApplication[]) => apps.reduce((total, app) => total + app.amountRequested, 0)

export function finalLimit(app: CreditApplication): number | null {
  return app.reviews.find((review) => review.stage === 'chairman' && review.decision === 'approved')?.recommendedLimit ?? null
}

const PIPELINE_LABEL: Record<PipelineStage['key'], string> = {
  divisional: 'Credit Controller',
  cfo: 'Group CFO',
  chairman: 'GM / Chairman',
  approved: 'Approved',
}

export function useDashboardData(user: UserAccount) {
  const applications = useVisibleApplications(user)

  return useMemo(() => {
    const waitingOnMe = applications
      .filter((app) => isWaitingOn(app, user))
      .sort((a, b) => waitingSince(a).localeCompare(waitingSince(b)))
    const inReview = applications.filter((app) => isInReview(app.status))
    const approved = applications.filter((app) => app.status === 'approved')
    const rejected = applications.filter((app) => app.status === 'rejected')

    const pipeline: PipelineStage[] = [
      ...REVIEW_STAGES.map((stage) => {
        const apps = applications.filter((app) => app.status === STATUS_AWAITING[stage])
        return { key: stage, label: PIPELINE_LABEL[stage], applications: apps, amount: sumRequested(apps) }
      }),
      { key: 'approved' as const, label: PIPELINE_LABEL.approved, applications: approved, amount: sumRequested(approved) },
    ]

    const myDecisions = applications
      .flatMap((app) => app.reviews.filter((review) => review.reviewerId === user.id).map((review) => ({ app, review })))
      .sort((a, b) => b.review.decidedAt.localeCompare(a.review.decidedAt))

    return {
      applications,
      waitingOnMe,
      inReview,
      approved,
      rejected,
      pipeline,
      myDecisions,
      totals: {
        requested: sumRequested(applications),
        waitingOnMe: sumRequested(waitingOnMe),
        inReview: sumRequested(inReview),
        approvedLimits: approved.reduce((total, app) => total + (finalLimit(app) ?? 0), 0),
        rejected: sumRequested(rejected),
      },
    }
  }, [applications, user])
}
