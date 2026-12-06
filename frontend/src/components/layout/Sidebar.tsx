import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { motion } from 'motion/react'
import { Factory, FileText, LayoutGrid, PackageSearch, RotateCcw, Truck, Users, type LucideIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Button, Dialog } from '@/components/ui'
import { SPRING_SNAPPY } from '@/lib/motion'
import { isWaitingOn, LEVELS } from '@ilgc/credit-domain/workflow'
import { useCreditStore, useSignedInUser } from '@/store/useCreditStore'
import { BrandMark } from './BrandMark'
import { PersonAvatar } from './PersonAvatar'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
}

const ACTIVE_ITEMS: NavItem[] = [
  { to: '/', label: 'Overview', icon: LayoutGrid, end: true },
  { to: '/applications', label: 'Credit applications', icon: FileText },
]

const UPCOMING_ITEMS: { label: string; icon: LucideIcon }[] = [
  { label: 'HR requests', icon: Users },
  { label: 'Procurement', icon: PackageSearch },
  { label: 'Fleet operations', icon: Truck },
  { label: 'Plant & batching', icon: Factory },
]

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const user = useSignedInUser()
  const waitingCount = useCreditStore((state) => state.applications.filter((app) => isWaitingOn(app, user)).length)
  const demo = useCreditStore(state => state.demo)
  const resetDemo = useCreditStore((state) => state.resetDemo)
  const [confirmReset, setConfirmReset] = useState(false)

  const handleReset = async () => {
    if (!await resetDemo()) return
    setConfirmReset(false)
    toast.success('Demo data restored', { description: 'All sample applications are back to their starting state.' })
  }

  return (
    <nav aria-label="Main" className="flex h-full flex-col px-3 pb-4 pt-5">
      <div className="flex items-center gap-3 px-2">
        <BrandMark />
        <div className="min-w-0 leading-tight">
          <p className="truncate text-sm font-semibold">Credit facility portal</p>
          <p className="truncate text-xs text-muted">Ibrahim Lootah Group</p>
        </div>
      </div>

      <p className="mt-8 px-3 text-xs text-muted">Operations</p>
      <ul className="mt-2 flex flex-col gap-0.5">
        {ACTIVE_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <li key={to}>
            <NavLink to={to} end={end} onClick={onNavigate} className="group relative flex h-9 items-center gap-2.5 rounded-control px-3 text-sm">
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span layoutId={onNavigate ? 'nav-active-sheet' : 'nav-active'} transition={SPRING_SNAPPY} className="absolute inset-0 rounded-control bg-active" />
                  )}
                  <Icon className={`relative size-4 ${isActive ? 'text-ink' : 'text-muted group-hover:text-ink'}`} strokeWidth={1.6} />
                  <span className={`relative flex-1 ${isActive ? 'font-medium text-ink' : 'text-[#3d3d3d] group-hover:text-ink'}`}>{label}</span>
                  {to === '/applications' && waitingCount > 0 && (
                    <span
                      className="relative min-w-5 rounded-full bg-hue px-1.5 text-center text-[11px] font-medium leading-5 text-white num"
                      aria-label={`${waitingCount} waiting on you`}
                    >
                      {waitingCount}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>

      <p className="mt-8 px-3 text-xs text-muted">Coming next</p>
      <ul className="mt-2 flex flex-col gap-0.5">
        {UPCOMING_ITEMS.map(({ label, icon: Icon }) => (
          <li key={label}>
            <span
              aria-disabled="true"
              title="Planned for a later phase"
              className="flex h-9 cursor-default items-center gap-2.5 rounded-control px-3 text-sm text-muted"
            >
              <Icon className="size-4 text-[#a3a3a1]" strokeWidth={1.6} />
              <span className="flex-1">{label}</span>
              <span className="text-[11px]">Soon</span>
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-auto flex flex-col gap-3 pt-8">
        {demo && <button
          type="button"
          onClick={() => setConfirmReset(true)}
          className="flex h-9 items-center gap-2.5 rounded-control px-3 text-sm text-[#3d3d3d] transition-colors hover:bg-active hover:text-ink"
        >
          <RotateCcw className="size-4 text-muted" strokeWidth={1.6} />
          Reset demo data
        </button>}
        <div className="flex items-center gap-3 rounded-card bg-surface px-3 py-2.5 ring-1 ring-line">
          <PersonAvatar name={user.name} id={user.id} />
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[13px] font-medium">{user.name}</p>
            <p className="truncate text-xs text-muted" title={`${LEVELS[user.role].levelName} · ${user.title}`}>{user.title}</p>
          </div>
        </div>
      </div>

      <Dialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Reset the demo?"
        description="All applications and decisions in this shared demo database will be removed, and the sample applications will return to their starting state. You stay signed in."
      >
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => setConfirmReset(false)}>
            Keep my changes
          </Button>
          <Button variant="primary" onClick={handleReset} icon={<RotateCcw className="size-4" strokeWidth={1.75} />}>
            Reset demo data
          </Button>
        </div>
      </Dialog>
    </nav>
  )
}
