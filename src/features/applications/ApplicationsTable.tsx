import { useDeferredValue, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, ChevronRight, Download, Search, X } from 'lucide-react'
import { Button, ButtonLink, Money, Panel, StatusPill } from '@/components/ui'
import { formatDate } from '@/lib/format'
import { SPRING_SNAPPY } from '@/lib/motion'
import { isInReview, isOverdue, isWaitingOn } from '@/lib/workflow'
import type { CreditApplication, UserAccount } from '@/types/credit'
import { downloadApplicationsCsv } from './exportCsv'

type FilterKey = 'all' | 'mine' | 'review' | 'approved' | 'rejected'

const FILTERS: { key: FilterKey; label: string; test: (app: CreditApplication, user: UserAccount) => boolean }[] = [
  { key: 'all', label: 'All', test: () => true },
  { key: 'mine', label: 'Waiting on you', test: (app, user) => isWaitingOn(app, user) },
  { key: 'review', label: 'In review', test: (app) => isInReview(app.status) },
  { key: 'approved', label: 'Approved', test: (app) => app.status === 'approved' },
  { key: 'rejected', label: 'Rejected', test: (app) => app.status === 'rejected' },
]

interface ApplicationsTableProps {
  user: UserAccount
  applications: CreditApplication[]
  title?: string
  description?: string
  /** Caps the visible rows (after filter and search) and links to the full list. */
  limit?: number
}

export function ApplicationsTable({ user, applications, title = 'Applications', description, limit }: ApplicationsTableProps) {
  const navigate = useNavigate()
  const [filter, setFilter] = useState<FilterKey>('all')
  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query.trim().toLowerCase())

  const filters = useMemo(() => FILTERS.filter((item) => item.key !== 'mine' || user.role !== 'sales'), [user])
  const activeFilter = filters.find((item) => item.key === filter) ?? filters[0]

  const counts = useMemo(
    () => Object.fromEntries(filters.map((item) => [item.key, applications.filter((app) => item.test(app, user)).length])),
    [applications, filters, user],
  )

  const rows = useMemo(
    () =>
      applications
        .filter((app) => activeFilter.test(app, user))
        .filter(
          (app) =>
            !deferredQuery ||
            app.company.businessName.toLowerCase().includes(deferredQuery) ||
            app.id.toLowerCase().includes(deferredQuery) ||
            app.division.toLowerCase().includes(deferredQuery),
        )
        .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)),
    [applications, activeFilter, user, deferredQuery],
  )
  const visibleRows = limit ? rows.slice(0, limit) : rows

  return (
    <Panel
      title={title}
      description={description}
      bodyClassName="pb-2"
      action={
        <Button
          variant="outline"
          size="sm"
          className="no-print"
          disabled={rows.length === 0}
          onClick={() => downloadApplicationsCsv(rows)}
          icon={<Download className="size-3.5" strokeWidth={1.75} />}
        >
          Export CSV
        </Button>
      }
    >
      <div className="flex flex-col gap-3 px-5 pb-1 pt-2 xl:flex-row xl:items-center xl:justify-between">
        <div role="tablist" aria-label="Filter by status" className="-mx-1 flex gap-1 overflow-x-auto px-1 [scrollbar-width:none]">
          {filters.map((item) => {
            const selected = item.key === activeFilter.key
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setFilter(item.key)}
                className={`relative flex h-8 flex-none items-center gap-1.5 rounded-full px-3 text-[13px] transition-colors ${selected ? 'text-ink' : 'text-muted hover:text-ink'}`}
              >
                {selected && <motion.span layoutId="table-filter" transition={SPRING_SNAPPY} className="absolute inset-0 rounded-full bg-active" />}
                <span className="relative font-medium">{item.label}</span>
                <span className={`num relative text-xs ${item.key === 'mine' && counts.mine > 0 ? 'font-medium text-hue' : 'text-muted'}`}>{counts[item.key]}</span>
              </button>
            )
          })}
        </div>
        <label className="relative block xl:w-72">
          <span className="sr-only">Search applications</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" strokeWidth={1.6} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search business, ID or division"
            className="h-9 w-full rounded-control border border-line bg-surface pl-9 pr-9 placeholder:text-[#8a8a8a] transition-[border-color,box-shadow] focus:border-hue focus:outline-none focus:ring-3 focus:ring-hue/15"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-control p-1.5 text-muted hover:bg-active hover:text-ink"
            >
              <X className="size-3.5" strokeWidth={1.75} />
            </button>
          )}
        </label>
      </div>

      {/* Desktop and tablet */}
      <div className="hidden md:block">
        <table className="num w-full text-left text-sm">
          <thead>
            <tr className="text-xs text-muted">
              <th className="h-10 pl-5 font-normal">Application</th>
              <th className="h-10 whitespace-nowrap px-3 text-right font-normal">Requested credit</th>
              <th className="h-10 whitespace-nowrap px-3 font-normal">Current stage</th>
              <th className="h-10 px-3 text-right font-normal">Submitted</th>
              <th className="h-10 pr-5" aria-label="Action" />
            </tr>
          </thead>
          <tbody>
            <AnimatePresence initial={false}>
              {visibleRows.map((app) => {
                const mine = isWaitingOn(app, user)
                return (
                  <motion.tr
                    key={app.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, transition: { duration: 0.12 } }}
                    onClick={() => navigate(`/applications/${app.id}`)}
                    className="group cursor-pointer border-t border-rule transition-colors hover:bg-raised"
                  >
                    <td className="w-full max-w-0 py-3 pl-5">
                      <p className="truncate font-medium">{app.company.businessName}</p>
                      <p className="mt-0.5 truncate text-xs text-muted">
                        <span className="font-mono">{app.id}</span> · {app.division}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right">
                      <Money amount={app.amountRequested} />
                    </td>
                    <td className="px-3 py-3">
                      <span className="flex items-center gap-2">
                        <StatusPill status={app.status} waitingOnMe={mine} />
                        {isOverdue(app) && <span className="whitespace-nowrap text-xs font-medium text-negative">Overdue</span>}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right text-muted">{formatDate(app.submittedAt)}</td>
                    <td className="py-3 pr-5 text-right" onClick={(event) => event.stopPropagation()}>
                      <ButtonLink to={`/applications/${app.id}`} variant={mine ? 'primary' : 'outline'} size="sm" className="w-[76px]">
                        {mine ? 'Review' : 'View'}
                      </ButtonLink>
                    </td>
                  </motion.tr>
                )
              })}
            </AnimatePresence>
          </tbody>
        </table>
      </div>

      {/* Phone: two-line rows */}
      <ul className="md:hidden">
        {visibleRows.map((app) => {
          const mine = isWaitingOn(app, user)
          return (
            <li key={app.id} className="border-t border-rule">
              <button
                type="button"
                onClick={() => navigate(`/applications/${app.id}`)}
                className="flex w-full items-center gap-3 px-5 py-3.5 text-left active:bg-raised"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="truncate text-sm font-medium">{app.company.businessName}</p>
                    <Money amount={app.amountRequested} className="text-[13px]" />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between gap-3">
                    <span className="truncate text-xs text-muted">
                      <span className="font-mono">{app.id}</span> · {formatDate(app.submittedAt)}
                      {isOverdue(app) && <span className="font-medium text-negative"> · Overdue</span>}
                    </span>
                    <StatusPill status={app.status} waitingOnMe={mine} />
                  </div>
                </div>
                <ChevronRight className="size-4 flex-none text-muted" strokeWidth={1.5} />
              </button>
            </li>
          )
        })}
      </ul>

      {limit !== undefined && rows.length > limit && (
        <div className="border-t border-rule px-5 pb-2 pt-3">
          <Link
            to="/applications"
            className="inline-flex min-h-8 items-center gap-1.5 text-[13px] font-medium text-ink underline-offset-4 hover:underline"
          >
            View all {rows.length} applications <ArrowRight className="size-3.5" strokeWidth={1.75} />
          </Link>
        </div>
      )}

      {rows.length === 0 && (
        <p className="mx-5 mb-3 mt-1 rounded-card border border-dashed border-control px-4 py-3 text-[13px] text-muted">
          {deferredQuery ? `No applications match "${query.trim()}".` : `No applications are ${activeFilter.label.toLowerCase()} right now.`}
        </p>
      )}
    </Panel>
  )
}
