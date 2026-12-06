import { useState, type FormEvent } from 'react'
import { Button, ButtonLink, Panel, SelectField, TextAreaField, TextField, Money } from '@/components/ui'
import { findUser } from '@ilgc/credit-domain/users'
import { CHECKLIST, PAYMENT_MODES, canClaim, isWaitingOn, STAGE_TITLE } from '@ilgc/credit-domain/workflow'
import { useCreditStore, useSignedInUser } from '@/store/useCreditStore'
import type { CreditApplication } from '@ilgc/credit-domain/credit'

export function ReviewPanel({ application: app }: { application: CreditApplication }) {
  const user = useSignedInUser()
  const claim = useCreditStore(state => state.claim)
  const record = useCreditStore(state => state.recordDecision)
  const returnForRevision = useCreditStore(state => state.returnForRevision)
  const previous = app.reviews.findLast(review => review.stage === user.role && review.decision === 'approved') ?? app.reviews.at(-1)
  const [reason, setReason] = useState('')
  const [returnError, setReturnError] = useState('')
  const [limit, setLimit] = useState(String(previous?.recommendedLimit ?? app.amountRequested))
  const [period, setPeriod] = useState(previous?.creditPeriod ?? app.undertaking.paymentTerms)
  const [payment, setPayment] = useState(previous?.modeOfPayment || PAYMENT_MODES[0])
  const [notes, setNotes] = useState('')
  const [message, setMessage] = useState('')
  const [checks, setChecks] = useState<string[]>([])
  const [error, setError] = useState('')
  const final = user.role === 'vice_chairman'
  if (app.status === 'approved') {
    const approval = app.reviews.at(-1)
    return <Panel title="Approved facility">
      <p><Money amount={approval?.recommendedLimit ?? null} /> · {approval?.creditPeriod} · {approval?.modeOfPayment}</p>
      {approval?.customerMessage && <p>Message to customer: {approval.customerMessage}</p>}
    </Panel>
  }
  if (user.role === 'customer') return app.status === 'returned_applicant'
    ? <ButtonLink id="review" to={'/applications/new?draft=' + encodeURIComponent(app.id)}>Revise application</ButtonLink> : null
  if (!isWaitingOn(app, user)) return <Panel title="Assignment">{findUser(app.assignedSalesId)?.name ?? 'Awaiting a Sales claim'}</Panel>
  if (canClaim(app, user)) return <Panel title="Division Sales queue" id="review">
    <Button onClick={() => claim(app.id)}>Claim application</Button>
  </Panel>
  const save = async (event: FormEvent) => {
    event.preventDefault()
    if (!await record(app.id, { decision: 'approved', observations: notes, recommendedLimit: Number(limit),
      creditPeriod: period, modeOfPayment: payment,
      customerMessage: message, verification: checks }, app.history.length)) setError('Complete the verification, notes and terms required for this stage.')
  }
  return <Panel title={STAGE_TITLE[user.role] + ' review'} id="review">
    <form className="grid gap-4" onSubmit={save}>
      {!final && <fieldset><legend className="mb-2 font-medium">Verification checklist</legend>{CHECKLIST.map(check =>
        <label key={check} className="flex gap-2 py-1"><input type="checkbox" checked={checks.includes(check)} required
          onChange={e => setChecks(e.target.checked ? [...checks, check] : checks.filter(item => item !== check))} />{check}</label>)}</fieldset>}
      <TextAreaField label="Internal review notes" value={notes} onValueChange={setNotes} required />
      <div className="grid gap-4 md:grid-cols-3">
        <TextField label={final ? 'Final limit (AED)' : 'Recommended limit (AED)'} type="number" value={limit} onValueChange={setLimit} required />
        <TextField label="Credit period" value={period} onValueChange={setPeriod} required />
        <SelectField label="Payment method" value={payment} options={PAYMENT_MODES} onValueChange={setPayment} />
      </div>
      {final && <TextAreaField label="Customer-facing explanation (optional)" value={message} onValueChange={setMessage} />}
      {error && <p role="alert" className="text-negative">{error}</p>}
      <Button type="submit">{final ? 'Approve application' : user.role === 'sales' ? 'Forward to GM' : 'Forward to Vice Chairman'}</Button>
    </form>
    <form className="mt-5 grid gap-3 border-t border-rule pt-4" onSubmit={async event => {
      event.preventDefault()
      if (!await returnForRevision(app.id, reason, app.history.length)) setReturnError('Enter a reason for this return.')
    }}>
      <TextAreaField label={user.role === 'sales' ? 'Reason for applicant (customer-facing)' : user.role === 'gm' ? 'Internal reason for Sales' : 'Internal reason for GM'}
        value={reason} onValueChange={setReason} required />
      <Button variant="outline" type="submit" disabled={!reason.trim()}>Return for revision</Button>
      {returnError && <p role="alert">{returnError}</p>}
    </form>
  </Panel>
}
