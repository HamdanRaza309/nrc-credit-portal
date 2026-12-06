import { Link, useParams } from 'react-router-dom'
import { ArrowDown, ChevronLeft, FileSearch, Printer } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button, ButtonLink, Money, Panel, StatusPill } from '@/components/ui'
import { formatDate } from '@ilgc/credit-domain/format'
import { LEVELS, visibleStatus, isReturned, isOverdue, isWaitingOn } from '@ilgc/credit-domain/workflow'
import { useApplication, useSignedInUser } from '@/store/useCreditStore'
import { ApplicationSummary } from './ApplicationSummary'
import { findUser } from '@ilgc/credit-domain/users'
import { CreditChecks } from './CreditChecks'
import { DecisionTrail } from './DecisionTrail'
import { ReviewPanel } from './ReviewPanel'

export function ApplicationDetailPage() {
  const { id } = useParams()
  const application = useApplication(id)
  const user = useSignedInUser()

  if (!application) {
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
        title={application.company.businessName || 'Untitled draft'}
        subline={
          <>
            <Money amount={application.amountRequested} className="text-ink" /> requested for the {application.division} division. {application.status === 'draft' ? 'Draft dated' : 'Submitted on'}{' '}
            {formatDate(application.submittedAt || application.applicationDate)} by {application.submittedBy}.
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
              Approval progress <StatusPill role={user.role} status={application.status} waitingOnMe={waitingOnMe} />
              {isOverdue(application) && <span className="text-xs font-medium text-negative">Overdue at this desk</span>}
            </span>
          }
          description={application.status === 'draft' ? 'Saved to your account' : visibleStatus(application.status,user.role)}
          className="print-break"
        >
          {isReturned(application.status) && (user.role !== 'customer' || application.status === 'returned_applicant') &&
            <p className="mb-4 rounded-card bg-raised p-3"><strong>Revision requested</strong><br />{application.history.at(-1)?.reason}</p>}
          <ol className="space-y-2 text-sm">{application.history.map((event, index) => <li key={index}>
            <strong>{event.action === 'resubmitted' ? 'Resubmitted · ' : event.action === 'reopened' && user.role !== 'customer' ? 'Reopened · ' : ''}{event.status === 'rejected' ? 'Previous rejection' : visibleStatus(event.status,user.role)}</strong> · {new Date(event.at).toLocaleString()}
            {user.role !== 'customer' && <> · {event.role === 'system' ? 'Demo migration' : findUser(event.actorId)?.name + ' (' + LEVELS[event.role].label + ')'}</>}
            {event.reason && (user.role !== 'customer' || event.status === 'returned_applicant') && <p>{event.reason}</p>}
          </li>)}</ol>
          {application.status === 'draft' && <ButtonLink to={`/applications/new?draft=${encodeURIComponent(application.id)}`}>Resume draft</ButtonLink>}
        </Panel>

        <div className={user.role === 'customer' ? 'grid gap-3' : 'grid items-start gap-3 xl:grid-cols-[minmax(0,1fr)_380px]'}>
          <div className="flex min-w-0 flex-col gap-3">
            <ReviewPanel key={application.id + user.id + application.status} application={application} />
            <ApplicationSummary form={application} />
          </div>
          {user.role !== 'customer' && <aside className="order-first flex flex-col gap-3 xl:order-none">
            <CreditChecks application={application} />
            <Panel title="Recommendations" description="Sales staff and management, in order">
              <DecisionTrail application={application} />
            </Panel>
          </aside>}
        </div>
      </div>
    </>
  )
}
