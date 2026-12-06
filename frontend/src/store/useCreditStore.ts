import { useMemo } from 'react'
import { create } from 'zustand'
import { toast } from 'sonner'
import { DEMO_PASSWORD, findUser, setUsers } from '@ilgc/credit-domain/users'
import { canSee } from '@ilgc/credit-domain/workflow'
import type { ApprovalStageData, CreditApplication, CreditApplicationForm, UserAccount } from '@ilgc/credit-domain/credit'

export type ReviewInput = Pick<
  ApprovalStageData,
  'decision' | 'observations' | 'recommendedLimit' | 'creditPeriod' | 'modeOfPayment' | 'verification' | 'customerMessage'
>

interface CreditState {
  currentUserId: string | null
  applications: CreditApplication[]
  claim: (id: string) => Promise<boolean>
  guideDismissed: boolean
  login: (username: string, password: string) => Promise<UserAccount | null>
  switchUser: (userId: string) => Promise<boolean>
  logout: () => Promise<boolean>
  dismissGuide: () => void
  submitApplication: (form: CreditApplicationForm) => Promise<string | null>
  returnForRevision: (id: string, reason: string, version: number) => Promise<boolean>
  saveRevision: (id: string, form: CreditApplicationForm, version: number, resubmit?: boolean) => Promise<boolean>
  recordDecision: (applicationId: string, input: ReviewInput, version: number) => Promise<boolean>
  saveDraft: (form: CreditApplicationForm) => Promise<boolean>
  demo: boolean
  resetDemo: () => Promise<boolean>
}


// Serialize draft writes, submissions and session changes in the order initiated.
let pending = Promise.resolve()
function sequence<T>(action: () => Promise<T>) {
  const result = pending.then(action)
  pending = result.then(() => {}, () => {})
  return result
}

async function request(path: string, body?: unknown, account?: string | null) {
  const response = await fetch('/api/' + path, body === undefined ? {cache:'no-store'} : {
    method:'POST', headers:{'Content-Type':'application/json','X-Portal-Request':'1','X-Portal-Account':account ?? ''},
    body:JSON.stringify(body),
  })
  if (!response.ok) throw Error('Portal request failed')
  return response.json()
}

type Snapshot = Pick<CreditState,'demo'|'currentUserId'|'applications'> & {profiles:UserAccount[]}
function apply({demo,currentUserId,applications,profiles}: Snapshot) {
  setUsers(profiles)
  useCreditStore.setState({demo,currentUserId,applications})
}
export function refreshSession() {
  return sequence(async () => apply(await request('state')))
}

function mutate(path:string, body:unknown): Promise<boolean|string> {
  const account = useCreditStore.getState().currentUserId
  return sequence(async () => {
    try {
      const data = await request(path, body, account)
      apply(data)
      return typeof data.result === 'string' ? data.result : true
    } catch {
      toast.error('Unable to save. Check your connection and the current application stage.')
      try { apply(await request('state')) } catch { /* retain last confirmed snapshot */ }
      return false
    }
  })
}
const command = async (body:unknown) => Boolean(await mutate('commands',body))
export const useCreditStore = create<CreditState>((set,get) => ({
  demo:false, currentUserId:null, applications:[], guideDismissed:false,
  dismissGuide:() => set({guideDismissed:true}),
  login:(username,password) => sequence(async () => {
    try {
      await request('login',{username,password})
      apply(await request('state'))
      return findUser(get().currentUserId) ?? null
    } catch { return null }
  }),
  switchUser:async id => get().demo && Boolean(await get().login(id,DEMO_PASSWORD)),
  logout:() => sequence(async () => {
    try { await request('logout',{}); set({currentUserId:null,applications:[]}); return true }
    catch { toast.error('Sign-out failed. Please retry.'); return false }
  }),
  saveDraft:form => command({action:'saveDraft',form}),
  submitApplication:async form => {
    const result=await mutate('commands',{action:'submit',form})
    return typeof result==='string' ? result : null
  },
  saveRevision:(id,form,version,resubmit=false) => command({action:'revision',id,form,version,resubmit}),
  claim:id => command({action:'claim',id}),
  returnForRevision:(id,reason,version) => command({action:'return',id,reason,version}),
  recordDecision:(id,input,version) => command({action:'review',id,input,version}),
  resetDemo:async () => Boolean(await mutate('reset',{})),
}))

export const useCurrentUser = () => useCreditStore((state) => findUser(state.currentUserId))

/** Only for screens behind the sign-in gate, where a user always exists. */
export const useSignedInUser = (): UserAccount => {
  const user = useCurrentUser()
  if (!user) throw new Error('useSignedInUser used outside the sign-in gate')
  return user
}

export const useApplication = (id: string | undefined) =>
  useCreditStore(state => {
    const user = findUser(state.currentUserId)
    return user ? state.applications.find(app => app.id === id && canSee(user, app)) : undefined
  })

export const useDraft = (id?: string | null) => useCreditStore(state => state.applications.find(app => (app.status === 'draft' || (id && app.status === 'returned_applicant')) && app.submittedById === state.currentUserId && (!id || app.id === id)))

/** Applications this person is allowed to see, newest first. */
export const useVisibleApplications = (user: UserAccount) => {
  const applications = useCreditStore((state) => state.applications)
  return useMemo(
    () => applications.filter((app) => canSee(user, app)).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)),
    [applications, user],
  )
}
