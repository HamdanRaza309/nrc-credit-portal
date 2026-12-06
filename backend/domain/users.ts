import type { UserAccount } from './credit.ts'

// Profiles arrive from the backend API. No account roster is bundled with the browser.
export const DEMO_PASSWORD = 'Nrc@2026'
export const USERS: UserAccount[] = []
export const USERS_BY_ID: Record<string, UserAccount> = Object.create(null)

export function setUsers(profiles: UserAccount[]) {
  USERS.splice(0, USERS.length, ...profiles)
  for (const key of Object.keys(USERS_BY_ID)) delete USERS_BY_ID[key]
  for (const profile of profiles) USERS_BY_ID[profile.id] = profile
}

export function findUser(id: string | null | undefined): UserAccount | undefined {
  return id && Object.hasOwn(USERS_BY_ID, id) ? USERS_BY_ID[id] : undefined
}
