import {roster} from '../src/roster.ts'
import {setUsers} from '../domain/users.ts'
setUsers(roster())
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import express from 'express'
import { api } from '../src/api.ts'
import { configuration } from '../src/config.ts'
import { openDatabase, applications, writeApp } from '../src/db.ts'
import { provision } from '../src/auth.ts'
import { createTransport } from '../src/email/transports.ts'
import { deliverOne } from '../src/email/worker.ts'
import { CHECKLIST } from '../domain/workflow.ts'
import {syncRoster} from '../src/roster.ts'
import {workflowMessages} from '../src/email/messages.ts'
import {command} from '../src/commands.ts'
import { createSeedApplications, sampleForm } from '../domain/seed.ts'

const settings = { DEMO_MODE:'false', EMAIL_TRANSPORT:'capture', APP_BASE_URL:'http://localhost:5173',
  EMAIL_FROM:'portal@example.invalid', NRC_INTAKE_EMAIL:'nrc@example.invalid', ESI_INTAKE_EMAIL:'esi@example.invalid' }

test('SMTP validates settings without revealing secret values', () => {
  assert.throws(() => configuration({EMAIL_TRANSPORT:'gmail', GMAIL_APP_PASSWORD:'hidden-value'}), error => {
    for (const key of ['GMAIL_SMTP_USER','APP_BASE_URL','EMAIL_FROM','NRC_INTAKE_EMAIL','ESI_INTAKE_EMAIL']) assert(error.message.includes(key))
    return !error.message.includes('hidden-value')
  })
  assert.throws(() => configuration({...settings,EMAIL_TRANSPORT:'gmail'}), /GMAIL_APP_PASSWORD/)
  const smtp = {...settings,EMAIL_TRANSPORT:'gmail',EMAIL_FROM:'portal@example.org',NRC_INTAKE_EMAIL:'nrc@example.org',
    ESI_INTAKE_EMAIL:'esi@example.org',GMAIL_SMTP_USER:'test@example.org',GMAIL_APP_PASSWORD:'placeholder'}
  for(const port of [465,587]) assert.equal(configuration({...smtp,GMAIL_SMTP_PORT:String(port)}).smtp.port,port)
  assert.throws(()=>configuration({...smtp,GMAIL_SMTP_PORT:'25'}),/GMAIL_SMTP_PORT/)
})

for(const [division,sales,intake] of [['National Readymix','suresh',settings.NRC_INTAKE_EMAIL],['ESI','omar',settings.ESI_INTAKE_EMAIL]]) {
  test(division+' private HTTP submission, revision and capture delivery',async t=>{
    const directory=mkdtempSync(join(tmpdir(),'credit-test-'))
    const config=configuration({...settings,DATABASE_PATH:join(directory,'state.sqlite')})
    const db=openDatabase(config)
    t.after(()=>{db.close();rmSync(directory,{recursive:true,force:true})})
    const server=express().use('/api',api(db,config)).listen(0,'127.0.0.1')
    await once(server,'listening')
    t.after(()=>server.close())
    const base='http://127.0.0.1:'+server.address().port
    const cookies={}
    function request(path,user,body){
      return fetch(base+path,{method:body?'POST':'GET',headers:{cookie:cookies[user]??'','X-Portal-Request':'1',
        'X-Portal-Account':user,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined})
    }
    const wrongDivision=sales==='omar'?'suresh':'omar'
    const gm = division==='ESI' ? 'nadia' : 'priya'
    for(const id of ['fahad','noor',sales,wrongDivision,gm,'khalid']){
      const password='synthetic-test-password'
      provision(db,id,id+'-verified@example.invalid',password)
      const login=await request('/api/login',id,{username:id,password})
      assert.equal(login.status,200)
      cookies[id]=login.headers.get('set-cookie').split(';')[0]
    }
    assert.equal((await request('/api/login','',{username:'fahad',password:'Nrc@2026'})).status,401)
    const send=(user,body)=>request('/api/commands',user,body)
    const jobs=()=>db.prepare('SELECT * FROM mail_jobs ORDER BY id').all()
    const form={...sampleForm('fahad'),division}
    form.company.email='unverified@example.invalid'
    assert.equal((await send('fahad',{action:'saveDraft',form})).status,200)
    db.exec("CREATE TRIGGER simulate_failure BEFORE INSERT ON mail_jobs WHEN NEW.kind='sales' BEGIN SELECT RAISE(ABORT,'test'); END")
    assert.equal((await send('fahad',{action:'submit',form})).status,500)
    assert.equal(applications(db)[0].status,'draft')
    assert.equal(jobs().length,0)
    db.exec('DROP TRIGGER simulate_failure')
    const replies=await Promise.all([send('fahad',{action:'submit',form}),send('fahad',{action:'submit',form})])
    const [first,duplicate]=await Promise.all(replies.map(r=>r.json()))
    const id=first.result
    assert.equal(id,duplicate.result)
    assert.equal(first.applications[0].status,'submitted')
    const path=first.applications[0].documents.ownerPassport.contentUrl
    assert.equal((await request(path,'')).status,401)
    assert.equal((await request(path,'noor')).status,404)
    assert.equal((await request(path,wrongDivision)).status,404)
    assert.match(await (await request(path,'fahad')).text(),/SYNTHETIC/)
    assert.deepEqual(jobs().map(j=>j.recipient),['fahad-verified@example.invalid',intake])
    assert.equal((await send(wrongDivision,{action:'claim',id})).status,409)
    assert.equal((await send(sales,{action:'claim',id})).status,200)
    assert.equal((await send(sales,{action:'return',id,version:3,reason:'Replace document'})).status,200)
    const returned=(await (await request('/api/state','fahad')).json()).applications[0]
    assert.equal(returned.assignedSalesId,null)
    assert.equal(returned.history.at(-1).actorId,'')
    const revision={action:'revision',id,version:returned.history.length,form:returned,resubmit:true}
    assert.equal((await send('noor',revision)).status,409)
    assert.equal((await send('fahad',revision)).status,200)
    assert.equal((await send('fahad',revision)).status,409)
    const assigned=sales+'-verified@example.invalid'
    assert.deepEqual(jobs().map(j=>j.recipient),['fahad-verified@example.invalid',intake,'fahad-verified@example.invalid','fahad-verified@example.invalid',assigned])
    assert.equal(new Set(jobs().map(j=>j.event)).size,3)
    const capture=createTransport(config)
    let intakeAvailable=false
    const flaky={async send(message){
      if(message.to===assigned || (message.to===intake && !intakeAvailable)) throw Error('sensitive provider response')
      await capture.send(message)
    }}
    async function drain(now){while(await deliverOne(db,'capture',flaky,now)){ /* drain due recipients */ }}
    await drain(1000)
    assert.deepEqual(jobs().map(j=>j.status),['accepted','retry','accepted','accepted','retry'])
    intakeAvailable=true
    assert.equal(await deliverOne(db,'capture',flaky,30999),false)
    for(const now of [31000,91000,211000,451000]) await drain(now)
    assert.deepEqual(jobs().map(j=>j.status),['accepted','accepted','accepted','accepted','failed'])
    assert.equal(jobs()[4].attempts,5)
    assert.equal(jobs()[4].last_error,'delivery_error')
    const accepted=jobs().filter(job=>job.status==='accepted').map(job=>JSON.parse(job.message))
    assert.deepEqual(capture.messages.toSorted((a,b)=>a.messageId.localeCompare(b.messageId)),
      accepted.toSorted((a,b)=>a.messageId.localeCompare(b.messageId)))
    for(const [index,job] of jobs().entries()){
      const message=JSON.parse(job.message)
      if(index===2){
        assert.equal(message.subject,'Action needed: corrections requested · '+id)
        assert(!message.text.includes('Replace document'))
        continue
      }
      assert.equal(message.subject,(index<2
        ? (job.kind==='applicant'?'We received your application · ':'Sales review required: New application · ')
        : (job.kind==='applicant'?'We received your revised application · ':'Sales review required: Application resubmitted · '))+id)
      assert.equal(message.from,settings.EMAIL_FROM)
      assert(message.text.includes(index<2 ? (job.kind==='applicant'?'submitted':'new credit facility application') : (job.kind==='applicant'?'revised application':'resubmitted')))
      assert(message.text.includes(config.base+'/#/applications/'+id) || message.text.includes(config.base+'/#/applications'))
      assert(message.text.includes('Division: '+division))
      assert(!/DEMO-1001|passport|50000|Replace document|unverified|Example Bank/i.test(message.text))
      assert.equal(message.attachments,undefined)
      assert(message.html.includes(config.base+'/#/applications/'+id) || message.html.includes(config.base+'/#/applications'))
    }
    const reopened=openDatabase(config)
    try {assert.equal(applications(reopened)[0].assignedSalesId,sales);assert.equal(applications(reopened)[0].status,'sales_review')}
    finally {reopened.close()}
    const review={decision:'approved',verification:CHECKLIST,observations:'private observations',
      recommendedLimit:41000,creditPeriod:'30 days',modeOfPayment:'Bank transfer',customerMessage:''}
    for(const [actor,action,recipients] of [
      [sales,'review',[gm]], [gm,'return',[sales]], [sales,'review',[gm]], [gm,'review',['khalid']],
      ['khalid','return',[gm]], [gm,'review',['khalid']], ['khalid','review',['fahad',sales]],
    ]){
      const version=applications(db)[0].history.length
      const body=action==='return'?{action,id,version,reason:'private reason'}:{action,id,version,input:review}
      const previous=capture.messages.length
      assert.equal((await send(actor,body)).status,200)
      assert.equal((await send(actor,body)).status,409)
      while(await deliverOne(db,'capture',capture)) { /* deliver this handoff */ }
      const messages=capture.messages.slice(previous)
      assert.deepEqual(messages.map(m=>m.to),recipients.map(r=>r+'-verified@example.invalid'))
      for(const message of messages){
        assert(message.text.includes(config.base+'/#/applications/'+id))
        assert(!/private reason|private observations|41000/.test(message.text))
      }
    }
  })
}

test('roster sync updates a stable account and rejects invalid assigned scope',()=>{
  const dir=mkdtempSync(join(tmpdir(),'roster-test-'))
  const config=configuration({...settings,DATABASE_PATH:join(dir,'db.sqlite')})
  const db=openDatabase(config)
  try {
    const base=roster()
    assert.equal(base.length,11)
    assert.equal(new Set(base.map(user=>user.id)).size,11)
    assert.equal(new Set(base.map(user=>user.email)).size,1)
    writeApp(db,createSeedApplications().find(app=>app.assignedSalesId==='suresh'))
    syncRoster(db,base)
    const renamed=base.map(user=>user.id==='suresh'?{...user,name:'New Sales Name',email:'new@example.org'}:user)
    syncRoster(db,renamed)
    assert.equal(db.prepare("SELECT verified_email FROM accounts WHERE id='suresh'").get().verified_email,'new@example.org')
    assert.equal(applications(db).find(app=>app.assignedSalesId==='suresh').assignedSalesId,'suresh')
    assert.throws(()=>syncRoster(db,renamed.map(user=>user.id==='suresh'?{...user,divisions:['ESI']}:user)),/assignment invalid/)
  } finally {db.close();rmSync(dir,{recursive:true,force:true})}
})

test('shared notification address keeps 11 logins and two submission jobs',()=>{
  const dir=mkdtempSync(join(tmpdir(),'shared-mail-test-'))
  const config=configuration({...settings,NRC_INTAKE_EMAIL:'hamdan.metasense@gmail.com',DATABASE_PATH:join(dir,'db.sqlite')})
  const db=openDatabase(config)
  try {
    const users=syncRoster(db)
    assert.equal(db.prepare('SELECT COUNT(*) AS count FROM accounts').get().count,11)
    assert.equal(db.prepare('SELECT COUNT(DISTINCT verified_email) AS count FROM accounts').get().count,1)
    const applicant=users.find(user=>user.id==='fahad')
    const form=sampleForm(applicant.id)
    const reference=command(db,config,applicant,{action:'submit',form})
    const jobs=db.prepare('SELECT event,kind,recipient FROM mail_jobs ORDER BY id').all()
    assert.equal(reference,applications(db).find(app=>app.formKey===form.formKey).id)
    assert.deepEqual(jobs.map(job=>job.kind),['applicant','sales'])
    assert.equal(jobs[0].recipient,applicant.email)
    assert.equal(jobs[1].recipient,config.intake['National Readymix'])
    assert.equal(jobs[0].recipient,jobs[1].recipient)
    assert.equal(new Set(jobs.map(job=>job.event)).size,1)
  } finally {db.close();rmSync(dir,{recursive:true,force:true})}
})

test('recipient override retains separate notifications for one inbox',()=>{
  const config=configuration({...settings,EMAIL_RECIPIENT_OVERRIDE:'test@example.org'})
  const app=sampleForm('fahad')
  const messages=workflowMessages(config,{...app,id:'CFA-TEST-1',status:'submitted',assignedSalesId:null,history:[{},{}]},
    id=>id+'@example.org')
  assert.deepEqual(messages.map(({message})=>message.to),['test@example.org','test@example.org'])
  assert.equal(new Set(messages.map(({kind})=>kind)).size,2)
  assert.equal(new Set(messages.map(({message})=>message.messageId)).size,2)
})
