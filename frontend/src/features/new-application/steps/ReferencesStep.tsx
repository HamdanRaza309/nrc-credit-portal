import { SignaturePad } from '@/components/ui'
import { DynamicRows } from '../DynamicRows'
import { newAffiliate, newSignatory, newTradeReference } from '@ilgc/credit-domain/emptyForm'
import { StepSection } from './StepSection'
import type { StepProps } from './stepProps'

export function ReferencesStep({ form, setForm, errors }: StepProps) {
  return (
    <div className="flex flex-col gap-6">
      <StepSection title="Trade references" item="Item 10" description="Other suppliers who already give this customer credit. Optional. The paper label “Period of” is provisionally interpreted as credit period.">
        <DynamicRows
          name="tradeReferences"
          rows={form.tradeReferences}
          createRow={newTradeReference}
          onChange={(tradeReferences) => setForm((current) => ({ ...current, tradeReferences }))}
          errors={errors}
          addLabel="Add trade reference"
          columns={[
            { key: 'supplier', label: "Supplier's name or business", span: 2, placeholder: 'Supplier name' },
            { key: 'tel', label: 'Tel. no.', span: 1.2, placeholder: '+971' },
            { key: 'fax', label: 'Fax no.', placeholder: 'Optional' },
            { key: 'creditLimit', label: 'Credit limit allowed', span: 1.1, inputMode: 'numeric', placeholder: 'Dhs' },
            { key: 'creditPeriod', label: 'Period of credit', placeholder: '60 days' },
          ]}
        />
      </StepSection>

      <StepSection title="Authorized signatories" item="Item 11" description="People allowed to sign cheques or purchase orders, with a specimen signature.">
        <DynamicRows
          name="signatories"
          rows={form.signatories}
          createRow={newSignatory}
          onChange={(signatories) => setForm((current) => ({ ...current, signatories }))}
          errors={errors}
          addLabel="Add signatory"
          columns={[
            { key: 'name', label: 'Name', span: 1.5, placeholder: 'Full name' },
            { key: 'position', label: 'Position', placeholder: 'Partner' },
            { key: 'chequeOrLpo', label: 'Cheque / LPO', placeholder: 'Cheque & LPO' },
          ]}
          footer={(row, patch) => (
            <SignaturePad label="Specimen signature (simulated)" error={errors[`signatories.${row.id}.specimen`]} value={row.specimen} onChange={(specimen) => patch({ specimen })} compact />
          )}
        />
      </StepSection>

      <StepSection title="Subsidiary and affiliate companies in UAE" item="Item 12" description="Leave empty if there are none.">
        <DynamicRows
          name="affiliates"
          rows={form.affiliates}
          createRow={newAffiliate}
          onChange={(affiliates) => setForm((current) => ({ ...current, affiliates }))}
          errors={errors}
          addLabel="Add company"
          columns={[
            { key: 'name', label: 'Name', span: 2, placeholder: 'Company name' },
            { key: 'businessType', label: 'Type of business', span: 1.5, placeholder: 'Fit-out' },
            { key: 'poBox', label: 'P.O. Box', inputMode: 'numeric' },
            { key: 'tel', label: 'Tel. no.', span: 1.2, placeholder: '+971' },
            { key: 'fax', label: 'Fax no.', placeholder: 'Optional' },
          ]}
        />
      </StepSection>
    </div>
  )
}
