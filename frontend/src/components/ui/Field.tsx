import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'

const CONTROL_BASE =
  'w-full rounded-control border bg-surface px-3 text-ink placeholder:text-[#8a8a8a] transition-[border-color,box-shadow] duration-150 focus:outline-none focus:border-hue focus:ring-3 focus:ring-hue/15'

function controlClass(invalid: boolean, extra = ''): string {
  return `${CONTROL_BASE} ${invalid ? 'border-negative' : 'border-line hover:border-control'} ${extra}`
}

interface FieldShellProps {
  label: string
  error?: string
  hint?: string
  required?: boolean
  className?: string
  children: (id: string, describedBy: string | undefined) => ReactNode
}

export function FieldShell({ label, error, hint, required, className = '', children }: FieldShellProps) {
  const id = useId()
  const messageId = `${id}-message`
  const message = error ?? hint
  return (
    <div className={`flex min-w-0 flex-col gap-2 ${className}`}>
      <label htmlFor={id} className="text-[13px] font-medium text-ink">
        {label}
        {required && <span className="text-muted"> *</span>}
      </label>
      {children(id, message ? messageId : undefined)}
      {message && (
        <p id={messageId} className={`text-xs ${error ? 'text-negative' : 'text-muted'}`}>
          {message}
        </p>
      )}
    </div>
  )
}

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  label: string
  value: string
  onValueChange: (value: string) => void
  error?: string
  hint?: string
  prefix?: string
}

export function TextField({ label, value, onValueChange, error, hint, required, prefix, className, ...rest }: TextFieldProps) {
  return (
    <FieldShell label={label} error={error} hint={hint} required={required} className={className}>
      {(id, describedBy) => (
        <div className="relative">
          {prefix && (
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-[13px] text-muted">{prefix}</span>
          )}
          <input
            id={id}
            required={required}
          value={value}
            onChange={(event) => onValueChange(event.target.value)}
            aria-invalid={Boolean(error)}
            aria-describedby={describedBy}
            className={controlClass(Boolean(error), `h-10 ${prefix ? 'pl-12' : ''}`)}
            {...rest}
          />
        </div>
      )}
    </FieldShell>
  )
}

interface TextAreaFieldProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'> {
  label: string
  value: string
  onValueChange: (value: string) => void
  error?: string
  hint?: string
}

export function TextAreaField({ label, value, onValueChange, error, hint, required, className, rows = 4, ...rest }: TextAreaFieldProps) {
  return (
    <FieldShell label={label} error={error} hint={hint} required={required} className={className}>
      {(id, describedBy) => (
        <textarea
          id={id}
          rows={rows}
          required={required}
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={controlClass(Boolean(error), 'resize-y py-2.5 leading-6')}
          {...rest}
        />
      )}
    </FieldShell>
  )
}

interface SelectFieldProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'onChange'> {
  label: string
  value: string
  onValueChange: (value: string) => void
  options: readonly string[] | { value: string; label: string }[]
  error?: string
  placeholder?: string
}

export function SelectField({ label, value, onValueChange, options, error, required, placeholder, className, ...rest }: SelectFieldProps) {
  return (
    <FieldShell label={label} error={error} required={required} className={className}>
      {(id, describedBy) => (
        <select
          id={id}
          required={required}
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={controlClass(Boolean(error), `h-10 appearance-none bg-[url("data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='16'%20height='16'%20fill='none'%20stroke='%23646464'%20stroke-width='1.5'%3E%3Cpath%20d='m4%206%204%204%204-4'/%3E%3C/svg%3E")] bg-[position:right_10px_center] bg-no-repeat pr-9 ${value ? '' : 'text-[#8a8a8a]'}`)}
          {...rest}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((option) => {
            const item = typeof option === 'string' ? { value: option, label: option } : option
            return (
              <option key={item.value} value={item.value} className="text-ink">
                {item.label}
              </option>
            )
          })}
        </select>
      )}
    </FieldShell>
  )
}
