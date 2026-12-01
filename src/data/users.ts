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
  account('faisal.rahman', 'Faisal Rahman', 'Sales Executive', 'sales', ['Readymix Concrete']),
  account('aisha.khan', 'Aisha Khan', 'Senior Sales Executive', 'sales', ['Readymix Concrete', 'Aggregates & Sand']),
  account('omar.haddad', 'Omar Haddad', 'Sales Engineer', 'sales', ['Concrete Blocks', 'Precast']),

  account('suresh.menon', 'Suresh Menon', 'Group Credit Controller', 'divisional', 'all'),
  account('mariam.alali', 'Mariam Al Ali', 'Divisional Manager, Readymix', 'divisional', ['Readymix Concrete', 'Aggregates & Sand']),
  account('george.thomas', 'George Thomas', 'Divisional Manager, Blocks & Precast', 'divisional', ['Concrete Blocks', 'Precast']),

  account('khalid.alsuwaidi', 'Khalid Al Suwaidi', 'GM, CCD & Legal', 'gm', 'all'),
  account('priya.nair', 'Priya Nair', 'Group CFO', 'gm', 'all'),

  account('hamad.alnuaimi', 'Hamad Al Nuaimi', 'Chief Executive Officer', 'ceo', 'all'),
  account('sultan.almarzouqi', 'Sultan Al Marzouqi', 'Chairman', 'ceo', 'all'),
  account('ahmed.alzaabi', 'Ahmed Al Zaabi', 'Vice Chairman', 'ceo', 'all'),
]

export const USERS_BY_ID: Record<string, UserAccount> = Object.fromEntries(USERS.map((user) => [user.id, user]))

export function findUser(id: string | null | undefined): UserAccount | undefined {
  return id ? USERS_BY_ID[id] : undefined
}
