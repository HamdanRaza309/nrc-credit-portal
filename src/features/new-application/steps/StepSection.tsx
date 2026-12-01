import type { ReactNode } from 'react'

export function StepSection({ title, item, description, children }: { title: string; item?: string; description?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 border-t border-rule pt-6 first:border-t-0 first:pt-0">
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <h3 className="text-[15px] font-semibold leading-6">{title}</h3>
          {description && <p className="mt-0.5 text-[13px] text-muted">{description}</p>}
        </div>
        {item && <span className="flex-none text-xs text-muted">{item}</span>}
      </div>
      {children}
    </section>
  )
}
