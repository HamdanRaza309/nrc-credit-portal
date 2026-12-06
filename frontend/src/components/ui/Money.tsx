import { formatDhs } from '@ilgc/credit-domain/format'

interface MoneyProps {
  amount: number | null
  className?: string
  bold?: boolean
}

/** Dhs amount with the unit as a quieter prefix; a missing amount is a grey dash. */
export function Money({ amount, className = '', bold = false }: MoneyProps) {
  if (amount === null) return <span className={`text-muted ${className}`}>-</span>
  return (
    <span className={`num whitespace-nowrap ${className}`}>
      <span className="mr-1 text-[max(11px,0.8em)] font-normal text-muted">Dhs</span>
      <span className={bold ? 'font-semibold' : ''}>{formatDhs(amount)}</span>
    </span>
  )
}
