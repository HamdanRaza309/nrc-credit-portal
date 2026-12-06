import { DynamicRows } from '../DynamicRows'
import { newBank, newPartner } from '@ilgc/credit-domain/emptyForm'
import { StepSection } from './StepSection'
import type { StepProps } from './stepProps'

export function PeopleStep({ form, setForm, errors }: StepProps) {
  return (
    <div className="flex flex-col gap-6">
      <StepSection title="Partners and directors" item="Item 8" description="Everyone who owns or manages the business.">
        <DynamicRows
          name="partners"
          rows={form.partners}
          createRow={newPartner}
          onChange={(partners) => setForm((current) => ({ ...current, partners }))}
          errors={errors}
          addLabel="Add partner or director"
          columns={[
            { key: 'name', label: 'Name', span: 2, placeholder: 'Full name' },
            { key: 'nationality', label: 'Nationality', placeholder: 'Emirati' },
            { key: 'position', label: 'Position', placeholder: 'Managing Director' },
          ]}
        />
      </StepSection>

      <StepSection title="Bank details" item="Item 9" description="We may check with these banks, which the customer agrees to in the undertaking.">
        <DynamicRows
          name="banks"
          rows={form.banks}
          createRow={newBank}
          onChange={(banks) => setForm((current) => ({ ...current, banks }))}
          errors={errors}
          addLabel="Add bank account"
          columns={[
            { key: 'bankName', label: "Bank's name", span: 2, placeholder: 'Emirates NBD' },
            { key: 'branch', label: 'Branch', placeholder: 'Al Quoz' },
            { key: 'accountNo', label: 'Account no.', span: 1.5, inputMode: 'numeric', placeholder: '1015 0000 0000' },
          ]}
        />
      </StepSection>
    </div>
  )
}
