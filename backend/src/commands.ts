import type {DatabaseSync} from 'node:sqlite'
import {z} from 'zod'
import {DOCUMENTS} from '../domain/workflow.ts'
import type {CreditApplication,DocumentKey,UserAccount} from '../domain/credit.ts'
import type {Config} from './config'
import {workflow} from './workflow'
import {applications,transaction,writeApp} from './db'
import {resolveDocuments} from './documents'
import {workflowMessages} from './email/messages'

const str=z.string().max(8192)
const fields=<K extends string>(...keys:K[])=>Object.fromEntries(keys.map(k=>[k,str])) as Record<K,typeof str>
const rows=<K extends string>(...keys:K[])=>z.array(z.object(fields(...keys))).max(100)
const document=z.object({fileName:z.string().min(1).max(255),sizeKb:z.number(),contentUrl:z.string().max(140000)})
const form=z.object({
  ...fields('applicationDate','division','ownerId'),formKey:z.uuid(), amountRequested:z.number().finite(),
  company:z.object({...fields('businessName','natureOfBusiness','poBox','emirate','address','tel','fax','email','establishedYear',
    'estimatedAnnualSales','tradeLicenseNo','tradeLicenseExpiry','sponsorName','sponsorAddress'),firmType:z.enum(['sole_proprietor','partnership','llc','corporation'])}),
  partners:rows('id','name','nationality','position'),banks:rows('id','bankName','branch','accountNo'),
  tradeReferences:rows('id','supplier','tel','fax','creditLimit','creditPeriod'),signatories:rows('id','name','position','chequeOrLpo','specimen'),
  affiliates:rows('id','name','businessType','poBox','tel','fax'),
  undertaking:z.object({...fields('paymentTerms','seal','signerName','signerTitle','signerCompany','signature'),agreed:z.boolean()}),
  documents:z.partialRecord(z.enum(DOCUMENTS.map(d=>d.key) as [DocumentKey,...DocumentKey[]]),document),
})
const id=z.string().min(1).max(100), version=z.int().nonnegative()
const schema=z.discriminatedUnion('action',[
  z.object({action:z.literal('saveDraft'),form}),z.object({action:z.literal('submit'),form}),
  z.object({action:z.literal('revision'),id,form,version,resubmit:z.boolean()}),
  z.object({action:z.literal('claim'),id}),z.object({action:z.literal('return'),id,reason:str,version}),
  z.object({action:z.literal('review'),id,version,input:z.object({decision:z.literal('approved'),observations:str,
    creditPeriod:str,modeOfPayment:str,customerMessage:str,verification:z.array(str).max(10),recommendedLimit:z.number().positive()})}),
])

export class Conflict extends Error {}
function enqueue(db:DatabaseSync,config:Config,app:CreditApplication){
  function mailbox(id:string) {
    if(config.recipientOverride) return config.recipientOverride
    if(config.demo) return id+'@example.invalid'
    const row=db.prepare('SELECT verified_email FROM accounts WHERE id=?').get(id)
    if(!row) throw Error('Verified account mailbox unavailable')
    return String(row.verified_email)
  }
  const event=app.formKey+'.'+app.history.length
  for(const {kind,message} of workflowMessages(config,app,mailbox)){
    db.prepare('INSERT INTO mail_jobs(event,kind,recipient,message,transport) VALUES (?,?,?,?,?)')
      .run(event,kind,message.to,JSON.stringify(message),config.transport)
  }
}

export function command(db:DatabaseSync,config:Config,user:UserAccount,body:unknown) {
  const cmd=schema.parse(body)
  return transaction(db,()=>{
    const existing=applications(db)
    const state=workflow(existing,user.id).getState
    let result:string|boolean|null=false
    if ('form' in cmd){
      const app=existing.find(item=>item.formKey===cmd.form.formKey)
      if(user.role!=='customer' || cmd.form.ownerId!==user.id || (app && app.ownerId!==user.id)) throw new Conflict()
      if(cmd.action==='submit' && app && app.status!=='draft') return app.id
      try { resolveDocuments(cmd.form,app) } catch {throw new Conflict()}
    }
    switch(cmd.action){
      case 'saveDraft': state().saveDraft(cmd.form); break
      case 'submit': result=state().submitApplication(cmd.form); break
      case 'revision': result=state().saveRevision(cmd.id,cmd.form,cmd.version,cmd.resubmit); break
      case 'claim': result=state().claim(cmd.id); break
      case 'return': result=state().returnForRevision(cmd.id,cmd.reason,cmd.version); break
      case 'review': result=state().recordDecision(cmd.id,cmd.input,cmd.version); break
    }
    const updated=state().applications.find(app=>!existing.includes(app))
    if(!updated || (!result && cmd.action!=='saveDraft')) throw new Conflict()
    writeApp(db,updated)
    if(cmd.action==='submit' || cmd.action==='review' || cmd.action==='return' || (cmd.action==='revision' && cmd.resubmit)) {
      enqueue(db,config,updated)
    }
    return result || true
  })
}
