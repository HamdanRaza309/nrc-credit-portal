import { useId, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui'
import { SPRING_UI } from '@/lib/motion'
import type { FormErrors } from '@ilgc/credit-domain/validation'

const INPUT_CLASS =
  'h-10 w-full rounded-control border bg-surface px-3 text-ink placeholder:text-[#8a8a8a] transition-[border-color,box-shadow] duration-150 focus:outline-none focus:border-hue focus:ring-3 focus:ring-hue/15'

type StringKeys<Row> = { [K in keyof Row]: Row[K] extends string ? K : never }[keyof Row] & string

export interface RowColumn<Row> {
  key: StringKeys<Row>
  label: string
  placeholder?: string
  span?: number
  inputMode?: HTMLAttributes<HTMLInputElement>['inputMode']
}

interface DynamicRowsProps<Row extends { id: string }> {
  name: string
  rows: Row[]
  columns: RowColumn<Row>[]
  createRow: () => Row
  onChange: (rows: Row[]) => void
  addLabel: string
  errors: FormErrors
  /** Extra content under a row's inputs, such as a signature pad. */
  footer?: (row: Row, patch: (changes: Partial<Row>) => void) => ReactNode
}

/** Add and remove rows of a table on the paper form. Inputs line up as a grid from the sm breakpoint. */
export function DynamicRows<Row extends { id: string }>({
  name,
  rows,
  columns,
  createRow,
  onChange,
  addLabel,
  errors,
  footer,
}: DynamicRowsProps<Row>) {
  const baseId = useId()
  const reduceMotion = useReducedMotion()
  const template = { '--cols': `${columns.map((column) => `minmax(0,${column.span ?? 1}fr)`).join(' ')} 40px` } as CSSProperties

  const patchRow = (id: string, changes: Partial<Row>) => onChange(rows.map((row) => (row.id === id ? { ...row, ...changes } : row)))
  const removeRow = (id: string) => onChange(rows.filter((row) => row.id !== id))

  return (
    <div className="flex flex-col gap-3">
      <div aria-hidden className="hidden gap-3 text-xs text-muted sm:grid sm:[grid-template-columns:var(--cols)]" style={template}>
        {columns.map((column) => (
          <span key={column.key}>{column.label}</span>
        ))}
      </div>

      <AnimatePresence initial={false}>
        {rows.map((row, rowIndex) => (
          <motion.div
            key={row.id}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={SPRING_UI}
            className="overflow-hidden"
          >
            <div className="rounded-card bg-raised p-4 sm:rounded-none sm:bg-transparent sm:p-0">
              <div className="grid gap-3 sm:items-start sm:[grid-template-columns:var(--cols)]" style={template}>
                {columns.map((column) => {
                  const inputId = `${baseId}-${row.id}-${column.key}`
                  const error = errors[`${name}.${row.id}.${column.key}`]
                  return (
                    <div key={column.key} className="flex min-w-0 flex-col gap-1.5">
                      <label htmlFor={inputId} className="text-[13px] font-medium sm:sr-only">
                        {column.label}
                      </label>
                      <input
                        id={inputId}
                        value={row[column.key] as string}
                        placeholder={column.placeholder}
                        inputMode={column.inputMode}
                        onChange={(event) => patchRow(row.id, { [column.key]: event.target.value } as Partial<Row>)}
                        aria-invalid={Boolean(error)}
                        aria-describedby={error ? `${inputId}-error` : undefined}
                        className={`${INPUT_CLASS} ${error ? 'border-negative' : 'border-line hover:border-control'}`}
                      />
                      {error && (
                        <p id={`${inputId}-error`} className="text-xs text-negative">
                          {error}
                        </p>
                      )}
                    </div>
                  )
                })}
                <button
                  type="button"
                  onClick={() => removeRow(row.id)}
                  disabled={rows.length === 1 && !['affiliates', 'tradeReferences'].includes(name)}
                  aria-label={`Remove row ${rowIndex + 1}`}
                  title="Remove this row"
                  className="inline-flex h-10 items-center justify-center gap-2 justify-self-start rounded-control px-2 text-[13px] text-muted transition-colors hover:bg-pill-negative-bg hover:text-negative disabled:pointer-events-none disabled:opacity-40 sm:w-10 sm:justify-self-auto sm:px-0"
                >
                  <Trash2 className="size-4" strokeWidth={1.6} />
                  <span className="sm:sr-only">Remove</span>
                </button>
              </div>
              {footer && <div className="mt-3">{footer(row, (changes) => patchRow(row.id, changes))}</div>}
            </div>
          </motion.div>
        ))}
      </AnimatePresence>

      <Button variant="ghost" size="sm" className="self-start" icon={<Plus className="size-4" strokeWidth={1.75} />} onClick={() => onChange([...rows, createRow()])}>
        {addLabel}
      </Button>
    </div>
  )
}
