import type {Config} from '../config'
import type {CreditApplication} from '../../domain/credit.ts'
import {USERS} from '../../domain/users.ts'
import {coversDivision} from '../../domain/workflow.ts'

export interface Message { to: string; from: string; subject: string; text: string; messageId: string }
export interface EmailTransport {
  send(message: Message): Promise<void>
  verify?(): Promise<void>
}

export function workflowMessages(config: Config, app: CreditApplication, mailbox: (id:string) => string) {
  const event = app.formKey + '.' + app.history.length
  const link = config.base + '/#/applications/' + encodeURIComponent(app.id)
  function notice(kind:string, to:string, title:string, summary:string) {
    const message:Message = {
      to:config.recipientOverride || to, from:config.senderName ? `"${config.senderName}" <${config.sender}>` : config.sender,
      subject:app.id + ' · Credit application ' + title,
      text:[summary, 'Reference: ' + app.id, 'Division: ' + app.division, 'Sign in to view: ' + link].join('\n'),
      messageId:'<' + event + '.' + kind + '@' + config.sender.split('@')[1] + '>',
    }
    return {kind,message}
  }
  function reviewer(role:'gm'|'vice_chairman') {
    const candidates = USERS.filter(user => user.role === role && coversDivision(user,app.division))
    if (candidates.length !== 1) throw Error('Expected one responsible reviewer')
    return mailbox(candidates[0].id)
  }
  function assignedSales() {
    if (!app.assignedSalesId) throw Error('Missing Sales assignment')
    return mailbox(app.assignedSalesId)
  }
  switch(app.status) {
    case 'submitted':
    case 'sales_review': {
      const division = app.division
      if (division !== 'National Readymix' && division !== 'ESI') throw Error('Unknown division')
      const action = app.status === 'submitted' ? 'submitted' : 'resubmitted'
      return [
        notice('applicant',mailbox(app.ownerId),action,'Your credit application has been ' + action + '.'),
        notice('sales',app.assignedSalesId ? assignedSales() : config.intake[division],action,
          'A credit application has been ' + action + ' for Sales review.'),
      ]
    }
    case 'gm_review':
      return [notice('gm',reviewer('gm'),'ready for GM review','Sales has forwarded a credit application for your review.')]
    case 'vc_review':
      return [notice('vice_chairman',reviewer('vice_chairman'),'ready for Vice Chairman review','The General Manager has forwarded a credit application for your decision.')]
    case 'returned_gm':
      return [notice('gm',reviewer('gm'),'returned for revision','The Vice Chairman has requested a revised GM review.')]
    case 'returned_sales':
      return [notice('sales',assignedSales(),'returned for revision','The General Manager has requested a revised Sales review.')]
    case 'returned_applicant':
      return [notice('applicant',mailbox(app.ownerId),'returned for revision','Please sign in to see the requested corrections.')]
    case 'approved':
      return [
        notice('applicant',mailbox(app.ownerId),'approved','Your application has been approved. Sign in to view the terms.'),
        notice('sales',assignedSales(),'approved','The application assigned to you has been approved.'),
      ]
    default: throw Error('Unexpected notification stage')
  }
}
