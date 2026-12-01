import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router-dom'

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
type Size = 'sm' | 'md'

const VARIANT_CLASS: Record<Variant, string> = {
  primary: 'bg-primary text-white hover:bg-[#2a2a2a]',
  secondary: 'bg-secondary text-ink hover:bg-[#dadada]',
  outline: 'bg-surface text-ink border border-control hover:bg-raised',
  ghost: 'text-ink hover:bg-active',
  danger: 'bg-surface text-negative border border-[#efc2bf] hover:bg-pill-negative-bg',
}

const SIZE_CLASS: Record<Size, string> = {
  sm: 'h-8 px-3 gap-1.5 text-[13px]',
  md: 'h-9 px-4 gap-2 text-sm',
}

function buttonClass(variant: Variant = 'primary', size: Size = 'md', extra = ''): string {
  return [
    'inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-control font-medium',
    'transition-[background-color,transform,opacity] duration-150 ease-out active:scale-[0.97] active:duration-75',
    'disabled:opacity-50 disabled:active:scale-100',
    VARIANT_CLASS[variant],
    SIZE_CLASS[size],
    extra,
  ].join(' ')
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  icon?: ReactNode
}

export function Button({ variant, size, icon, className = '', children, type = 'button', ...rest }: ButtonProps) {
  return (
    <button type={type} className={buttonClass(variant, size, className)} {...rest}>
      {icon}
      {children}
    </button>
  )
}

interface ButtonLinkProps extends LinkProps {
  variant?: Variant
  size?: Size
  icon?: ReactNode
}

export function ButtonLink({ variant, size, icon, className = '', children, ...rest }: ButtonLinkProps) {
  return (
    <Link className={buttonClass(variant, size, className)} {...rest}>
      {icon}
      {children}
    </Link>
  )
}
