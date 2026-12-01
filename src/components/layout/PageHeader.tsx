import type { ReactNode } from 'react'

interface PageHeaderProps {
  title: ReactNode
  subline?: ReactNode
  actions?: ReactNode
  before?: ReactNode
}

export function PageHeader({ title, subline, actions, before }: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-4 pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {before}
        <h1 className="text-[22px] font-semibold leading-8 tracking-[-0.01em] text-ink sm:text-2xl">{title}</h1>
        {subline && <p className="mt-1 max-w-[70ch] text-[15px] leading-6 text-muted">{subline}</p>}
      </div>
      {actions && <div className="no-print flex flex-none flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}
