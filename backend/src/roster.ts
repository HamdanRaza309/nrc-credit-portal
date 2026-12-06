import { z } from 'zod'
import type { DatabaseSync } from 'node:sqlite'
import type { UserAccount } from '../domain/credit.ts'
import { setUsers } from '../domain/users.ts'
import { applications, transaction } from './db'

/** Edit one row here, then restart the API or run npm run sync-accounts. IDs are permanent. */
const entries = [
  ['fahad', 'Fahad Al Hashmi', 'Applicant', 'customer', 'all', 'hamdan.metasense@gmail.com'],
  ['noor', 'Noor Ali', 'Applicant', 'customer', 'all', 'hamdan.metasense@gmail.com'],
  ['suresh', 'Suresh Menon', 'National Readymix Sales', 'sales', ['National Readymix'], 'hamdan.metasense@gmail.com'],
  ['maya', 'Maya Shah', 'National Readymix Sales', 'sales', ['National Readymix'], 'hamdan.metasense@gmail.com'],
  ['reem', 'Reem Hamad', 'National Readymix Sales', 'sales', ['National Readymix'], 'hamdan.metasense@gmail.com'],
  ['adil', 'Adil Noor', 'National Readymix Sales', 'sales', ['National Readymix'], 'hamdan.metasense@gmail.com'],
  ['omar', 'Omar Zaid', 'ESI Sales', 'sales', ['ESI'], 'hamdan.metasense@gmail.com'],
  ['lina', 'Lina Sami', 'ESI Sales', 'sales', ['ESI'], 'hamdan.metasense@gmail.com'],
  ['priya', 'Priya Nair', 'National Readymix General Manager', 'gm', ['National Readymix'], 'hamdan.metasense@gmail.com'],
  ['nadia', 'Nadia Karim', 'ESI General Manager', 'gm', ['ESI'], 'hamdan.metasense@gmail.com'],
  ['khalid', 'Khalid Al Suwaidi', 'Vice Chairman', 'vice_chairman', 'all', 'hamdan.metasense@gmail.com'],
] as const

const row = z.tuple([
  z.string().regex(/^[a-z][a-z0-9_-]{1,79}$/), z.string().min(1), z.string().min(1),
  z.enum(['customer', 'sales', 'gm', 'vice_chairman']),
  z.union([z.literal('all'), z.array(z.enum(['National Readymix', 'ESI'])).min(1)]), z.email(),
])
export function roster(): UserAccount[] {
  const users = entries.map(entry => {
    const [id, name, title, role, divisions, email] = row.parse([...entry])
    if (role === 'customer' && divisions !== 'all') throw Error('Applicant must cover both divisions')
    return { id, username: id, name, title, role, divisions, email, password: '' }
  })
  if (new Set(users.map(user => user.id)).size !== users.length) throw Error('Duplicate account ID')
  return users
}
export function syncRoster(db: DatabaseSync, users = roster()) {
  transaction(db, () => {
    const apps = applications(db)
    for (const app of apps) {
      const owner = users.find(user => user.id === app.ownerId)
      if (!owner || owner.role !== 'customer') throw Error('Active applicant assignment invalid: ' + app.ownerId)
      if (app.assignedSalesId) {
        const sales = users.find(user => user.id === app.assignedSalesId)
        if (!sales || sales.role !== 'sales' || (sales.divisions !== 'all' && !sales.divisions.includes(app.division)))
          throw Error('Active Sales assignment invalid: ' + app.assignedSalesId)
      }
    }
    for (const user of users) {
      db.prepare(`INSERT INTO accounts(id,verified_email,password_hash) VALUES (?,?,'')
        ON CONFLICT(id) DO UPDATE SET verified_email=excluded.verified_email`).run(user.id, user.email)
    }
  })
  setUsers(users)
  return users
}
