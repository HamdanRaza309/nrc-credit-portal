import nodemailer from 'nodemailer'
import type {Config} from '../config'
import type {EmailTransport,Message} from './messages'

export class CaptureTransport implements EmailTransport {
  readonly messages: Message[] = []
  async verify() {}
  async send(message: Message) {
    this.messages.push({...message})
    if (this.messages.length > 100) this.messages.shift()
  }
}

export function createTransport(config: Config): EmailTransport {
  if (config.transport === 'capture') return new CaptureTransport()
  const {port,user,pass} = config.smtp!
  const smtp = nodemailer.createTransport({host:'smtp.gmail.com',port,secure:port === 465,requireTLS:port === 587,
    auth:{user,pass},tls:{minVersion:'TLSv1.2'},connectionTimeout:10000,greetingTimeout:10000,socketTimeout:20000})
  return {
    async verify() { await smtp.verify() },
    async send(message) { await smtp.sendMail(message) },
  }
}
