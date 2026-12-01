/** A transit-mixer drum, drawn for National Readymix. */
export function BrandMark({ className = 'size-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="7" fill="#141414" />
      <g fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round">
        <ellipse cx="16" cy="15" rx="9" ry="6.5" transform="rotate(-18 16 15)" />
        <path d="M9.5 12.5l7 6M14 10.5l7 6" />
        <path d="M8 24h16" />
      </g>
    </svg>
  )
}
