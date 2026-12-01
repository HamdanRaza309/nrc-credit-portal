import { Link, useParams } from 'react-router-dom'
import { ArrowDown, ChevronLeft, FileSearch, Printer } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button, ButtonLink, Money, Panel, StatusPill } from '@/components/ui'
import { formatDate } from '@/lib/format'
import { STATUS_DESCRIPTION, canSee, isOverdue, isWaitingOn } from '@/lib/workflow'
import { useApplication, useSignedInUser } from '@/store/useCreditStore'
import { ApplicationSummary } from './ApplicationSummary'
import { ApprovalTracker } from './ApprovalTracker'
import { CreditChecks } from './CreditChecks'
import { DecisionTrail } from './DecisionTrail'
import { ReviewPanel } from './ReviewPanel'

export function ApplicationDetailPage() {
  const { id } = useParams()
  const application = useApplication(id)
  const user = useSignedInUser()

  if (!application || !canSee(user, application)) {
    return (
      <div className="mx-auto max-w-md py-24 text-center">
        <FileSearch className="mx-auto size-6 text-muted" strokeWidth={1.5} />
        <h1 className="mt-4 text-xl font-semibold">Application not found</h1>
        <p className="mt-2 text-sm text-muted">
          There is no application <span className="font-mono text-ink">{id}</span> in your scope. It may belong to another division or salesperson, or a demo reset removed it.
        </p>
        <ButtonLink to="/applications" variant="outline" className="mt-6">
          Back to credit applications
        </ButtonLink>
      </div>
    )
  }

  const waitingOnMe = isWaitingOn(application, user)

  return (
    <>
      <PageHeader
        before={
          <Link to="/applications" className="no-print mb-1 inline-flex min-h-10 max-w-full items-center gap-1 text-[13px] text-muted transition-colors hover:text-ink sm:mb-3 sm:min-h-0">
            <ChevronLeft className="size-4" strokeWidth={1.75} />
            Credit applications
            <span className="mx-1 text-control">/</span>
            <span className="font-mono text-ink">{application.id}</span>
          </Link>
        }
        title={application.company.businessName}
        subline={
          <>
            <Money amount={application.amountRequested} className="text-ink" /> requested for the {application.division} division. Submitted on{' '}
            {formatDate(application.submittedAt)} by {application.submittedBy}.
          </>
        }
        actions={
          <>
            <Button variant="outline" icon={<Printer className="size-4" strokeWidth={1.75} />} onClick={() => window.print()}>
              Print
            </Button>
            {waitingOnMe && (
              <Button
                icon={<ArrowDown className="size-4" strokeWidth={1.75} />}
                onClick={() => document.getElementById('review')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              >
                Go to my review
              </Button>
            )}
          </>
        }
      />

      <div className="flex flex-col gap-3">
        <Panel
          title={
            <span className="flex flex-wrap items-center gap-2.5">
              Approval progress <StatusPill status={application.status} waitingOnMe={waitingOnMe} />
              {isOverdue(application) && <span className="text-xs font-medium text-negative">Overdue at this desk</span>}
            </span>
          }
          description={STATUS_DESCRIPTION[application.status]}
          className="print-break"
        >
          <ApprovalTracker application={application} />
        </Panel>

        <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="flex min-w-0 flex-col gap-3">
            <ApplicationSummary form={application} />
            <ReviewPanel application={application} />
          </div>
          <aside className="order-first flex flex-col gap-3 xl:order-none">
            <CreditChecks application={application} />
            <Panel title="Recommendations" description="Sales staff and management, in order">
              <DecisionTrail application={application} />
            </Panel>
          </aside>
        </div>
      </div>
    </>
  )
}
