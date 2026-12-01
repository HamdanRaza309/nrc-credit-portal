import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Check, ChevronDown, LogOut } from 'lucide-react'
import { toast } from 'sonner'
import { USERS } from '@/data/users'
import { SPRING_SNAPPY } from '@/lib/motion'
import { isWaitingOn, LEVELS, ROLE_ORDER } from '@/lib/workflow'
import { useCreditStore, useSignedInUser } from '@/store/useCreditStore'
import { PersonAvatar } from './PersonAvatar'

const GROUPS = ROLE_ORDER.map((role) => ({
  role,
  title: role === 'sales' ? 'Sales staff' : `${LEVELS[role].levelName}: ${LEVELS[role].label}`,
  users: USERS.filter((user) => user.role === role),
}))

export function AccountMenu({ compact = false }: { compact?: boolean }) {
  const user = useSignedInUser()
  const switchUser = useCreditStore((state) => state.switchUser)
  const logout = useCreditStore((state) => state.logout)
  const applications = useCreditStore((state) => state.applications)
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const waitingCount = useMemo(
    () => Object.fromEntries(USERS.map((item) => [item.id, applications.filter((app) => isWaitingOn(app, item)).length])),
    [applications],
  )

  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const choose = (userId: string) => {
    setOpen(false)
    if (userId === user.id) return
    const next = USERS.find((item) => item.id === userId)!
    switchUser(userId)
    navigate('/')
    toast(`Signed in as ${next.name}`, { description: next.title })
  }

  const signOut = () => {
    setOpen(false)
    logout()
    navigate('/login')
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account: ${user.name}. Switch account or sign out`}
        className="flex h-10 items-center gap-2.5 rounded-full border border-control bg-surface py-1 pl-1 pr-3 text-left transition-[background-color,transform] duration-150 hover:bg-raised active:scale-[0.98]"
      >
        <PersonAvatar name={user.name} id={user.id} />
        <span className="flex min-w-0 flex-col leading-tight">
          <span className="max-w-[160px] truncate text-[13px] font-medium">{compact ? user.name.split(' ')[0] : user.name}</span>
          {!compact && <span className="max-w-[180px] truncate text-[11px] text-muted">{user.title}</span>}
        </span>
        <ChevronDown className={`size-4 text-muted transition-transform duration-200 ${open ? 'rotate-180' : ''}`} strokeWidth={1.75} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            aria-label="Switch account"
            initial={{ opacity: 0, scale: 0.96, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -4 }}
            transition={SPRING_SNAPPY}
            style={{ transformOrigin: 'top right' }}
            className="absolute right-0 top-[calc(100%+8px)] z-40 flex max-h-[min(640px,calc(100svh-96px))] w-[min(380px,calc(100vw-32px))] flex-col rounded-card border border-line bg-surface shadow-[0_12px_40px_rgba(0,0,0,0.12)]"
          >
            <p className="border-b border-rule px-4 py-3 text-xs leading-5 text-muted">
              Demo accounts. Pick anyone to see the portal as they would, no password needed here.
            </p>
            <div className="overflow-y-auto p-1.5">
              {GROUPS.map((group) => (
                <div key={group.role} className="pb-1">
                  <p className="px-3 pb-1 pt-2.5 text-xs text-muted">{group.title}</p>
                  {group.users.map((item) => {
                    const selected = item.id === user.id
                    const waiting = waitingCount[item.id]
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={selected}
                        onClick={() => choose(item.id)}
                        className={`flex w-full items-center gap-3 rounded-control px-3 py-2 text-left transition-colors ${selected ? 'bg-active' : 'hover:bg-raised'}`}
                      >
                        <PersonAvatar name={item.name} id={item.id} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-medium">{item.name}</span>
                          <span className="block truncate text-xs text-muted">{item.title}</span>
                        </span>
                        <span className="flex flex-none items-center gap-2 text-xs">
                          {item.role !== 'sales' && waiting > 0 && <span className="num font-medium text-hue">{waiting} waiting</span>}
                          {selected && <Check className="size-4 text-ink" strokeWidth={2} />}
                        </span>
                      </button>
                    )
                  })}
                </div>
              ))}
            </div>
            <button
              type="button"
              role="menuitem"
              onClick={signOut}
              className="flex items-center gap-2.5 border-t border-rule px-4 py-3 text-left text-[13px] font-medium transition-colors hover:bg-raised"
            >
              <LogOut className="size-4 text-muted" strokeWidth={1.75} />
              Sign out
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
