import { useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Menu, X } from 'lucide-react'
import { SPRING_UI } from '@/lib/motion'
import { useCreditStore, useCurrentUser } from '@/store/useCreditStore'
import { BrandMark } from './BrandMark'
import { AccountMenu } from './AccountMenu'
import { Sidebar } from './Sidebar'

export function AppShell() {
  const user = useCurrentUser()
  const location = useLocation()
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <SignedInShell />
}

function SignedInShell() {
  const demo = useCreditStore(state => state.demo)
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [pathname])

  useEffect(() => {
    if (!menuOpen) return
    document.body.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setMenuOpen(false)
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      document.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="no-print sticky top-0 hidden h-svh overflow-y-auto border-r border-line lg:block">
        <Sidebar />
      </aside>

      {/* Phone and tablet: the sidebar folds into a top bar and a sheet. */}
      <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-line bg-ground px-4 lg:hidden">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            className="-ml-2 rounded-control p-2.5 transition-colors hover:bg-active active:scale-95"
          >
            <Menu className="size-5" strokeWidth={1.75} />
          </button>
          <BrandMark className="size-7" />
        </div>
        <AccountMenu compact />
      </header>

      <AnimatePresence>
        {menuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              className="absolute inset-0 bg-black/30"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMenuOpen(false)}
            />
            <motion.div
              className="absolute inset-y-0 left-0 w-[min(320px,86vw)] overflow-y-auto bg-ground"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={SPRING_UI}
            >
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                className="absolute right-3 top-4 rounded-control p-2 text-muted hover:bg-active hover:text-ink"
              >
                <X className="size-5" strokeWidth={1.75} />
              </button>
              <Sidebar onNavigate={() => setMenuOpen(false)} />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="min-w-0">
        <div className="no-print hidden h-16 items-center justify-between gap-6 px-8 lg:flex">
          <p className="text-[13px] text-muted">
            {demo && 'Demo mode. Use the account menu to switch roles.'}
          </p>
          <AccountMenu />
        </div>
        <motion.main
          key={pathname}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto w-full max-w-[1320px] px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pt-2"
        >
          <Outlet />
        </motion.main>
      </div>
    </div>
  )
}
