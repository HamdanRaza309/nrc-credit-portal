const dhsFormatter = new Intl.NumberFormat('en-AE', { maximumFractionDigits: 0 })

const dateFormatter = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })

const dateTimeFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

export function formatDhs(amount: number): string {
  return dhsFormatter.format(amount)
}

export function formatDate(iso: string): string {
  if (!iso) return '-'
  return dateFormatter.format(new Date(iso))
}

export function formatDateTime(iso: string): string {
  if (!iso) return '-'
  return dateTimeFormatter.format(new Date(iso))
}

const DAY_MS = 86_400_000

export function daysSince(iso: string, now = Date.now()): number {
  return Math.max(0, Math.floor((now - new Date(iso).getTime()) / DAY_MS))
}

/** "since today", "for 1 day", "for 6 days" */
export function waitingFor(iso: string): string {
  const days = daysSince(iso)
  if (days === 0) return 'since today'
  return days === 1 ? 'for 1 day' : `for ${days} days`
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

export function createId(): string {
  return crypto.randomUUID()
}
