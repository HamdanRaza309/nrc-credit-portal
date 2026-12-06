import type {CreditApplication,CreditApplicationForm,DocumentKey,UserAccount} from '../domain/credit.ts'
import {DOCUMENTS} from '../domain/workflow.ts'

export function documentPath(id:string,key:DocumentKey,revision:boolean){
  return '/api/documents/'+encodeURIComponent(id)+'/'+(revision?'revision':'submitted')+'/'+key
}
export function decodeDocument(url:string) {
  const match=/^data:(application\/pdf|image\/(?:jpeg|png)|text\/plain)(?:;charset=utf-8)?(;base64)?,(.*)$/s.exec(url)
  if (!match) throw Error('Invalid attachment')
  const data=match[2] ? Buffer.from(match[3],'base64') : Buffer.from(decodeURIComponent(match[3]))
  if (!data.length || data.length>32768) throw Error('Invalid attachment size')
  return data
}
export function resolveDocuments(form:CreditApplicationForm,app?:CreditApplication){
  for(const {key} of DOCUMENTS){
    const file=form.documents[key]
    if(!file) continue
    if(app && file.contentUrl===documentPath(app.id,key,false)) file.contentUrl=app.documents[key]?.contentUrl ?? ''
    else if(app && file.contentUrl===documentPath(app.id,key,true)) file.contentUrl=app.revisionDraft?.documents[key]?.contentUrl ?? ''
    file.sizeKb=Math.ceil(decodeDocument(file.contentUrl).length/1024)
  }
}
export function view(app:CreditApplication,user:UserAccount):CreditApplication {
  const result=structuredClone(app)
  if(user.role!=='customer' || user.id!==app.ownerId) delete result.revisionDraft
  for(const [revision,form] of [[false,result],[true,result.revisionDraft]] as const){
    if(form) for(const {key} of DOCUMENTS){
      const file=form.documents[key]
      if(file) file.contentUrl=documentPath(app.id,key,revision)
    }
  }
  if(user.role==='customer'){
    result.assignedSalesId=null
    result.history=result.history.map(event=>({...event,actorId:event.role==='customer'?event.actorId:'',
      reason:event.status==='returned_applicant'?event.reason:undefined}))
    const last=app.reviews.at(-1)
    result.reviews=app.status==='approved' && last ? [{...last,reviewerId:'',reviewerName:'',reviewerTitle:'',
      verification:[],observations:''}] : []
  }
  return result
}
