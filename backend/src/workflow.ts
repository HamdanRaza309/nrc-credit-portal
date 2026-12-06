import { createStore } from 'zustand/vanilla'
import { createSeedApplications } from '../domain/seed.ts'
import { findUser } from '../domain/users.ts'
import { canClaim, CHECKLIST, isWaitingOn, nextStatus, RETURN_TO, isReturned, PAYMENT_MODES, workflowEvent } from '../domain/workflow.ts'
import { firstInvalidStep } from '../domain/validation.ts'
import { withoutBlankRows } from '../domain/emptyForm.ts'
import type { ApprovalStageData, CreditApplication, CreditApplicationForm } from '../domain/credit.ts'

export type ReviewInput = Pick<
  ApprovalStageData,
  'decision' | 'observations' | 'recommendedLimit' | 'creditPeriod' | 'modeOfPayment' | 'verification' | 'customerMessage'
>

export interface WorkflowState {
  currentUserId: string | null
  applications: CreditApplication[]
  claim: (id: string) => boolean
  switchUser: (userId: string) => void
  submitApplication: (form: CreditApplicationForm) => string | null
  returnForRevision: (id: string, reason: string, version: number) => boolean
  saveRevision: (id: string, form: CreditApplicationForm, version: number, resubmit?: boolean) => boolean
  recordDecision: (applicationId: string, input: ReviewInput, version: number) => boolean
  saveDraft: (form: CreditApplicationForm) => void
  clearDraft: (formKey?: string) => void
  resetDemo: () => void
}

function nextApplicationId(applications: CreditApplication[]): string {
  const year = new Date().getFullYear()
  // Keep new references above the previous demo’s reserved range, including after migration.
  const highest = applications.reduce((max, app) => Math.max(max, Number(app.id.split('-').at(-1)) || 0), 1038)
  return `CFA-${year}-${String(highest + 1).padStart(4, '0')}`
}

export function workflow(applications: CreditApplication[], currentUserId: string | null) {
  return createStore<WorkflowState>()((set,get) => ({
    applications, currentUserId,
    switchUser: id => set({currentUserId:id}),
    saveDraft: (form) => {
      const user = findUser(get().currentUserId)
      if (!user || user.role !== 'customer' || form.ownerId !== user.id) return
      const apps = get().applications
      const previous = apps.find(app => app.formKey === form.formKey)
      if (previous && (previous.status !== 'draft' || previous.submittedById !== user.id)) return
      if (!previous && apps.some(app => app.status === 'draft' && app.submittedById === user.id)) return
      const draft: CreditApplication = {
        ...form, id: previous?.id ?? nextApplicationId(apps), status: 'draft', submittedAt: '',
        submittedById: user.id, submittedBy: user.name, assignedSalesId: null, reviews: [],
        history: previous?.history ?? [workflowEvent(user, 'draft')],
      }
      set({ applications: previous ? apps.map(app => app.id === draft.id ? draft : app) : [draft, ...apps] })
    },
    clearDraft: (formKey) => {
      const user = findUser(get().currentUserId)
      if (user?.role !== 'customer') return
      const apps = get().applications
      const draft = apps.find(app => app.status === 'draft' && app.submittedById === user.id && (!formKey || app.formKey === formKey))
      if (draft) set({ applications: apps.filter(app => app !== draft) })
    },
    submitApplication: (form) => {
      const user = findUser(get().currentUserId)
      if (!user || user.role !== 'customer' || form.ownerId !== user.id || firstInvalidStep(form) !== -1) return null
      get().saveDraft(withoutBlankRows(form))
      const draft = get().applications.find(app => app.formKey === form.formKey && app.submittedById === user.id && app.status === 'draft')
      if (!draft) return null
      const event = workflowEvent(user, 'submitted')
      set({ applications: get().applications.map(app => app.id === draft.id ? {
        ...app, status: 'submitted', submittedAt: event.at, history: [...app.history, event],
      } : app) })
      return draft.id
    },
    claim: (id) => {
      const user = findUser(get().currentUserId)
      const target = get().applications.find(app => app.id === id)
      if (!user || !target || !canClaim(target, user)) return false
      set({ applications: get().applications.map(app => app.id === id ? {
        ...app, status: 'sales_review', assignedSalesId: user.id, history: [...app.history, workflowEvent(user, 'sales_review')],
      } : app) })
      return true
    },
    returnForRevision: (id, reason, version) => {
      const user = findUser(get().currentUserId)
      const app = get().applications.find(item => item.id === id)
      if (!user || user.role === 'customer' || !app || app.history.length !== version ||
        app.status === 'submitted' || !isWaitingOn(app, user) || !reason.trim()) return false
      const status = RETURN_TO[user.role]
      const event = { ...workflowEvent(user, status), action: 'returned' as const, reason: reason.trim() }
      set({ applications: get().applications.map(item => item.id === id ? { ...app, status, history: [...app.history, event] } : item) })
      return true
    },
    saveRevision: (id, form, version, resubmit = false) => {
      const user = findUser(get().currentUserId)
      const app = get().applications.find(item => item.id === id)
      if (user?.role !== 'customer' || !app || app.status !== 'returned_applicant' || !isWaitingOn(app, user) ||
        app.history.length !== version || app.formKey !== form.formKey || app.division !== form.division || app.ownerId !== form.ownerId) return false
      // Copy applicant-editable fields only. Never merge workflow metadata from a wizard payload.
      const { formKey, ownerId, division, applicationDate, amountRequested, company, partners, banks,
        tradeReferences, signatories, affiliates, undertaking, documents } = form
      const draft = { formKey, ownerId, division, applicationDate, amountRequested, company, partners, banks,
        tradeReferences, signatories, affiliates, undertaking, documents }
      if (resubmit && firstInvalidStep(draft) !== -1) return false
      const updated: CreditApplication = resubmit ? {
        ...app, ...withoutBlankRows(draft), revisionDraft: undefined, status: 'sales_review',
        history: [...app.history, { ...workflowEvent(user, 'sales_review'), action: 'resubmitted' }],
      } : { ...app, revisionDraft: draft }
      set({ applications: get().applications.map(item => item.id === id ? updated : item) })
      return true
    },
    recordDecision: (applicationId, input, version) => {
      const user = findUser(get().currentUserId)
      const target = get().applications.find(app => app.id === applicationId)
      if (!user || user.role === 'customer' || !target || target.status === 'submitted' || !isWaitingOn(target, user) ||
        target.history.length !== version) return false
      if (input.decision !== 'approved' || !input.observations.trim()) return false
      const final = user.role === 'vice_chairman'
      if (!final && !CHECKLIST.every(check => input.verification.includes(check))) return false
      if (!Number.isFinite(input.recommendedLimit) || !(input.recommendedLimit! > 0) ||
        !input.creditPeriod.trim() || !PAYMENT_MODES.includes(input.modeOfPayment)) return false
      const status = nextStatus(user.role)
      const event = workflowEvent(user, status)
      if (isReturned(target.status) || target.reviews.some(review => review.stage === user.role)) event.action = 'resubmitted'
      const review: ApprovalStageData = {
        ...input, verification: final ? [] : [...CHECKLIST], customerMessage: final ? input.customerMessage.trim() : '',
        stage: user.role, reviewerId: user.id, reviewerName: user.name, reviewerTitle: user.title, decidedAt: event.at,
      }
      set({ applications: get().applications.map(app => app.id === applicationId ? {
        ...app, status, reviews: [...app.reviews, review], history: [...app.history, event],
      } : app) })
      return true
    },
    resetDemo: () => set({ applications: createSeedApplications() }),
  }))
}
