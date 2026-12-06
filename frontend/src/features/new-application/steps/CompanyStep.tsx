import { SelectField, TextField } from '@/components/ui'
import { EMIRATES, FIRM_TYPES } from '@ilgc/credit-domain/workflow'
import type { FirmType } from '@ilgc/credit-domain/credit'
import { StepSection } from './StepSection'
import { fieldSetters, type StepProps } from './stepProps'

export function CompanyStep({ form, setForm, errors }: StepProps) {
  const { company } = form
  const set = fieldSetters(setForm).company

  return (
    <div className="flex flex-col gap-6">
      <StepSection title="Business" item="Items 1 and 2">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Business name"
            value={company.businessName}
            onValueChange={(value) => set('businessName', value)}
            error={errors['company.businessName']}
            placeholder="As written on the trade license"
            autoComplete="organization"
            required
          />
          <TextField
            label="Nature of business"
            value={company.natureOfBusiness}
            onValueChange={(value) => set('natureOfBusiness', value)}
            error={errors['company.natureOfBusiness']}
            placeholder="For example: building contractor"
            required
          />
        </div>
      </StepSection>

      <StepSection title="Address and contact" item="Item 3">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Street address" required error={errors['company.address']} value={company.address} onValueChange={(value) => set('address', value)} className="sm:col-span-2" placeholder="Office, building and area" />
          <TextField label="P.O. Box" value={company.poBox} onValueChange={(value) => set('poBox', value)} inputMode="numeric" />
          <SelectField
            label="Emirate"
            value={company.emirate}
            onValueChange={(value) => set('emirate', value)}
            options={EMIRATES}
            placeholder="Choose an emirate"
            error={errors['company.emirate']}
            required
          />
          <TextField label="Telephone" type="tel" value={company.tel} onValueChange={(value) => set('tel', value)} error={errors['company.tel']} placeholder="+971 4 000 0000" required />
          <TextField label="Fax" type="tel" value={company.fax} onValueChange={(value) => set('fax', value)} placeholder="Optional" />
          <TextField
            label="Email"
            type="email"
            value={company.email}
            onValueChange={(value) => set('email', value)}
            error={errors['company.email']}
            placeholder="accounts@company.ae"
            autoComplete="email"
            className="sm:col-span-2"
            required
          />
        </div>
      </StepSection>

      <StepSection title="Type of firm" item="Item 4">
        <fieldset>
          <legend className="sr-only">Type of firm</legend>
          <div className="grid grid-cols-2 gap-1 rounded-control bg-raised p-1 sm:inline-grid sm:grid-cols-4">
            {FIRM_TYPES.map((type) => {
              const selected = company.firmType === type.value
              return (
                <label
                  key={type.value}
                  className={`relative flex h-9 cursor-pointer items-center justify-center rounded-[5px] px-4 text-[13px] font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-hue ${selected ? 'bg-surface text-ink ring-1 ring-line' : 'text-muted hover:text-ink'}`}
                >
                  <input
                    type="radio"
                    name="firmType"
                    value={type.value}
                    checked={selected}
                    onChange={() => set('firmType', type.value as FirmType)}
                    className="sr-only"
                  />
                  {type.label}
                </label>
              )
            })}
          </div>
        </fieldset>
      </StepSection>

      <StepSection title="History and license" item="Items 5 and 6">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Established in (year)"
            required value={company.establishedYear}
            onValueChange={(value) => set('establishedYear', value.replace(/[^\d]/g, '').slice(0, 4))}
            error={errors['company.establishedYear']}
            inputMode="numeric"
            placeholder="2014"
          />
          <TextField
            label="Estimated annual sales"
            prefix="Dhs"
            required error={errors['company.estimatedAnnualSales']} value={company.estimatedAnnualSales}
            onValueChange={(value) => {
              const digits = value.replace(/[^\d]/g, '')
              set('estimatedAnnualSales', digits ? Number(digits).toLocaleString('en-AE') : '')
            }}
            inputMode="numeric"
            placeholder="25,000,000"
          />
          <TextField
            label="Trade license no."
            value={company.tradeLicenseNo}
            onValueChange={(value) => set('tradeLicenseNo', value)}
            error={errors['company.tradeLicenseNo']}
            hint="A copy is attached in the documents step."
            required
          />
          <TextField
            label="Trade license valid up to"
            type="date"
            value={company.tradeLicenseExpiry}
            onValueChange={(value) => set('tradeLicenseExpiry', value)}
            error={errors['company.tradeLicenseExpiry']}
            required
          />
        </div>
      </StepSection>

      <StepSection title="Sponsor" item="Item 7">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Sponsor's name" value={company.sponsorName} onValueChange={(value) => set('sponsorName', value)} />
          <TextField label="Sponsor's address" value={company.sponsorAddress} onValueChange={(value) => set('sponsorAddress', value)} />
        </div>
      </StepSection>
    </div>
  )
}
