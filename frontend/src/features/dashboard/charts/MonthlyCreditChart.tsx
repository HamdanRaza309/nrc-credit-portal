import { useMemo, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { formatDhs } from '@ilgc/credit-domain/format'
import type { CreditApplication } from '@ilgc/credit-domain/credit'
import { compactDhs, monthlyCredit, niceTicks } from './chartData'
import { useMeasuredWidth } from './useMeasuredWidth'

const HUE = '#1d5fbf'
const REQUESTED = '#b4b4b2'
const GRID = '#efefed'
const BASELINE = '#d4d4d2'

const MIN_HEIGHT = 220
const PAD = { top: 12, right: 4, bottom: 28, left: 44 }
const MAX_BAR = 24
const PAIR_GAP = 2

/** Column with a 4px rounded data end and a square foot on the baseline. */
function columnPath(x: number, y: number, width: number, height: number): string {
  const radius = Math.min(4, width / 2, height)
  return `M${x},${y + height} V${y + radius} Q${x},${y} ${x + radius},${y} H${x + width - radius} Q${x + width},${y} ${x + width},${y + radius} V${y + height} Z`
}

function LegendKey({ color }: { color: string }) {
  return (
    <svg width="10" height="12" viewBox="0 0 10 12" aria-hidden>
      <path d={columnPath(0, 0, 10, 12)} fill={color} />
    </svg>
  )
}

export function MonthlyCreditLegend() {
  return (
    <ul className="flex items-center gap-4 text-xs text-muted">
      <li className="flex items-center gap-1.5">
        <LegendKey color={REQUESTED} />
        Requested
      </li>
      <li className="flex items-center gap-1.5">
        <LegendKey color={HUE} />
        Approved limit
      </li>
    </ul>
  )
}

interface MonthlyCreditChartProps {
  applications: CreditApplication[]
  months?: number
  /** Grow to the height of the card it sits in (minimum 220px). */
  fill?: boolean
}

export function MonthlyCreditChart({ applications, months = 6, fill = false }: MonthlyCreditChartProps) {
  const [containerRef, width, measuredHeight] = useMeasuredWidth<HTMLDivElement>()
  const chartHeight = fill ? Math.max(MIN_HEIGHT, measuredHeight) : MIN_HEIGHT
  const reduceMotion = useReducedMotion()
  const [active, setActive] = useState<number | null>(null)

  const points = useMemo(() => monthlyCredit(applications, months), [applications, months])
  const ticks = useMemo(() => niceTicks(Math.max(...points.map((p) => Math.max(p.requested, p.approved)))), [points])

  const plotWidth = Math.max(width - PAD.left - PAD.right, 120)
  const plotHeight = chartHeight - PAD.top - PAD.bottom
  const top = ticks[ticks.length - 1]
  const band = plotWidth / points.length
  const barWidth = Math.max(4, Math.min(MAX_BAR, (band * 0.6 - PAIR_GAP) / 2))
  const y = (value: number) => PAD.top + plotHeight - (value / top) * plotHeight
  const activePoint = active === null ? null : points[active]

  return (
    <div ref={containerRef} className={`relative w-full ${fill ? 'min-h-[220px] flex-1' : ''}`}>
      <svg
        width={width}
        height={chartHeight}
        role="group"
        aria-label="Credit requested and approved by month"
        className={`block overflow-visible ${fill ? 'absolute inset-x-0 top-0' : ''}`}
      >
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={PAD.left} x2={PAD.left + plotWidth} y1={y(tick)} y2={y(tick)} stroke={tick === 0 ? BASELINE : GRID} strokeWidth={1} />
            <text x={PAD.left - 8} y={y(tick)} dy="0.32em" textAnchor="end" className="num fill-muted text-[11px]">
              {compactDhs(tick)}
            </text>
          </g>
        ))}

        {points.map((point, index) => {
          const center = PAD.left + band * index + band / 2
          const requestedX = center - barWidth - PAIR_GAP / 2
          const approvedX = center + PAIR_GAP / 2
          const highlighted = active === null || active === index
          return (
            <g
              key={point.key}
              tabIndex={0}
              role="img"
              aria-label={`${point.longLabel}: Dhs ${formatDhs(point.requested)} requested, Dhs ${formatDhs(point.approved)} approved`}
              onPointerEnter={() => setActive(index)}
              onPointerLeave={() => setActive(null)}
              onFocus={() => setActive(index)}
              onBlur={() => setActive(null)}
              className="cursor-default outline-none"
            >
              <rect x={PAD.left + band * index} y={PAD.top} width={band} height={plotHeight} fill="transparent" />
              {point.requested > 0 && (
                <motion.path
                  d={columnPath(requestedX, y(point.requested), barWidth, y(0) - y(point.requested))}
                  fill={REQUESTED}
                  style={{ transformBox: 'fill-box', originY: 1, opacity: highlighted ? 1 : 0.45 }}
                  initial={reduceMotion ? false : { scaleY: 0 }}
                  animate={{ scaleY: 1 }}
                  transition={{ type: 'spring', bounce: 0, duration: 0.5, delay: index * 0.03 }}
                />
              )}
              {point.approved > 0 && (
                <motion.path
                  d={columnPath(approvedX, y(point.approved), barWidth, y(0) - y(point.approved))}
                  fill={HUE}
                  style={{ transformBox: 'fill-box', originY: 1, opacity: highlighted ? 1 : 0.45 }}
                  initial={reduceMotion ? false : { scaleY: 0 }}
                  animate={{ scaleY: 1 }}
                  transition={{ type: 'spring', bounce: 0, duration: 0.5, delay: index * 0.03 + 0.03 }}
                />
              )}
              <text x={center} y={chartHeight - 8} textAnchor="middle" className={`text-[11px] ${active === index ? 'fill-ink' : 'fill-muted'}`}>
                {point.label}
              </text>
            </g>
          )
        })}
      </svg>

      {activePoint && active !== null && (
        <div
          role="presentation"
          className="pointer-events-none absolute z-10 min-w-[168px] rounded-control border border-line bg-surface px-3 py-2 text-xs shadow-[0_6px_20px_rgba(0,0,0,0.08)]"
          style={{
            left: Math.min(Math.max(PAD.left + band * active + band / 2 - 84, 0), Math.max(width - 168, 0)),
            top: 0,
          }}
        >
          <p className="font-medium text-ink">{activePoint.longLabel}</p>
          <p className="num mt-1.5 flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-muted">
              <span className="h-0.5 w-2.5 rounded-full" style={{ background: REQUESTED }} />
              Requested
            </span>
            <span className="font-medium text-ink">Dhs {formatDhs(activePoint.requested)}</span>
          </p>
          <p className="num mt-1 flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-muted">
              <span className="h-0.5 w-2.5 rounded-full" style={{ background: HUE }} />
              Approved
            </span>
            <span className="font-medium text-ink">Dhs {formatDhs(activePoint.approved)}</span>
          </p>
          <p className="num mt-1.5 text-muted">
            {activePoint.submittedCount} submitted, {activePoint.approvedCount} approved
          </p>
        </div>
      )}
    </div>
  )
}
