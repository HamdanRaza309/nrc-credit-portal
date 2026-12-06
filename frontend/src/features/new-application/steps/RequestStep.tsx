import { SelectField, TextField } from '@/components/ui'
import { formatDhs } from '@ilgc/credit-domain/format'
import { DIVISIONS } from '@ilgc/credit-domain/workflow'
import { StepSection } from './StepSection'
import type { StepProps } from './stepProps'

function parseAmount(text: string): number {
  const digits = text.replace(/[^\d]/g, '')
  return digits ? Number(digits) : 0
}

export function RequestStep({ form, setForm, errors, divisionLocked }: StepProps) {
  return (
    <StepSection title="Credit facility requested" description="We hereby apply for the extension of credit facility for a sum of Dhs, for purchase of items or services from your division.">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Amount requested"
          prefix="AED"
          inputMode="numeric"
          placeholder="500,000"
          value={form.amountRequested ? formatDhs(form.amountRequested) : ''}
          onValueChange={(text) => setForm((current) => ({ ...current, amountRequested: parseAmount(text) }))}
          error={errors.amountRequested}
          required
        />
        <SelectField
          label="Division" disabled={divisionLocked}
          value={form.division}
          onValueChange={(division) => setForm((current) => ({ ...current, division }))}
          options={DIVISIONS}
          placeholder="Choose a division"
          error={errors.division}
          required
        />
        <TextField
          label="Application date"
          type="date"
          value={form.applicationDate}
          onValueChange={(applicationDate) => setForm((current) => ({ ...current, applicationDate }))}
          error={errors.applicationDate}
          required
        />
      </div>
    </StepSection>
  )
}
