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

export const USERS: UserAccount[] = [
  account('fahad', 'Fahad Al Hashmi', 'Applicant', 'customer', 'all'),
  account('noor', 'Noor Ali', 'Applicant', 'customer', 'all'),
  account('suresh', 'Suresh Menon', 'National Readymix Sales', 'sales', ['National Readymix']),
  account('maya', 'Maya Shah', 'National Readymix Sales', 'sales', ['National Readymix']),
  account('reem', 'Reem Hamad', 'National Readymix Sales', 'sales', ['National Readymix']),
  account('adil', 'Adil Noor', 'National Readymix Sales', 'sales', ['National Readymix']),
  account('omar', 'Omar Zaid', 'ESI Sales', 'sales', ['ESI']),
  account('lina', 'Lina Sami', 'ESI Sales', 'sales', ['ESI']),
  account('priya', 'Priya Nair', 'National Readymix General Manager', 'gm', ['National Readymix']),
  account('nadia', 'Nadia Karim', 'ESI General Manager', 'gm', ['ESI']),
  account('khalid', 'Khalid Al Suwaidi', 'Vice Chairman', 'vice_chairman', 'all'),
]

export const USERS_BY_ID: Record<string, UserAccount> = Object.fromEntries(USERS.map((user) => [user.id, user]))

export function findUser(id: string | null | undefined): UserAccount | undefined {
  return id ? USERS_BY_ID[id] : undefined
}
