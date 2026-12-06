import type {DatabaseSync} from 'node:sqlite'
import {transaction} from '../db'
import type {EmailTransport} from './messages'

const maxAttempts=5
// Claim synchronously, then release the database transaction before any network I/O.
export async function deliverOne(db:DatabaseSync, provider:string, transport:EmailTransport, now=Date.now(), redirectTo?:string) {
  const job=transaction(db,()=>{
    db.prepare("UPDATE mail_jobs SET status='failed',last_error='lease expired after final attempt' WHERE status='sending' AND attempts>=? AND due<=? AND transport=?").run(maxAttempts,now,provider)
    return db.prepare(`UPDATE mail_jobs SET status='sending',attempts=attempts+1,due=? WHERE id=(
      SELECT id FROM mail_jobs WHERE transport=? AND status IN ('pending','retry','sending') AND due<=? AND attempts<? ORDER BY due,id LIMIT 1
    ) RETURNING id,attempts,message,kind,recipient`).get(now+120000,provider,now,maxAttempts)
  })
  if (!job) return false
  const attempts=Number(job.attempts)
  const message = JSON.parse(String(job.message))
  const referenceMatch = String(message.subject).match(/CFA-[A-Za-z0-9-]+/)
  const reference = referenceMatch?.[0] ?? 'unknown'
  try {
    if (redirectTo) message.to = redirectTo
    await transport.send(message)
  } catch(error) {
    // Only retain a coarse provider error category; provider replies may contain PII.
    const raw=error instanceof Error && 'code' in error ? error.code : ''
    const category=['EAUTH','ETIMEDOUT','ECONNECTION','EENVELOPE','EMESSAGE'].includes(String(raw)) ? String(raw) : 'delivery_error'
    db.prepare("UPDATE mail_jobs SET status=?,due=?,last_error=? WHERE id=? AND attempts=? AND status='sending'").run(
      attempts>=maxAttempts?'failed':'retry',now+30000*2**(attempts-1),category,job.id,attempts)
    console.warn(`[email] ${attempts>=maxAttempts?'failed':'retry'} | reference=${reference} role=${job.kind} to=${redirectTo ?? job.recipient} job=${job.id} reason=${category}`)
    return true
  }
  const receipt = db.prepare("UPDATE mail_jobs SET status='accepted',finished=?,last_error=NULL WHERE id=? AND attempts=? AND status='sending'").run(now,job.id,attempts)
  if (receipt.changes) {
    const outcome = provider === 'capture' ? 'captured locally' : 'accepted by ' + provider
    console.info(`[email] ${outcome} | reference=${reference} to=${redirectTo ?? job.recipient} role=${job.kind} job=${job.id} attempt=${attempts}`)
  }
  return true
}
