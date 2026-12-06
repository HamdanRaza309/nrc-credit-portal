import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, FilePlus2, Lightbulb, X } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { ButtonLink, Panel } from '@/components/ui'
import { ApplicationsTable } from '@/features/applications/ApplicationsTable'
import { formatDhs, waitingFor } from '@ilgc/credit-domain/format'
import { LEVELS, isReturned, scopeLabel, waitingSince } from '@ilgc/credit-domain/workflow'
import { useCreditStore, useSignedInUser } from '@/store/useCreditStore'
import type { UserAccount } from '@ilgc/credit-domain/credit'
import { DivisionBreakdown, MonthlyCreditChart, MonthlyCreditLegend, OutcomeRing, TurnaroundBars, monthlyCreditSummary } from './charts'
import { KpiStrip } from './KpiStrip'
import { PipelineCard } from './PipelineCard'
import { QueueCard } from './QueueCard'
import { useDashboardData } from './useDashboardData'

function greeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

function DemoGuide({ user }: { user: UserAccount }) {
  const demo = useCreditStore(state => state.demo)
  const dismissed = useCreditStore((state) => state.guideDismissed)
  const dismiss = useCreditStore((state) => state.dismissGuide)

  return (
    <AnimatePresence initial={false}>
      {demo && !dismissed && (
        <motion.section
          aria-label="How to try this demo"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ type: 'spring', bounce: 0, duration: 0.35 }}
          className="overflow-hidden"
        >
          <div className="mb-3 flex items-start gap-3 rounded-card border border-line bg-surface px-5 py-4">
            <Lightbulb className="mt-0.5 size-4 flex-none text-ink" strokeWidth={1.6} />
            <div className="min-w-0 flex-1 text-[13px] leading-5">
              <p className="font-medium">How to try this demo</p>
              <ol className="mt-1 list-inside list-decimal text-muted">
                <li>{user.role === 'customer' ? 'Press New application and fill in the form, or open one of your applications.' : 'Open an application waiting on you and complete the action for your role.'}</li>
                <li>Use the account menu (top right) to sign in as the next person in the chain: Sales, then the GM, then the Vice Chairman.</li>
                <li>Changes are shared on the demo server. Reset demo data in the menu brings the samples back.</li>
              </ol>
            </div>
            <button
              type="button"
              onClick={dismiss}
              aria-label="Hide demo guide"
              className="-mr-2 -mt-1 rounded-control p-2 text-muted transition-colors hover:bg-active hover:text-ink"
            >
              <X className="size-4" strokeWidth={1.75} />
            </button>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  )
}

export function DashboardPage() {
  const user = useSignedInUser()
  const data = useDashboardData(user)
  const { applications, waitingOnMe, inReview, totals } = data
  const revisions = waitingOnMe.filter(app => isReturned(app.status))
  const oldest = waitingOnMe[0]
  const isCustomer = user.role === 'customer'
  const monthly = monthlyCreditSummary(applications)

  const subline = isCustomer
    ? `${inReview.length} of your applications ${inReview.length === 1 ? 'is' : 'are'} with approvers, Dhs ${formatDhs(totals.inReview)} requested.`
    : waitingOnMe.length
      ? `${waitingOnMe.length} ${waitingOnMe.length === 1 ? 'application is' : 'applications are'} waiting on you, Dhs ${formatDhs(totals.waitingOnMe)} requested. The oldest has been waiting ${waitingFor(waitingSince(oldest))}.`
      : 'Nothing is waiting on you right now.'

  return (
    <>
      <PageHeader
        before={
          <p className="mb-1.5 text-[13px] text-muted">
            {user.title} · {LEVELS[user.role].levelName} · {scopeLabel(user)}
          </p>
        }
        title={`${greeting()}, ${user.name.split(' ')[0]}`}
        subline={subline}
        actions={
          isCustomer ? (
            <ButtonLink to="/applications/new" icon={<FilePlus2 className="size-4" strokeWidth={1.75} />}>
              New application
            </ButtonLink>
          ) : oldest ? (
            <ButtonLink to={`/applications/${oldest.id}`} icon={<ArrowRight className="size-4" strokeWidth={1.75} />}>
              Review oldest
            </ButtonLink>
          ) : null
        }
      />
      <DemoGuide user={user} />

      <div className="flex flex-col gap-3">
        {revisions.length > 0 && <Panel title="Returned to you for revision">
          <ul className="grid gap-3">{revisions.map(app => <li key={app.id} className="rounded-card bg-raised p-3">
            <strong>{app.company.businessName} · {app.id}</strong>
            <p className="my-2 whitespace-pre-wrap">{app.history.at(-1)?.reason}</p>
            <ButtonLink to={'/applications/' + app.id} variant="outline">Open application</ButtonLink>
          </li>)}</ul>
        </Panel>}
        {user.role === 'sales' && <ApplicationsTable user={user} applications={applications.filter(app => app.assignedSalesId === user.id && app.status === 'approved')}
          title="Decisions on your assignments" />}
        <KpiStrip role={user.role} data={data} />

        <div className="grid gap-3 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <PipelineCard role={user.role} data={data} />
          <QueueCard user={user} data={data} />
        </div>

        <div className="grid gap-3 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <Panel
            title={isCustomer ? 'Your credit requests by month' : 'Credit requested and approved by month'}
            description={`Dhs ${formatDhs(monthly.requested)} requested and Dhs ${formatDhs(monthly.approved)} approved, ${monthly.firstMonth} to ${monthly.lastMonth}`}
            action={<MonthlyCreditLegend />}
            className="flex flex-col"
            bodyClassName="flex flex-1 flex-col p-5"
          >
            <MonthlyCreditChart applications={applications} fill />
          </Panel>
          {isCustomer ? (
            <Panel title="How your applications ended" description="Every application you have submitted">
              <OutcomeRing customer={isCustomer} applications={applications} />
            </Panel>
          ) : (
            <Panel title="Time at each desk" description="Average days to a decision, all reviews in your scope">
              <TurnaroundBars applications={applications} highlightStage={user.role === 'customer' ? undefined : user.role} />
            </Panel>
          )}
        </div>

        {!isCustomer && (
          <div className="grid gap-3 xl:grid-cols-2">
            <Panel title="Credit requested by division" description={user.divisions === 'all' ? 'All applications, largest first' : 'Your divisions'}>
              <DivisionBreakdown applications={applications} highlightDivisions={user.divisions === 'all' ? undefined : user.divisions} />
            </Panel>
            <Panel title="Outcomes" description="Approved, in review and awaiting revision">
              <OutcomeRing customer={isCustomer} applications={applications} />
            </Panel>
          </div>
        )}

        <ApplicationsTable
          user={user}
          applications={applications}
          limit={8}
          title={isCustomer ? 'Your applications' : 'Applications in your scope'}
          description={`${scopeLabel(user)} · form QMS-NRC/CCFAF-F06`}
        />
      </div>
    </>
  )
}
