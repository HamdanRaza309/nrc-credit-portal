import { useRef, useState, type PointerEvent } from 'react'
import { Eraser, PenLine } from 'lucide-react'
import { SIGNATURE_VIEWBOX } from '@ilgc/credit-domain/signature'

const VIEW_WIDTH = 300
const VIEW_HEIGHT = 90

interface SignatureViewProps {
  path: string
  className?: string
  label?: string
}

export function SignatureView({ path, className = 'h-12 w-40', label = 'Signature' }: SignatureViewProps) {
  if (!path) return <span className="text-muted">Not signed</span>
  return (
    <svg viewBox={SIGNATURE_VIEWBOX} className={className} role="img" aria-label={label}>
      <path d={path} fill="none" stroke="#14243f" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

interface SignaturePadProps {
  label: string
  value: string
  onChange: (path: string) => void
  error?: string
  compact?: boolean
}

type Point = [number, number]

function toPath(points: Point[]): string {
  if (points.length === 1) {
    const [x, y] = points[0]
    return `M ${x} ${y} l 0.1 0.1`
  }
  let d = `M ${points[0][0]} ${points[0][1]}`
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i]
    const [nx, ny] = points[i + 1]
    d += ` Q ${x} ${y} ${((x + nx) / 2).toFixed(1)} ${((y + ny) / 2).toFixed(1)}`
  }
  const [lx, ly] = points[points.length - 1]
  return `${d} L ${lx} ${ly}`
}

/** Pointer-captured pad: the stroke follows the finger 1:1 and is stored as SVG path data. */
export function SignaturePad({ label, value, onChange, error, compact = false }: SignaturePadProps) {
  const surfaceRef = useRef<SVGSVGElement>(null)
  const strokeRef = useRef<Point[]>([])
  const [liveStroke, setLiveStroke] = useState('')

  const toViewPoint = (event: PointerEvent<SVGSVGElement>): Point => {
    const rect = surfaceRef.current!.getBoundingClientRect()
    const x = ((event.clientX - rect.left) / rect.width) * VIEW_WIDTH
    const y = ((event.clientY - rect.top) / rect.height) * VIEW_HEIGHT
    return [Math.round(x * 10) / 10, Math.round(y * 10) / 10]
  }

  const handleDown = (event: PointerEvent<SVGSVGElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    strokeRef.current = [toViewPoint(event)]
    setLiveStroke(toPath(strokeRef.current))
  }

  const handleMove = (event: PointerEvent<SVGSVGElement>) => {
    if (!strokeRef.current.length) return
    strokeRef.current.push(toViewPoint(event))
    setLiveStroke(toPath(strokeRef.current))
  }

  const handleUp = () => {
    if (!strokeRef.current.length) return
    onChange(`${value} ${toPath(strokeRef.current)}`.trim())
    strokeRef.current = []
    setLiveStroke('')
  }

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-medium text-ink">{label}</span>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="inline-flex items-center gap-1 rounded-control px-1.5 py-0.5 text-xs text-muted transition-colors hover:bg-active hover:text-ink"
          >
            <Eraser className="size-3.5" strokeWidth={1.75} />
            Clear
          </button>
        )}
      </div>
      <div
        className={`relative overflow-hidden rounded-control border bg-surface ${error ? 'border-negative' : 'border-line'} aspect-[10/3] w-full ${compact ? 'max-w-[300px]' : 'max-w-[420px]'}`}
      >
        {!value && !liveStroke && (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 text-[13px] text-[#8a8a8a]">
            <PenLine className="size-4" strokeWidth={1.5} />
            Sign here with mouse or finger
          </span>
        )}
        <span className="pointer-events-none absolute inset-x-6 bottom-5 h-px bg-rule" aria-hidden />
        <svg
          ref={surfaceRef}
          viewBox={SIGNATURE_VIEWBOX}
          className="absolute inset-0 size-full cursor-crosshair touch-none"
          role="img"
          aria-label={`${label} pad`}
          onPointerDown={handleDown}
          onPointerMove={handleMove}
          onPointerUp={handleUp}
          onPointerCancel={handleUp}
        >
          <path
            d={`${value} ${liveStroke}`}
            fill="none"
            stroke="#14243f"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {error && <p className="text-xs text-negative">{error}</p>}
    </div>
  )
}
