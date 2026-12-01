import { useMemo } from 'react'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { createSeedApplications } from '@/data/seed'
import { findUser, USERS } from '@/data/users'
import { canSee, isWaitingOn, nextStatus } from '@/lib/workflow'
import type { ApprovalStageData, CreditApplication, CreditApplicationForm, UserAccount } from '@/types/credit'

export type ReviewInput = Pick<
  ApprovalStageData,
  'decision' | 'observations' | 'recommendedLimit' | 'creditPeriod' | 'modeOfPayment' | 'reviewerName'
>

interface CreditState {
  currentUserId: string | null
  applications: CreditApplication[]
  drafts: Record<string, CreditApplicationForm>
  guideDismissed: boolean
  login: (username: string, password: string) => UserAccount | null
  switchUser: (userId: string) => void
  logout: () => void
  dismissGuide: () => void
  submitApplication: (form: CreditApplicationForm) => string | null
  recordDecision: (applicationId: string, input: ReviewInput) => boolean
  saveDraft: (form: CreditApplicationForm) => void
  clearDraft: () => void
  resetDemo: () => void
}

function nextApplicationId(applications: CreditApplication[]): string {
  const year = new Date().getFullYear()
  const highest = applications.reduce((max, app) => Math.max(max, Number(app.id.split('-').at(-1)) || 0), 0)
  return `CFA-${year}-${String(highest + 1).padStart(4, '0')}`
}

const initialData = () => ({
  currentUserId: null,
  applications: createSeedApplications(),
  drafts: {},
  guideDismissed: false,
})

/**
 * In-memory store persisted to localStorage.
 * Phase 2: swap these actions for API calls; components only use the hooks below.
 */
export const useCreditStore = create<CreditState>()(
  persist(
    (set, get) => ({
      ...initialData(),

      login: (username, password) => {
        const user = USERS.find((item) => item.username === username.trim().toLowerCase() && item.password === password)
        if (user) set({ currentUserId: user.id })
        return user ?? null
      },
      switchUser: (userId) => findUser(userId) && set({ currentUserId: userId }),
      logout: () => set({ currentUserId: null }),
      dismissGuide: () => set({ guideDismissed: true }),

      submitApplication: (form) => {
        const user = findUser(get().currentUserId)
        if (!user || user.role !== 'sales') return null
        const id = nextApplicationId(get().applications)
        const application: CreditApplication = {
          ...form,
          id,
          status: 'pending_l1',
          submittedAt: new Date().toISOString(),
          submittedById: user.id,
          submittedBy: user.name,
          reviews: [],
        }
        set((state) => {
          const { [user.id]: _submitted, ...drafts } = state.drafts
          return { applications: [application, ...state.applications], drafts }
        })
        return id
      },

      recordDecision: (applicationId, input) => {
        const user = findUser(get().currentUserId)
        const target = get().applications.find((app) => app.id === applicationId)
        if (!user || user.role === 'sales' || !target || !isWaitingOn(target, user)) return false

        const stageData: ApprovalStageData = {
          ...input,
          stage: user.role,
          reviewerId: user.id,
          reviewerTitle: user.title,
          decidedAt: new Date().toISOString(),
        }
        set((state) => ({
          applications: state.applications.map((app) =>
            app.id === applicationId
              ? { ...app, status: nextStatus(stageData.stage, input.decision), reviews: [...app.reviews, stageData] }
              : app,
          ),
        }))
        return true
      },

      saveDraft: (form) => {
        const userId = get().currentUserId
        if (userId) set((state) => ({ drafts: { ...state.drafts, [userId]: form } }))
      },
      clearDraft: () => {
        const userId = get().currentUserId
        if (!userId) return
        set((state) => {
          const { [userId]: _cleared, ...drafts } = state.drafts
          return { drafts }
        })
      },
      resetDemo: () => set({ applications: createSeedApplications(), drafts: {}, guideDismissed: false }),
    }),
    {
      name: 'nrc-credit-portal',
      version: 3,
      storage: createJSONStorage(() => localStorage),
      // Older demo data used the single-person role model; start fresh.
      migrate: () => initialData() as unknown as CreditState,
    },
  ),
)

export const useCurrentUser = () => useCreditStore((state) => findUser(state.currentUserId))

/** Only for screens behind the sign-in gate, where a user always exists. */
export const useSignedInUser = (): UserAccount => {
  const user = useCurrentUser()
  if (!user) throw new Error('useSignedInUser used outside the sign-in gate')
  return user
}

export const useApplication = (id: string | undefined) =>
  useCreditStore((state) => state.applications.find((app) => app.id === id))

export const useDraft = () => useCreditStore((state) => (state.currentUserId ? state.drafts[state.currentUserId] : undefined))

/** Applications this person is allowed to see, newest first. */
export const useVisibleApplications = (user: UserAccount) => {
  const applications = useCreditStore((state) => state.applications)
  return useMemo(
    () => applications.filter((app) => canSee(user, app)).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)),
    [applications, user],
  )
}
