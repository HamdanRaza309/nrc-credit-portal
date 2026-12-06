import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Inbox } from 'lucide-react'
import { Money, Panel, StatusPill } from '@/components/ui'
import { daysSince, formatDate } from '@ilgc/credit-domain/format'
import { USERS } from '@ilgc/credit-domain/users'
import { isOverdue, isWaitingOn, waitingSince } from '@ilgc/credit-domain/workflow'
import { useCreditStore } from '@/store/useCreditStore'
import type { CreditApplication, UserAccount } from '@ilgc/credit-domain/credit'
import { type useDashboardData } from './useDashboardData'

const MAX_ROWS = 3

function daysWaiting(since: string): string {
  const days = daysSince(since)
  return days === 0 ? 'arrived today' : days === 1 ? '1 day waiting' : `${days} days waiting`
}

function QueueRow({ app, meta, trailing, overdue = false }: { app: CreditApplication; meta: string; trailing: ReactNode; overdue?: boolean }) {
  return (
    <li>
      <Link
        to={`/applications/${app.id}`}
        className="-mx-2 flex items-center gap-3 rounded-control px-2 py-2.5 transition-colors hover:bg-raised"
      >
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{app.company.businessName}</p>
          <p className="mt-0.5 text-xs text-muted">
            {meta}
            {overdue && <span className="font-medium text-negative"> · Overdue</span>}
          </p>
        </div>
        <div className="flex flex-none flex-col items-end gap-1">{trailing}</div>
      </Link>
    </li>
  )
}

export function QueueCard({ user, data }: { user: UserAccount; data: ReturnType<typeof useDashboardData> }) {
  const allApplications = useCreditStore((state) => state.applications)
  const { waitingOnMe, myDecisions, applications } = data

  if (user.role === 'customer') {
    const recent = [...applications].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)).slice(0, 4)
    return (
      <Panel title="Recent submissions" description="Where each of your applications stands" className="flex flex-col" bodyClassName="flex flex-1 flex-col px-5 pb-4">
        <ul className="flex flex-col">
          {recent.map((app) => (
            <QueueRow
              key={app.id}
              app={app}
              meta={`${app.id} · ${formatDate(app.submittedAt)}`}
              trailing={<StatusPill role={user.role} status={app.status} />}
            />
          ))}
        </ul>
        <ViewAll />
      </Panel>
    )
  }

  const nextWithWork = USERS.find((item) => item.id !== user.id && allApplications.some((app) => isWaitingOn(app, item)))

  return (
    <Panel title="Waiting on you" description="Oldest first. Over 3 days at your desk is overdue." className="flex flex-col" bodyClassName="flex flex-1 flex-col px-5 pb-4">
      {waitingOnMe.length ? (
        <ul className="flex flex-col">
          {waitingOnMe.slice(0, MAX_ROWS).map((app) => (
            <QueueRow
              key={app.id}
              app={app}
              meta={`${app.id} · ${daysWaiting(waitingSince(app))}`}
              overdue={isOverdue(app)}
              trailing={
                <>
                  <Money amount={app.amountRequested} className="text-[13px]" />
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-hue">
                    Review <ArrowRight className="size-3" strokeWidth={2} />
                  </span>
                </>
              }
            />
          ))}
        </ul>
      ) : (
        <div className="flex items-start gap-3 rounded-card bg-raised px-4 py-3.5">
          <Inbox className="mt-0.5 size-4 flex-none text-muted" strokeWidth={1.6} />
          <p className="text-[13px] leading-5 text-muted">
            Nothing is waiting on you.
            {nextWithWork && (
              <> To keep the demo moving, sign in as <span className="font-medium text-ink">{nextWithWork.name}</span> from the account menu.</>
            )}
          </p>
        </div>
      )}

      {myDecisions.length > 0 && (
        <>
          <p className="mt-4 text-xs text-muted">Your recent decisions</p>
          <ul className="mt-1 flex flex-col">
            {myDecisions.slice(0, MAX_ROWS - Math.min(waitingOnMe.length, MAX_ROWS) + 1).map(({ app, review }, index) => (
              <QueueRow
                key={app.id + index}
                app={app}
                meta={`You ${review.stage === 'vice_chairman' ? review.decision : 'forwarded'} on ${formatDate(review.decidedAt)}`}
                trailing={<StatusPill role={user.role} status={app.status} />}
              />
            ))}
          </ul>
        </>
      )}
      <ViewAll />
    </Panel>
  )
}

function ViewAll() {
  return (
    <Link
      to="/applications"
      className="mt-auto inline-flex items-center gap-1.5 self-start pt-3 text-[13px] font-medium text-ink underline-offset-4 hover:underline"
    >
      View all applications <ArrowRight className="size-3.5" strokeWidth={1.75} />
    </Link>
  )
}
