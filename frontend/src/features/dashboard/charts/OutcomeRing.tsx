import { useMemo } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { formatDhs } from '@ilgc/credit-domain/format'
import type { CreditApplication } from '@ilgc/credit-domain/credit'
import { outcomeBreakdown, type OutcomeKey } from './chartData'

const COLOR: Record<OutcomeKey, string> = {
  approved: '#1d5fbf',
  inReview: '#b4b4b2',
  returned: '#c4242a',
}

const SIZE = 120
const STROKE = 8
const RADIUS = (SIZE - STROKE) / 2
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
const SEAM = 2

export function OutcomeRing({ applications, customer = false }: { applications: CreditApplication[]; customer?: boolean }) {
  const reduceMotion = useReducedMotion()
  const slices = useMemo(() => outcomeBreakdown(applications, customer), [applications, customer])
  const total = slices.reduce((sum, slice) => sum + slice.count, 0)
  const visible = slices.filter((slice) => slice.count > 0)

  const lengths = visible.map((slice) => (slice.count / Math.max(total, 1)) * CIRCUMFERENCE)
  const arcs = visible.map((slice, index) => ({
    slice,
    start: lengths.slice(0, index).reduce((sum, length) => sum + length, 0),
    length: Math.max(lengths[index] - (visible.length > 1 ? SEAM : 0), 0),
  }))

  return (
    <div className="@container">
      <div className="flex flex-col gap-5 @sm:flex-row @sm:items-center">
        <div className="relative flex-none" style={{ width: SIZE, height: SIZE }}>
          <svg
            width={SIZE}
            height={SIZE}
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            className="-rotate-90"
            role="img"
            aria-label={`${total} applications by outcome`}
          >
            <circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} fill="none" stroke="#efefed" strokeWidth={STROKE} />
            {arcs.map(({ slice, start, length }, index) => (
              <motion.circle
                key={slice.key}
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={RADIUS}
                fill="none"
                stroke={COLOR[slice.key]}
                strokeWidth={STROKE}
                strokeDashoffset={-start}
                initial={reduceMotion ? false : { strokeDasharray: `0 ${CIRCUMFERENCE}` }}
                animate={{ strokeDasharray: `${length} ${CIRCUMFERENCE}` }}
                transition={{ type: 'spring', bounce: 0, duration: 0.6, delay: index * 0.06 }}
              />
            ))}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[22px] font-semibold leading-7">{total}</span>
            <span className="text-[11px] text-muted">applications</span>
          </div>
        </div>

        <table className="num w-full text-[13px]">
          <thead className="sr-only">
            <tr>
              <th>Outcome</th>
              <th>Applications</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            {slices.map((slice) => (
              <tr key={slice.key} className="border-t border-rule first:border-t-0">
                <td className="whitespace-nowrap py-2 pr-3">
                  <span className="flex items-center gap-2">
                    <span className="size-2 flex-none rounded-full" style={{ background: COLOR[slice.key] }} aria-hidden />
                    {slice.label}
                  </span>
                </td>
                <td className={`py-2 pr-3 text-right ${slice.count === 0 ? 'text-muted' : 'text-ink'}`}>{slice.count}</td>
                <td className="whitespace-nowrap py-2 text-right text-muted">
                  {slice.count === 0 ? '-' : `Dhs ${formatDhs(slice.amount)}`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
