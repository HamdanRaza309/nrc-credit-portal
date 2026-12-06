import type {Config} from '../config'
import type {CreditApplication} from '../../domain/credit.ts'
import {USERS} from '../../domain/users.ts'
import {coversDivision} from '../../domain/workflow.ts'
import {getTemplate, type TemplateEvent, type TemplateRole} from './templates/registry'
import {renderTemplate} from './templates/render'

export interface Message { to:string; from:string; subject:string; text:string; html:string; messageId:string }
export interface EmailTransport { send(message:Message):Promise<void>; verify?():Promise<void> }

export function workflowMessages(config:Config,app:CreditApplication,mailbox:(id:string)=>string) {
  const event=app.formKey+'.'+app.history.length
  const applicationLink=config.base+'/#/applications/'+encodeURIComponent(app.id)
  const queueLink=config.base+'/#/applications'
  if(app.division!=='National Readymix'&&app.division!=='ESI') throw Error('Unknown division')
  function notice(role:TemplateRole,templateEvent:TemplateEvent,to:string,link=applicationLink) {
    const template=getTemplate(role,templateEvent)
    if(!template) throw Error(`Missing email template: ${role}.${templateEvent}`)
    const rendered=renderTemplate(template,{reference:app.id,division:app.division,link})
    const message:Message={to:config.recipientOverride||to,from:config.senderName ? `"${config.senderName}" <${config.sender}>` : config.sender,subject:rendered.subject,text:rendered.text,html:rendered.html,messageId:'<'+event+'.'+role+'@'+config.sender.split('@')[1]+'>'}
    return {kind:role,message}
  }
  function reviewer(role:'gm'|'vice_chairman') {
    const candidates=USERS.filter(user=>user.role===role&&coversDivision(user,app.division))
    if(candidates.length!==1) throw Error('Expected one responsible reviewer')
    return mailbox(candidates[0].id)
  }
  function assignedSales() { if(!app.assignedSalesId) throw Error('Missing Sales assignment'); return mailbox(app.assignedSalesId) }
  switch(app.status) {
    case 'submitted': return [notice('applicant','submitted',mailbox(app.ownerId)),notice('sales','new_sales',app.assignedSalesId?assignedSales():config.intake[app.division],queueLink)]
    case 'sales_review': return [notice('applicant','resubmitted',mailbox(app.ownerId)),notice('sales','sales_resubmitted',assignedSales())]
    case 'gm_review': return [notice('gm','sales_forwarded',reviewer('gm'))]
    case 'vc_review': return [notice('vice_chairman','gm_forwarded',reviewer('vice_chairman'))]
    case 'returned_gm': return [notice('gm','vc_returned',reviewer('gm'))]
    case 'returned_sales': return [notice('sales','gm_returned',assignedSales())]
    case 'returned_applicant': return [notice('applicant','sales_returned',mailbox(app.ownerId))]
    case 'approved': return [notice('applicant','approved',mailbox(app.ownerId)),notice('sales','approved',assignedSales())]
    default: throw Error('Unexpected notification stage')
  }
}
