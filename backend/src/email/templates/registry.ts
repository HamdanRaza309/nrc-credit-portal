/* eslint-disable no-unused-vars -- some template fields are intentionally static. */
export type TemplateRole = 'applicant' | 'sales' | 'gm' | 'vice_chairman'
export type TemplateEvent =
  | 'submitted' | 'resubmitted' | 'sales_returned' | 'approved'
  | 'new_sales' | 'sales_resubmitted' | 'gm_returned'
  | 'sales_forwarded' | 'vc_returned' | 'gm_forwarded'

export interface TemplateData {
  reference: string
  division: string
  link: string
}

export interface TemplateDefinition {
  role: TemplateRole
  event: TemplateEvent
  subject: (data:TemplateData) => string
  preview: (data:TemplateData) => string
  heading: (data:TemplateData) => string
  body: (data:TemplateData) => string
  buttonLabel: string
}

type Key = `${TemplateRole}.${TemplateEvent}`
const entry = (role:TemplateRole,event:TemplateEvent,subject:TemplateDefinition['subject'],preview:TemplateDefinition['preview'],heading:TemplateDefinition['heading'],body:TemplateDefinition['body'],buttonLabel:string):TemplateDefinition => ({role,event,subject,preview,heading,body,buttonLabel})

export const templates: Partial<Record<Key,TemplateDefinition>> = {
  'applicant.submitted': entry('applicant','submitted',d=>`We received your application · ${d.reference}`,d=>'Your credit facility application was submitted successfully.',d=>'Application received',d=>'We received your credit facility application. Sales will review it next and contact you through the portal if anything is needed.', 'Track application'),
  'applicant.resubmitted': entry('applicant','resubmitted',d=>`We received your revised application · ${d.reference}`,d=>'Your revised application is back with Sales for review.',d=>'Revised application received',d=>'We received your revised application and sent it back to the assigned Sales reviewer. You can track its progress in the portal.', 'Track application'),
  'applicant.sales_returned': entry('applicant','sales_returned',d=>`Action needed: corrections requested · ${d.reference}`,d=>'Sales requested changes to your credit facility application.',d=>'Changes requested',d=>'Sales returned this application for corrections. Sign in to review the requested changes, update the application or documents, and resubmit it.', 'Review requested changes'),
  'applicant.approved': entry('applicant','approved',d=>`Your application was approved · ${d.reference}`,d=>'A final decision is available for your credit facility application.',d=>'Application approved',d=>'Your credit facility application has been approved. Sign in to view the decision and approved terms.', 'View decision'),
  'sales.new_sales': entry('sales','new_sales',d=>`Sales review required: New application · ${d.reference}`,d=>`A new ${d.division} application is waiting in the Sales queue.`,d=>'New application in queue',d=>'A customer submitted a new credit facility application for your division. Open the Sales queue, claim the application if appropriate, and complete the Sales review.', 'Open Sales queue'),
  'sales.sales_resubmitted': entry('sales','sales_resubmitted',d=>`Sales review required: Application resubmitted · ${d.reference}`,d=>'An applicant resubmitted an assigned application for your review.',d=>'Application resubmitted',d=>'The applicant corrected and resubmitted this assigned application. Review the updated information and documents, then continue the Sales workflow.', 'Review resubmission'),
  'sales.gm_returned': entry('sales','gm_returned',d=>`Sales action needed: GM feedback · ${d.reference}`,d=>'The General Manager returned an application for Sales revision.',d=>'GM feedback received',d=>'The General Manager returned this application for revision. Sign in to read the feedback, update the Sales review, and forward it back to the General Manager.', 'Review feedback'),
  'sales.approved': entry('sales','approved',d=>`Application approved: Sales notification · ${d.reference}`,d=>'A final approval is available for an application assigned to you.',d=>'Application approved',d=>'The application assigned to you has been approved. Sign in to view the decision and complete any next steps in the portal.', 'View decision'),
  'gm.sales_forwarded': entry('gm','sales_forwarded',d=>`GM review required: Sales forwarded application · ${d.reference}`,d=>'Sales forwarded an application for your division to your review queue.',d=>'Application ready for GM review',d=>'Sales completed its review and forwarded this application to you. Sign in to review the application and Sales recommendation, then record your decision or return it with feedback.', 'Review application'),
  'gm.vc_returned': entry('gm','vc_returned',d=>`GM action needed: Vice Chairman feedback · ${d.reference}`,d=>'The Vice Chairman returned an application for GM revision.',d=>'Vice Chairman feedback received',d=>'The Vice Chairman returned this application for revision. Sign in to read the feedback, update your GM review, and forward it back for a decision.', 'Review feedback'),
  'vice_chairman.gm_forwarded': entry('vice_chairman','gm_forwarded',d=>`Decision required: GM forwarded application · ${d.reference}`,d=>'A General Manager forwarded an application awaiting your decision.',d=>'Application ready for decision',d=>'The General Manager completed the review and forwarded this application to you. Sign in to review the application and prior recommendations, then approve or return it.', 'Review and decide'),
}

export function getTemplate(role:TemplateRole,event:TemplateEvent) {
  return templates[`${role}.${event}` as Key]
}
