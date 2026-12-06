import {configuration} from '../config'
import {createTransport} from './transports'

async function main() {
  const config = configuration()
  if (config.transport !== 'gmail' || !config.smtp) {
    throw Error('Set EMAIL_TRANSPORT=gmail to verify Gmail SMTP')
  }
  const transport = createTransport(config)
  if (!transport.verify) throw Error('Selected email transport does not support verification')
  const security = config.smtp.port === 465 ? 'implicit TLS' : 'STARTTLS'
  console.info(`[smtp] verifying smtp.gmail.com:${config.smtp.port} (${security}); authentication only`)
  try {
    await transport.verify()
    console.info('[smtp] authentication succeeded')
  } catch (error) {
    const fields = error && typeof error === 'object' ? error as Record<string, unknown> : {}
    const code = typeof fields.code === 'string' && /^[A-Z0-9_-]{1,32}$/.test(fields.code) ? fields.code : 'SMTP_ERROR'
    const responseCode = typeof fields.responseCode === 'number' ? fields.responseCode : 'unavailable'
    const command = typeof fields.command === 'string' && /^[A-Z0-9 _-]{1,32}$/i.test(fields.command) ? fields.command : 'unavailable'
    console.error(`[smtp] authentication failed | code=${code} responseCode=${responseCode} command=${command}`)
    process.exitCode = 1
  }
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : 'SMTP verification could not start')
  process.exitCode = 1
})
