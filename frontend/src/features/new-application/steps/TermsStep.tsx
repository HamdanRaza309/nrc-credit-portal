import { useRef, type ChangeEvent } from 'react'
import { Check, CircleAlert, FileText, Paperclip, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button, SignaturePad, TextField } from '@/components/ui'
import { DOCUMENTS, UNDERTAKING_CLAUSES, UNDERTAKING_INTRO } from '@ilgc/credit-domain/workflow'
import type { DocumentKey } from '@ilgc/credit-domain/credit'
import { StepSection } from './StepSection'
import { fieldSetters, type StepProps } from './stepProps'

const ACCEPTED_FILES = '.pdf,.jpg,.jpeg,.png,.txt'

export function TermsStep({ form, setForm, errors }: StepProps) {
  const { undertaking } = form
  const set = fieldSetters(setForm).undertaking
  const fileInputRef = useRef<HTMLInputElement>(null)
  const pendingDocument = useRef<DocumentKey | null>(null)
  const attachedCount = DOCUMENTS.filter((doc) => form.documents[doc.key]).length

  const pickFile = (key: DocumentKey) => {
    pendingDocument.current = key
    fileInputRef.current?.click()
  }

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    const key = pendingDocument.current
    event.target.value = ''
    if (!file || !key) return
    if (!/\.(pdf|jpe?g|png|txt)$/i.test(file.name) || !file.size || file.size > 32 * 1024) {
      toast.error('Choose a non-empty dummy PDF, image or text file up to 32 KB.')
      return
    }
    const reader = new FileReader()
    reader.onerror = () => toast.error('This file could not be read.')
    reader.onload = () => {
      setForm((current) => ({
        ...current,
        documents: { ...current.documents, [key]: { contentUrl: String(reader.result), fileName: file.name, sizeKb: Math.max(1, Math.round(file.size / 1024)) } },
      }))
    }
    reader.readAsDataURL(file)
  }

  const removeFile = (key: DocumentKey) =>
    setForm((current) => {
      const documents = { ...current.documents }
      delete documents[key]
      return { ...current, documents }
    })

  return (
    <div className="flex flex-col gap-6">
      <StepSection title="Terms of payment" item="Item 13">
        <TextField
          label="Terms of payment applied for"
          value={undertaking.paymentTerms}
          onValueChange={(value) => set('paymentTerms', value)}
          error={errors['undertaking.paymentTerms']}
          placeholder="For example: 60 days from invoice date"
          className="sm:max-w-md"
          required
        />
      </StepSection>

      <StepSection title="Undertaking" description="Read this to the customer, or let them read it, before they sign.">
        <div className="rounded-card bg-raised px-4 py-4 text-[13px] leading-5">
          <p className="text-muted">{UNDERTAKING_INTRO}</p>
          <ol className="mt-3 flex flex-col gap-2">
            {UNDERTAKING_CLAUSES.map((clause, index) => (
              <li key={clause} className="flex gap-2.5">
                <span className="w-4 flex-none font-medium">{String.fromCharCode(65 + index)}.</span>
                <span>{clause}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="flex cursor-pointer items-start gap-3 text-sm">
            <span className="relative mt-0.5 flex size-[18px] flex-none items-center justify-center">
              <input
                type="checkbox"
                checked={undertaking.agreed}
                onChange={(event) => set('agreed', event.target.checked)}
                aria-invalid={Boolean(errors['undertaking.agreed'])}
                className={`peer size-[18px] cursor-pointer appearance-none rounded-[4px] border bg-surface transition-colors checked:border-primary checked:bg-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hue ${errors['undertaking.agreed'] ? 'border-negative' : 'border-control'}`}
              />
              <Check className="pointer-events-none absolute size-3.5 text-white opacity-0 peer-checked:opacity-100" strokeWidth={3} />
            </span>
            <span>The customer has read and agrees to the undertaking above, including the 12% surcharge on late payments.</span>
          </label>
          {errors['undertaking.agreed'] && <p className="pl-[30px] text-xs text-negative">{errors['undertaking.agreed']}</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <TextField
            label="Name"
            value={undertaking.signerName}
            onValueChange={(value) => set('signerName', value)}
            error={errors['undertaking.signerName']}
            placeholder="Person signing"
            required
          />
          <TextField label="Title" required error={errors['undertaking.signerTitle']} value={undertaking.signerTitle} onValueChange={(value) => set('signerTitle', value)} placeholder="Managing Director" />
          <TextField label="Company seal (simulated)" required value={undertaking.seal} error={errors['undertaking.seal']} onValueChange={(value) => set('seal', value)} />
          <TextField label="Company" required error={errors['undertaking.signerCompany']} value={undertaking.signerCompany} onValueChange={(value) => set('signerCompany', value)} />
        </div>
        <div tabIndex={-1} data-invalid={errors['undertaking.signature'] ? 'true' : undefined} className="outline-none">
          <SignaturePad
            label="Applicant signature (simulated)"
            value={undertaking.signature}
            onChange={(value) => set('signature', value)}
            error={errors['undertaking.signature']}
          />
        </div>
      </StepSection>

      <StepSection
        title="Documents included"
        description="Use dummy files only, up to 32 KB each. All seven are required for submission."
        item={`${attachedCount} of ${DOCUMENTS.length} attached`}
      >
        <input ref={fileInputRef} type="file" accept={ACCEPTED_FILES} onChange={handleFile} className="hidden" tabIndex={-1} aria-hidden />
        <ul className="flex flex-col">
          {DOCUMENTS.map((doc) => {
            const file = form.documents[doc.key]
            return (
              <li key={doc.key} className="flex flex-col gap-2 border-t border-rule py-3 first:border-t-0 first:pt-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <span className="flex items-center gap-2.5 text-sm">
                  <span className={`flex size-5 flex-none items-center justify-center rounded-full ${file ? 'bg-positive text-white' : 'border border-control'}`} aria-hidden>
                    {file && <Check className="size-3" strokeWidth={3} />}
                  </span>
                  {doc.label}
                </span>
                {file ? (
                  <span className="inline-flex h-8 max-w-full items-center gap-2 self-start rounded-full bg-raised pl-3 pr-1 text-[13px] sm:self-auto">
                    <FileText className="size-3.5 flex-none text-muted" strokeWidth={1.75} />
                    <span className="truncate">{file.fileName}</span>
                    <span className="num flex-none text-xs text-muted">{file.sizeKb} KB</span>
                    <Button variant="outline" size="sm" onClick={() => pickFile(doc.key)}>Replace</Button>
                    <button
                      type="button"
                      onClick={() => removeFile(doc.key)}
                      aria-label={`Remove ${doc.label}`}
                      className="flex size-6 flex-none items-center justify-center rounded-full text-muted transition-colors hover:bg-active hover:text-ink"
                    >
                      <X className="size-3.5" strokeWidth={2} />
                    </button>
                  </span>
                ) : (
                  <Button variant="outline" size="sm" className="self-start sm:self-auto" icon={<Paperclip className="size-3.5" strokeWidth={1.75} />} onClick={() => pickFile(doc.key)}>
                    Attach file
                  </Button>
                )}
              </li>
            )
          })}
        </ul>
        {attachedCount < DOCUMENTS.length && (
          <p className="flex items-start gap-2 rounded-card border border-[#fde68a] bg-pill-warning-bg px-4 py-3 text-[13px] leading-5 text-pill-warning-ink">
            <CircleAlert className="mt-0.5 size-4 flex-none" strokeWidth={1.75} />
            {DOCUMENTS.length - attachedCount} {DOCUMENTS.length - attachedCount === 1 ? 'document is' : 'documents are'} still missing. Attach these before submission.
          </p>
        )}
      </StepSection>
    </div>
  )
}
