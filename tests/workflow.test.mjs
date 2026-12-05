import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createServer } from 'vite'

let server, store, sampleForm, checklist, canSee, users
const memory = new Map()
before(async () => {
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => memory.get(key) ?? null,
    setItem: (key, value) => memory.set(key, value),
    removeItem: key => memory.delete(key),
  } })
  server = await createServer({ optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, ws: false, hmr: false, watch: null }, appType: 'custom' })
  store = (await server.ssrLoadModule('/src/store/useCreditStore.ts')).useCreditStore
  ;({ sampleForm } = await server.ssrLoadModule('/src/data/seed.ts'))
  ;({ CHECKLIST: checklist, canSee } = await server.ssrLoadModule('/src/lib/workflow.ts'))
  ;({ USERS_BY_ID: users } = await server.ssrLoadModule('/src/data/users.ts'))
})
after(async () => { await server?.close() })

for (const [division, salesperson, outcome] of [
  ['National Readymix', 'suresh', 'approved'], ['ESI', 'omar', 'approved'],
]) {
  test(division + ' workflow enforces ownership, stage and finality', () => {
    const state = store.getState
    state().resetDemo()
    state().switchUser('fahad')
    state().clearDraft()
    const form = { ...sampleForm('fahad'), division }
    const incomplete = { ...form, documents: {} }
    state().saveDraft(incomplete)
    const draft = state().applications.find(app => app.formKey === form.formKey)
    assert.equal(draft.status, 'draft')
    assert.equal(canSee(users.priya, draft), false)
    assert.equal(state().submitApplication(incomplete), null)
    state().switchUser('noor')
    assert.equal(state().submitApplication(form), null)
    state().switchUser('fahad')
    const id = state().submitApplication(form)
    assert.equal(id, draft.id)
    assert.equal(state().submitApplication(form), null)
    const current = () => state().applications.find(app => app.id === id)
    assert.equal(canSee(users.noor, current()), false)
    const decide = input => state().recordDecision(id, input, current().history.length)
    const recommendation = { decision: 'approved', observations: 'Verified sample documents', verification: checklist,
      recommendedLimit: 40000, creditPeriod: '30 days', modeOfPayment: 'Bank transfer', customerMessage: '' }
    state().switchUser('khalid')
    assert.equal(decide(recommendation), false)
    state().switchUser(division === 'ESI' ? 'maya' : 'omar')
    assert.equal(state().claim(id), false)
    state().switchUser(salesperson)
    assert.equal(decide(recommendation), false)
    assert.equal(state().claim(id), true)
    assert.equal(state().claim(id), false)
    state().switchUser('maya')
    assert.equal(decide(recommendation), false)
    state().switchUser(salesperson)
    assert.equal(decide({ ...recommendation, verification: [] }), false)
    assert.equal(decide({ ...recommendation, decision: 'rejected' }), false)
    assert.equal(decide(recommendation), true)
    assert.equal(decide(recommendation), false)
    const gm = division === 'ESI' ? 'nadia' : 'priya'
    state().switchUser(division === 'ESI' ? 'priya' : 'nadia')
    assert.equal(decide(recommendation), false)
    state().switchUser(gm)
    assert.equal(decide({ ...recommendation, recommendedLimit: 35000 }), true)
    state().switchUser('khalid')
    assert.equal(decide({ ...recommendation, decision: 'rejected', observations: '  ' }), false)
    const final = { ...recommendation, decision: outcome, recommendedLimit: outcome === 'approved' ? 30000 : null, customerMessage: 'Demo result' }
    assert.equal(decide(final), true)
    assert.equal(decide(final), false)
    assert.equal(current().assignedSalesId, salesperson)
    assert.deepEqual(current().reviews.map(review => review.recommendedLimit), [40000, 35000, final.recommendedLimit])
    assert.deepEqual(current().history.map(event => event.status), ['draft','submitted','sales_review','gm_review','vc_review',outcome])
    assert.deepEqual(current().history.map(event => event.actorId), ['fahad','fahad',salesperson,salesperson,gm,'khalid'])
    assert(current().history.every(event => Number.isFinite(Date.parse(event.at)) && users[event.actorId].role === event.role))
  })
}

test('nine samples have valid actor histories, assignments and visibility for all eleven accounts', () => {
  store.getState().resetDemo()
  const { applications } = store.getState()
  const accounts = Object.values(users)
  const roster = accounts.map(user => [user.role, user.divisions].flat().join('/'))
  assert.deepEqual(roster.sort(), [
    'customer/all','customer/all', ...Array(4).fill('sales/National Readymix'), 'sales/ESI','sales/ESI',
    'gm/National Readymix','gm/ESI','vice_chairman/all',
  ].sort())
  const statuses = ['draft','submitted','sales_review','gm_review','vc_review','approved','returned_gm','returned_sales','returned_applicant']
  assert.deepEqual(applications.map(app => app.status).sort(), [...statuses].sort())
  assert.equal(new Set(applications.map(app => app.id)).size, 9)
  assert.equal(new Set(applications.map(app => app.ownerId)).size, 2)
  for (const app of applications) {
    const returned = app.status.startsWith('returned_')
    const depth = { returned_gm: 5, returned_sales: 4, returned_applicant: 3 }
    const chain = statuses.slice(0, depth[app.status] ?? Math.min(5,statuses.indexOf(app.status)+1))
    if (app.status === 'approved' || returned) chain.push(app.status)
    assert.deepEqual(app.history.map(event => event.status), chain)
    assert.deepEqual(app.history.map(event => event.role), ['customer','customer','sales','sales','gm','vice_chairman'].slice(0,chain.length))
    assert.equal(app.assignedSalesId, app.history[2]?.actorId ?? null)
    assert.equal(app.submittedAt, app.history[1]?.at ?? '')
    assert.equal(app.submittedById, app.ownerId)
    assert.equal(app.reviews.length, Math.max(chain.length - 3 - Number(returned), 0))
    for (const [index,event] of app.history.entries()) {
      const actor = users[event.actorId]
      assert.equal(actor.role, event.role)
      if (actor.role === 'customer') assert.equal(actor.id, app.ownerId)
      else assert(actor.divisions === 'all' || actor.divisions.includes(app.division))
      if (index) assert(Date.parse(event.at) > Date.parse(app.history[index-1].at))
      if (event.action === 'returned') {
        assert(event.reason.trim())
        assert.equal(event.status, app.status)
      } else if (index >= 3) {
        const review = app.reviews[index-3]
        assert.equal(review.reviewerId, event.actorId)
        assert.equal(review.decidedAt, event.at)
        assert.equal(review.stage, event.role)
        if (review.stage === 'sales') assert.equal(review.reviewerId, app.assignedSalesId)
        if (event.status === 'rejected') assert(review.decision === 'rejected' && review.observations && review.recommendedLimit === null)
        else assert(review.decision === 'approved' && review.recommendedLimit > 0 && review.creditPeriod && review.modeOfPayment)
      }
    }
    for (const user of accounts) {
      const expected = user.role === 'customer' ? user.id === app.ownerId :
        app.status !== 'draft' && (user.role === 'vice_chairman' || user.divisions.includes(app.division))
      assert.equal(canSee(user,app), expected)
    }
  }
})

test('v1 rehydration replaces untouched samples once and preserves saved work and historical actors', async () => {
  const key = 'ilgroup-credit-demo-v1'
  const state = store.getState
  state().resetDemo()
  const samples = state().applications
  const year = new Date().getFullYear()
  const legacy = (status, suffix) => ({...samples.find(app => app.status === status), id: 'CFA-' + year + '-' + suffix})
  const untouched = legacy('submitted', 1003)
  const draft = legacy('draft', 1001)
  const edited = { ...draft, amountRequested: 77777 }
  const advanced = legacy('sales_review', 1004) // Previously an unclaimed submission
  const userRecord = legacy('approved', 1039)
  userRecord.reviews = userRecord.reviews.map(review => review.stage === 'gm' ? {
    ...review, reviewerId: 'priya', reviewerName: 'Priya Nair', reviewerTitle: 'General Manager',
  } : review)
  userRecord.history = userRecord.history.map(event => event.role === 'gm' ? {...event, actorId:'priya'} : event)
  const kept = [edited, advanced, userRecord]
  memory.set(key, JSON.stringify({version:1, state:{currentUserId:'noor', guideDismissed:true, applications:[untouched,...kept]}}))
  await store.persist.rehydrate()
  assert.equal(state().currentUserId, 'noor')
  assert.equal(state().guideDismissed, true)
  assert.equal(JSON.parse(memory.get(key)).version, 3)
  assert.equal(state().applications.length, 9 + kept.length)
  for (const app of kept) assert.deepEqual(state().applications.find(item => item.id === app.id), app)
  assert(!state().applications.some(app => app.id === untouched.id))
  const upgraded = state().applications
  await store.persist.rehydrate()
  assert.deepEqual(state().applications, upgraded)
})

test('each return has its own reason, recipient and immutable trail through a full revision cycle', () => {
  const state = store.getState
  state().resetDemo()
  const initial = state().applications.find(app => app.status === 'vc_review')
  const { id, ownerId, assignedSalesId, division } = initial
  const app = () => state().applications.find(item => item.id === id)
  const version = () => app().history.length
  const gm = division === 'ESI' ? 'nadia' : 'priya'
  const otherGM = gm === 'priya' ? 'nadia' : 'priya'
  const input = {decision:'approved', observations:'Updated after checking the corrections', verification:checklist,
    recommendedLimit:32300, creditPeriod:'45 days', modeOfPayment:'Bank transfer',customerMessage:''}
  for (const [actor,recipient,status,reason] of [
    ['khalid',gm,'returned_gm','Internal: reassess the guarantee'],
    [gm,assignedSalesId,'returned_sales','Internal: verify the figures'],
    [assignedSalesId,ownerId,'returned_applicant','Replace the cheque copy'],
  ]) {
    state().switchUser(actor)
    const token = version()
    assert.equal(state().returnForRevision(id,'   ',token),false)
    assert.equal(state().returnForRevision(id,reason,token),true)
    assert.equal(state().returnForRevision(id,reason,token),false)
    assert.equal(app().status,status)
    const event = app().history.at(-1)
    assert.deepEqual([event.actorId,event.role,event.action,event.reason],[actor,users[actor].role,'returned',reason])
    assert(Number.isFinite(Date.parse(event.at)))
    for (const user of Object.values(users).filter(user => user.id !== recipient)) {
      state().switchUser(user.id)
      assert.equal(state().recordDecision(id,input,version()),false)
      assert.equal(state().returnForRevision(id,'Unauthorized',version()),false)
      assert.equal(state().saveRevision(id,app(),version(),true),false)
    }
    assert.equal(version(),token+1)
  }
  state().switchUser(ownerId)
  const token = version()
  const revision = {...app(), amountRequested:55000}
  assert.equal(state().saveRevision(id,{...revision,division:'Other'},token,true),false)
  assert.equal(state().saveRevision(id,{...revision,ownerId:'Other'},token,true),false)
  assert.equal(state().saveRevision(id,{...revision,documents:{}},token,true),false)
  assert.equal(state().saveRevision(id,revision,token),true)
  assert.equal(version(),token)
  assert.equal(state().saveRevision(id,revision,token,true),true)
  assert.equal(state().saveRevision(id,revision,token,true),false)
  assert.equal(app().amountRequested,55000)
  state().switchUser(otherGM)
  assert.equal(state().recordDecision(id,input,version()),false)
  for (const [actor,status] of [[assignedSalesId,'gm_review'],[gm,'vc_review'],['khalid','approved']]) {
    state().switchUser(actor)
    const stageVersion = version()
    assert(state().recordDecision(id,input,stageVersion))
    assert.equal(state().recordDecision(id,input,stageVersion),false)
    assert.equal(app().status,status)
  }
  assert.equal(app().ownerId,ownerId)
  assert.equal(app().division,division)
  assert.equal(app().assignedSalesId,assignedSalesId)
  assert.deepEqual(app().reviews.slice(0,2),initial.reviews)
  assert.deepEqual(app().reviews.map(review=>review.stage),['sales','gm','sales','gm','vice_chairman'])
  assert.deepEqual(app().history.filter(event=>event.action==='resubmitted').map(event=>event.actorId),[ownerId,assignedSalesId,gm])
  assert.equal(state().returnForRevision(id,'Too late',version()),false)
})

test('v2 rejected decisions reopen at the GM with historic notes preserved', async () => {
  const key = 'ilgroup-credit-demo-v1'
  store.getState().resetDemo()
  const legacy = structuredClone(store.getState().applications.find(app => app.status === 'approved'))
  legacy.status='rejected'
  legacy.history.at(-1).status='rejected'
  Object.assign(legacy.reviews.at(-1),{decision:'rejected', observations:'Historic internal decision', recommendedLimit:null})
  memory.set(key,JSON.stringify({version:2,state:{applications:[legacy],currentUserId:'khalid'}}))
  await store.persist.rehydrate()
  const upgraded=store.getState().applications.find(app=>app.id===legacy.id)
  assert.equal(upgraded.status,'returned_gm')
  assert.deepEqual(upgraded.reviews,legacy.reviews)
  assert.equal(upgraded.history.at(-1).reason,'Historic internal decision')
})

test('Sales and GM can revise directly; stale retries cannot advance a later visit to the same desk', () => {
  const state = store.getState
  state().resetDemo()
  for (const [status, actor, nextActor, nextStatus] of [
    ['returned_sales','omar','nadia','gm_review'], ['returned_gm','priya','khalid','vc_review'],
  ]) {
    const app = state().applications.find(item => item.status === status)
    const current=()=>state().applications.find(item=>item.id===app.id)
    const input = {decision:'approved', verification:checklist, observations:'Addressed the internal feedback.',
      recommendedLimit:12000, creditPeriod:'45 days', modeOfPayment:'Bank transfer', customerMessage:''}
    const token = app.history.length
    state().switchUser(actor)
    assert(state().recordDecision(app.id,input,token))
    assert.equal(current().status,nextStatus)
    assert.equal(current().history.at(-1).action,'resubmitted')
    state().switchUser(nextActor)
    assert(state().returnForRevision(app.id,'Please confirm the revised limit.',token+1))
    state().switchUser(actor)
    assert.equal(state().recordDecision(app.id,input,token),false)
    assert.equal(current().history.length,token+2)
    assert.deepEqual(current().reviews.slice(0,-1),app.reviews)
  }
})
