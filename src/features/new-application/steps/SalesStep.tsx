import { SignaturePad, TextAreaField, TextField } from '@/components/ui'
import { StepSection } from './StepSection'
import { fieldSetters, type StepProps } from './stepProps'

export function SalesStep({ form, setForm, errors }: StepProps) {
  const { sales } = form
  const set = fieldSetters(setForm).sales

  return (
    <StepSection title="For official use by Ibrahim Lootah Group of Companies" description="Only our staff see this part. It goes to the Credit Controller with the application.">
      <TextAreaField
        label="Comments and recommendation for credit limit and credit period"
        value={sales.comments}
        onValueChange={(value) => set('comments', value)}
        error={errors['sales.comments']}
        rows={6}
        placeholder="Projects, expected volumes, payment history with us, and the limit and period you suggest"
        required
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Sales staff name" value={sales.staffName} onValueChange={(value) => set('staffName', value)} error={errors['sales.staffName']} required />
        <TextField label="Date" type="date" value={sales.date} onValueChange={(value) => set('date', value)} />
      </div>
      <div tabIndex={-1} data-invalid={errors['sales.signature'] ? 'true' : undefined} className="outline-none">
        <SignaturePad label="Your signature" value={sales.signature} onChange={(value) => set('signature', value)} error={errors['sales.signature']} />
      </div>
    </StepSection>
  )
}
