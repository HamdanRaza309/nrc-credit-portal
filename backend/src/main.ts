import express from 'express'
import {configuration} from './config'
import {openDatabase} from './db'
import {api} from './api'
import {createTransport} from './email/transports'
import {deliverOne} from './email/worker'
import {roster,syncRoster} from './roster'
import {setUsers} from '../domain/users.ts'
import {provision} from './auth'

async function main(){
  process.umask(0o077)
  const config=configuration()
  setUsers(roster())
  const db=openDatabase(config)
  if(process.argv.includes('--sync-accounts')){
    syncRoster(db)
    db.close()
    console.log('Account roster synchronized')
    return
  }
  syncRoster(db)
  if(process.argv.includes('--provision')){
    if(config.demo) throw Error('Set DEMO_MODE=false to provision private accounts')
    let input=''
    for await (const chunk of process.stdin) input+=chunk
    let account
    try { account=JSON.parse(input) } catch {throw Error('Invalid account JSON on stdin')}
    provision(db,account.id,account.verifiedEmail,account.password)
    db.close()
    console.log('Account provisioned')
    return
  }
  const app=express()
  app.disable('x-powered-by')
  if (process.argv.includes('--dev')) {
    app.use('/api', (req, res, next) => {
      const start = performance.now()
      res.once('finish', () => {
        const route = req.route?.path ?? ''
        console.log(`${req.method} /api${route} ${res.statusCode} ${Math.round(performance.now() - start)}ms`)
      })
      next()
    })
  }
  app.use('/api',api(db,config))
  const provider=createTransport(config)
  let busy=false
  const timer=setInterval(async()=>{
    if(busy) return
    busy=true
    try { for(let i=0;i<10 && await deliverOne(db,config.transport,provider,Date.now(),config.recipientOverride || undefined);i++) { /* bounded batch */ } }
    catch {console.error('Mail worker database operation failed')}
    finally {busy=false}
  },1000)
  const port = Number(process.env.PORT || 3000)
  const server = app.listen(port, '127.0.0.1', () => {
    console.log('Portal API listening on http://127.0.0.1:' + port + ' (' + config.transport + ')')
  })
  server.on('error',()=>{clearInterval(timer);console.error('Could not bind portal port');process.exit(1)})
}
main().catch(error=>{console.error(error.message);process.exitCode=1})
