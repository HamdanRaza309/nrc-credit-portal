import type { UserAccount, UserRole } from '@/types/credit'

// TODO: demo accounts only. Replace with real sign-in (SSO / backend auth) in Phase 2.
export const DEMO_PASSWORD = 'Nrc@2026'

const account = (
  id: string,
  name: string,
  title: string,
  role: UserRole,
  divisions: UserAccount['divisions'],
): UserAccount => ({
  id,
  username: id,
  password: DEMO_PASSWORD,
  name,
  title,
  email: `${id}@nrc-demo.ae`,
  role,
  divisions,
})

// One person per level, titled exactly as on the paper form QMS-NRC/CCFAF-F06.
export const USERS: UserAccount[] = [
  account('fahad', 'Fahad Al Hashmi', 'Sales Staff', 'sales', 'all'),
  account('suresh', 'Suresh Menon', 'Divisional Manager / Group Credit Controller', 'divisional', 'all'),
  account('priya', 'Priya Nair', 'Group CFO', 'cfo', 'all'),
  account('khalid', 'Khalid Al Suwaidi', 'G.M. - CCD and Legal / Chairman / Vice Chairman', 'chairman', 'all'),
]

export const USERS_BY_ID: Record<string, UserAccount> = Object.fromEntries(USERS.map((user) => [user.id, user]))

export function findUser(id: string | null | undefined): UserAccount | undefined {
  return id ? USERS_BY_ID[id] : undefined
}
