import {z} from 'zod'
import {resolve} from 'node:path'
import {existsSync} from 'node:fs'

export function configuration(env: NodeJS.ProcessEnv = process.env) {
  const transport = env.EMAIL_TRANSPORT || 'capture'
  if (transport !== 'capture' && transport !== 'gmail') throw Error('Invalid EMAIL_TRANSPORT')
  const gmail = transport === 'gmail'
  const override = env.EMAIL_RECIPIENT_OVERRIDE?.trim() || ''
  if (override && !z.email().safeParse(override).success) throw Error('Invalid EMAIL_RECIPIENT_OVERRIDE')
  const redirectToFrom = Boolean(override)
  const demo = (!gmail || redirectToFrom) && env.NODE_ENV !== 'production' && env.DEMO_MODE !== 'false'
  const required = ['APP_BASE_URL','EMAIL_FROM']
  if (!redirectToFrom) required.push('NRC_INTAKE_EMAIL','ESI_INTAKE_EMAIL')
  if (gmail) required.push('GMAIL_SMTP_USER','GMAIL_APP_PASSWORD')
  const missing = required.filter(key => !env[key]?.trim())
  if ((!demo || gmail || redirectToFrom) && missing.length) throw Error('Missing configuration: ' + missing.join(', '))
  function mailbox(key: string, fallback: string) {
    const value = env[key] || fallback
    if (!z.email().safeParse(value).success || (gmail && value.endsWith('.invalid'))) throw Error('Invalid ' + key)
    return value
  }
  const senderName = env.EMAIL_FROM_NAME?.trim()
  if (senderName && !/^[\p{L}\p{N} ._-]{1,80}$/u.test(senderName)) throw Error('Invalid EMAIL_FROM_NAME')
  const base = env.APP_BASE_URL || 'http://localhost:5173'
  let url: URL
  try { url = new URL(base) } catch { throw Error('Invalid APP_BASE_URL') }
  if (url.username || url.password || url.search || url.hash || url.pathname !== '/' ||
    !(url.protocol === 'https:' || (url.protocol === 'http:' && ['localhost','127.0.0.1'].includes(url.hostname)))) throw Error('Invalid APP_BASE_URL')
  const port = Number(env.GMAIL_SMTP_PORT || 465)
  if (gmail && ![465,587].includes(port)) throw Error('Invalid GMAIL_SMTP_PORT')
  const repository = resolve(import.meta.dirname, '../..')
  const filename = demo ? 'demo.sqlite' : 'portal.sqlite'
  const localDatabase = resolve(import.meta.dirname, '../.private', filename)
  const previousDatabase = resolve(repository, '.private', filename)
  const database = env.DATABASE_PATH ? resolve(repository, env.DATABASE_PATH)
    : existsSync(localDatabase) || !existsSync(previousDatabase) ? localDatabase : previousDatabase
  const sender = mailbox('EMAIL_FROM','portal@example.invalid')
  return { transport, recipientOverride:override, redirectToFrom, demo, base: url.origin, secureCookies: url.protocol === 'https:',
    database,
    senderName, sender,
    intake: { 'National Readymix': redirectToFrom ? sender : mailbox('NRC_INTAKE_EMAIL','nrc@example.invalid'), ESI: redirectToFrom ? sender : mailbox('ESI_INTAKE_EMAIL','esi@example.invalid') },
    smtp: gmail ? { port, user: mailbox('GMAIL_SMTP_USER',''), pass: env.GMAIL_APP_PASSWORD!.trim() } : undefined }
}
export type Config = ReturnType<typeof configuration>
