import type { ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'

export interface BarListRow {
  key: string
  label: ReactNode
  /** Bar length; null draws no bar. */
  value: number | null
  valueLabel: ReactNode
  meta?: ReactNode
  color: string
  ariaLabel: string
}

interface BarListProps {
  rows: BarListRow[]
  /** Scale maximum; defaults to the largest value. */
  max?: number
  thickness?: number
}

/** Horizontal bars from one left baseline, the value at the tip, a 4px rounded data end. */
export function BarList({ rows, max, thickness = 8 }: BarListProps) {
  const reduceMotion = useReducedMotion()
  const scaleMax = max ?? Math.max(...rows.map((row) => row.value ?? 0), 0)

  return (
    <ul className="flex flex-col gap-3.5">
      {rows.map((row, index) => {
        const share = scaleMax > 0 && row.value ? (row.value / scaleMax) * 100 : 0
        return (
          <li key={row.key} tabIndex={0} aria-label={row.ariaLabel} className="group rounded-control outline-offset-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 text-[13px]">
              <span className="min-w-0 max-w-full shrink-0 truncate text-ink">{row.label}</span>
              <span className="num ml-auto flex flex-none items-baseline gap-2">
                {row.meta && <span className="text-xs text-muted">{row.meta}</span>}
                <span className="text-ink">{row.valueLabel}</span>
              </span>
            </div>
            <div className="mt-1.5 flex items-center" style={{ height: thickness }}>
              {share > 0 && (
                <motion.span
                  className="block h-full rounded-r-[4px] transition-[filter] duration-150 group-hover:brightness-110 group-focus-visible:brightness-110"
                  style={{ width: `${Math.max(share, 1)}%`, background: row.color, originX: 0 }}
                  initial={reduceMotion ? false : { scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ type: 'spring', bounce: 0, duration: 0.5, delay: index * 0.03 }}
                />
              )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
