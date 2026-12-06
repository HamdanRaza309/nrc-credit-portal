import { createSeedApplications, sampleForm } from '../domain/seed.ts'
import { findUser } from '../domain/users.ts'
import type { CreditApplication, WorkflowEvent } from '../domain/credit.ts'

type DemoData = {
  currentUserId: string | null
  applications: CreditApplication[]
  guideDismissed: boolean
}

const oldStages: string[] = ['submitted', 'sales_review', 'gm_review', 'vc_review', 'approved', 'rejected']

// Version 1 reserved 1001–1038 for samples. New UI records started at 1039.
// A customer could also resume one of the first two samples in the wizard.
function isUntouchedOldSample(app: CreditApplication): boolean {
  const match = /^CFA-\d{4}-(\d{4})$/.exec(app.id)
  if (!match) return false
  const index = Number(match[1]) - 1001
  if (index < 0 || index >= 38) return false
  if (index >= 2) return app.status === oldStages[Math.floor((index - 2) / 2) % oldStages.length]
  if (app.status !== 'draft') return false

  const originalOwner = index === 0 ? 'fahad' : 'noor'
  const original = sampleForm(originalOwner, index)
  const created = new Date(app.history[0].at)
  original.applicationDate = created.toISOString().slice(0, 10)
  // The fixture backdated its history, but based licence expiry on the day it was generated.
  const generated = new Date(created.getTime() + (index + 2) * 86400000)
  original.company.tradeLicenseExpiry = (generated.getFullYear() + 2) + '-12-31'
  const comparable = (value: unknown) => JSON.stringify(value, (key, field) => key === 'id' ? undefined : field)
  return (Object.keys(original) as (keyof typeof original)[]).every(key =>
    key === 'formKey' || comparable(original[key]) === comparable(app[key]))
}

export function migrateDemo(persisted: unknown, version: number): DemoData {
  const old = persisted as Partial<DemoData> | null
  const samples = createSeedApplications()
  const existing = old?.applications ?? []
  const kept = (version === 1 ? existing.filter(app => !isUntouchedOldSample(app)) : existing).map(app => {
    if (String(app.status) !== 'rejected') return app
    // Preserve the recorded decision; reopening routes the file to today's divisional GM.
    const reopened: WorkflowEvent = {
      actorId: 'demo-migration', role: 'system', at: new Date().toISOString(),
      status: 'returned_gm', action: 'reopened',
      reason: app.reviews.at(-1)?.observations || 'Reassess the previous decision under the revision workflow.',
    }
    const history = [...app.history, reopened]
    return { ...app, status: 'returned_gm' as const, history }
  })
  const added = version === 1 ? samples : samples.filter(app =>
    ['returned_sales','returned_applicant'].includes(app.status) && !kept.some(existingApp => existingApp.id === app.id))
  return {
    currentUserId: findUser(old?.currentUserId)?.id ?? null,
    applications: [...kept, ...added],
    guideDismissed: old?.guideDismissed === true,
  }
}
