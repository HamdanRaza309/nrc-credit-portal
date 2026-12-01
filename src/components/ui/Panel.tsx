import type { ReactNode } from 'react'

interface PanelProps {
  title?: ReactNode
  description?: ReactNode
  action?: ReactNode
  className?: string
  bodyClassName?: string
  id?: string
  children: ReactNode
}

export function Panel({ title, description, action, className = '', bodyClassName = 'p-5', id, children }: PanelProps) {
  return (
    <section id={id} className={`min-w-0 rounded-card border border-line bg-surface ${className}`}>
      {(title || action) && (
        <header className="flex min-h-14 items-start justify-between gap-4 px-5 pt-4">
          <div className="min-w-0">
            {title && <h2 className="text-base font-semibold leading-6 text-ink">{title}</h2>}
            {description && <p className="mt-0.5 text-[13px] text-muted">{description}</p>}
          </div>
          {action && <div className="flex flex-none items-center gap-2">{action}</div>}
        </header>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  )
}
