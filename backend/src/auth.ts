import {randomBytes,scryptSync,timingSafeEqual,createHash} from 'node:crypto'
import type {DatabaseSync} from 'node:sqlite'
import {DEMO_PASSWORD,findUser} from '../domain/users.ts'
import {z} from 'zod'

export function provision(db:DatabaseSync,id:string,verifiedEmail:string,password:string) {
  if(!findUser(id) || !z.email().safeParse(verifiedEmail).success || typeof password!=='string' || password.length<12 || password.length>256)
    throw Error('Invalid account ID, verified email or password length')
  const salt=randomBytes(16).toString('hex')
  const hash=scryptSync(password,salt,64).toString('hex')
  db.prepare('INSERT INTO accounts VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET verified_email=excluded.verified_email,password_hash=excluded.password_hash')
    .run(id,verifiedEmail,salt+':'+hash)
  db.prepare('DELETE FROM sessions WHERE account=?').run(id)
}
export function authenticate(db:DatabaseSync,id:string,password:string,demo:boolean) {
  const account=findUser(id)
  if (!account || account.id!==id) return false
  if (demo) return password===DEMO_PASSWORD
  const row=db.prepare('SELECT password_hash FROM accounts WHERE id=?').get(id)
  const [salt,hash]=String(row?.password_hash ?? 'dummy:'+ '00'.repeat(64)).split(':')
  return timingSafeEqual(scryptSync(password,salt,64),Buffer.from(hash,'hex')) && Boolean(row)
}
export const tokenDigest=(value:string)=>createHash('sha256').update(value).digest('hex')
export function newSession(db:DatabaseSync,id:string) {
  const token=randomBytes(32).toString('hex')
  db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now())
  db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(tokenDigest(token),id,Date.now()+8*3600000)
  return token
}
