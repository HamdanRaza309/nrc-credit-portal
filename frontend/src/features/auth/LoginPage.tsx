import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowRight, Eye, EyeOff, KeyRound } from 'lucide-react'
import { toast } from 'sonner'
import { BrandMark } from '@/components/layout/BrandMark'
import { PersonAvatar } from '@/components/layout/PersonAvatar'
import { Button, FieldShell, TextField } from '@/components/ui'
import { DEMO_PASSWORD, USERS } from '@ilgc/credit-domain/users'
import { LEVELS } from '@ilgc/credit-domain/workflow'
import { useCreditStore, useCurrentUser } from '@/store/useCreditStore'


export function LoginPage() {
  const demo = useCreditStore(state => state.demo)
  const current = useCurrentUser()
  const login = useCreditStore((state) => state.login)
  const navigate = useNavigate()
  const location = useLocation()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  const redirectTo = (location.state as { from?: string } | null)?.from ?? '/'
  if (current) return <Navigate to={redirectTo} replace />

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!username.trim() || !password) {
      setError('Enter your username and password.')
      return
    }
    const user = await login(username, password)
    if (!user) {
      setError('That username and password do not match.')
      return
    }
    toast(`Welcome, ${user.name.split(' ')[0]}`, { description: user.title })
    navigate(redirectTo, { replace: true })
  }

  const fillAccount = (id: string) => {
    setUsername(id)
    setPassword(DEMO_PASSWORD)
    setError('')
    document.getElementById('login-submit')?.focus()
  }

  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="mx-auto flex w-full max-w-[41rem] flex-col px-5 py-8 sm:px-10 lg:mx-0 lg:min-h-svh lg:max-w-none lg:px-16 lg:py-12">
        <div className="flex items-center gap-3">
          <BrandMark className="size-9" />
          <div className="leading-tight">
            <p className="text-sm font-semibold">Ibrahim Lootah Group of Companies</p>
            <p className="text-xs text-muted">National Readymix and ESI</p>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', bounce: 0, duration: 0.5 }}
          className="my-auto w-full max-w-sm py-12"
        >
          <h1 className="text-2xl font-semibold tracking-[-0.01em]">Sign in to the operations portal</h1>
          <p className="mt-2 text-[15px] leading-6 text-muted">Credit facility applications and approvals, for National Readymix and ESI.</p>

          <form onSubmit={handleSubmit} noValidate className="mt-8 flex flex-col gap-4">
            <TextField
              label="Username"
              value={username}
              onValueChange={(value) => {
                setUsername(value)
                setError('')
              }}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="For example, fahad"
            />
            <FieldShell label="Password" error={error || undefined}>
              {(id, describedBy) => (
                <div className="relative">
                  <input
                    id={id}
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value)
                      setError('')
                    }}
                    autoComplete="current-password"
                    aria-invalid={Boolean(error)}
                    aria-describedby={describedBy}
                    className={`h-10 w-full rounded-control border bg-surface pl-3 pr-11 transition-[border-color,box-shadow] focus:border-hue focus:outline-none focus:ring-3 focus:ring-hue/15 ${error ? 'border-negative' : 'border-line hover:border-control'}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-1 my-1 flex w-9 items-center justify-center rounded-control text-muted transition-colors hover:bg-active hover:text-ink"
                  >
                    {showPassword ? <EyeOff className="size-4" strokeWidth={1.75} /> : <Eye className="size-4" strokeWidth={1.75} />}
                  </button>
                </div>
              )}
            </FieldShell>
            <Button id="login-submit" type="submit" className="mt-2 h-10 w-full">
              Sign in
              <ArrowRight className="size-4" strokeWidth={1.75} />
            </Button>
          </form>
        </motion.div>

        {demo && <p className="text-xs text-muted">Shared demo. Use dummy data only.</p>}
      </div>

      {demo && <aside className="border-t border-line bg-surface px-5 py-8 sm:px-10 lg:border-l lg:border-t-0 lg:px-12 lg:py-12">
        <div className="mx-auto max-w-xl">
          <h2 className="text-base font-semibold">Demo accounts</h2>
          <p className="mt-1 flex items-start gap-2 text-[13px] leading-6 text-muted">
            <KeyRound className="mt-1 size-4 flex-none" strokeWidth={1.6} />
            <span>
              Every account uses the password <span className="rounded-[4px] bg-raised px-1.5 py-0.5 font-mono text-ink">{DEMO_PASSWORD}</span>. Pick one to fill the form.
            </span>
          </p>
          <ul className="mt-6 flex flex-col gap-2">
            {USERS.map((user) => (
              <li key={user.id}>
                <button
                  type="button"
                  onClick={() => fillAccount(user.id)}
                  className={`flex w-full items-center gap-4 rounded-card border px-4 py-3.5 text-left transition-[background-color,border-color,transform] duration-150 active:scale-[0.99] ${username === user.id ? 'border-ink bg-raised' : 'border-line hover:border-control hover:bg-raised'}`}
                >
                  <PersonAvatar name={user.name} id={user.id} size="lg" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs text-muted">{LEVELS[user.role].levelName}</span>
                    <span className="block text-sm font-medium leading-5">{user.name}</span>
                    <span className="block text-[13px] leading-5 text-muted">{user.title}</span>
                  </span>
                  <span className="hidden flex-none font-mono text-xs text-muted sm:block">{user.username}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </aside>}
    </div>
  )
}
