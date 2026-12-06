import express, {type ErrorRequestHandler,type Request} from 'express'
import {rateLimit} from 'express-rate-limit'
import type {DatabaseSync} from 'node:sqlite'
import {z} from 'zod'
import {USERS,findUser} from '../domain/users.ts'
import {createSeedApplications} from '../domain/seed.ts'
import {canSee,DOCUMENTS} from '../domain/workflow.ts'
import {applications,transaction,writeApp} from './db'
import {authenticate,newSession,tokenDigest} from './auth'
import {command,Conflict} from './commands'
import {decodeDocument,view} from './documents'
import type {Config} from './config'

export function api(db:DatabaseSync,config:Config){
  const router=express.Router()
  const cookie={httpOnly:true,secure:config.secureCookies,sameSite:'strict' as const,path:'/'}
  const token=(req:Request)=> /(?:^|;\s*)portal_session=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie ?? '')?.[1] ?? ''
  function current(req:Request) {
    const row=db.prepare('SELECT account FROM sessions WHERE token=? AND expires>?').get(tokenDigest(token(req)),Date.now())
    return row ? findUser(String(row.account)) : undefined
  }
  function snapshot(req:Request) {
    const user=current(req)
    return {demo:config.demo,currentUserId:user?.id ?? null,profiles:user || config.demo ? USERS.map(({password: _password,email,...profile})=>({...profile,email: user?.id===profile.id ? email : ''})) : [],applications:user ? applications(db).filter(app=>canSee(user,app)).map(app=>view(app,user)) : []}
  }
  router.use((req,res,next)=>{
    res.set({'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
    if(req.method!=='GET' && (!req.is('application/json') || req.get('X-Portal-Request')!=='1')) {res.sendStatus(403);return}
    next()
  },express.json({limit:'1250kb'}))
  router.get('/state',(req,res)=>res.json(snapshot(req)))
  router.post('/login',rateLimit({windowMs:60000,limit:30,skipSuccessfulRequests:true}), (req,res)=>{
    const {username,password}=z.object({username:z.string().max(80),password:z.string().max(256)}).parse(req.body)
    const id=username.trim().toLowerCase()
    if(!authenticate(db,id,password,config.demo)){res.sendStatus(401);return}
    db.prepare('DELETE FROM sessions WHERE token=?').run(tokenDigest(token(req)))
    res.cookie('portal_session',newSession(db,id),{...cookie,maxAge:8*3600000}).json({ok:true})
  })
  router.post('/logout',(req,res)=>{
    db.prepare('DELETE FROM sessions WHERE token=?').run(tokenDigest(token(req)))
    res.clearCookie('portal_session',cookie).json({ok:true})
  })
  router.use((req,res,next)=>{
    const user=current(req)
    if(!user){res.sendStatus(401);return}
    if(req.method!=='GET' && req.get('X-Portal-Account')!==user.id){res.sendStatus(409);return}
    res.locals.user=user
    next()
  })
  router.post('/commands',(req,res)=>{
    const result=command(db,config,res.locals.user,req.body)
    res.json({result,...snapshot(req)})
  })
  router.post('/reset',(req,res)=>{
    if(!config.demo){res.sendStatus(403);return}
    transaction(db,()=>{
      db.exec('DELETE FROM applications; DELETE FROM mail_jobs')
      for(const app of createSeedApplications()) writeApp(db,app)
    })
    res.json(snapshot(req))
  })
  router.get('/documents/:id/:scope/:key',(req,res)=>{
    const app=applications(db).find(item=>item.id===req.params.id)
    const user=res.locals.user
    const key=DOCUMENTS.find(item=>item.key===req.params.key)?.key
    const form=req.params.scope==='submitted' ? app : req.params.scope==='revision' && user.role==='customer' && app?.ownerId===user.id ? app?.revisionDraft : undefined
    const doc=key && form?.documents[key]
    if(!app || !canSee(user,app) || !doc){res.sendStatus(404);return}
    res.attachment(doc.fileName).type('application/octet-stream').send(decodeDocument(doc.contentUrl))
  })
  router.use((_req,res)=>res.sendStatus(404))
  const errors:ErrorRequestHandler=(err,_req,res,_next)=>{
    const status=err instanceof Conflict ? 409 : err instanceof z.ZodError ? 400 : err.status===413 ? 413 : err.status===400 ? 400 : 500
    if(status===500) console.error('API operation failed')
    res.status(status).json({error:status===409?'Action unavailable at this stage':status===500?'Server error':'Invalid request'})
  }
  router.use(errors)
  return router
}
