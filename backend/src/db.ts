import {DatabaseSync} from 'node:sqlite'
import {mkdirSync} from 'node:fs'
import {dirname} from 'node:path'
import {createSeedApplications} from '../domain/seed.ts'
import type {CreditApplication} from '../domain/credit.ts'
import type {Config} from './config'

export function transaction<T>(db:DatabaseSync, fn:()=>T):T {
  db.exec('BEGIN IMMEDIATE')
  try { const result=fn(); db.exec('COMMIT'); return result }
  catch(error){ db.exec('ROLLBACK'); throw error }
}
export function openDatabase(config:Config, file=config.database) {
  if(file!==':memory:') mkdirSync(dirname(file),{recursive:true,mode:0o700})
  const db=new DatabaseSync(file)
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY, verified_email TEXT NOT NULL, password_hash TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, account TEXT NOT NULL, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS applications(id TEXT PRIMARY KEY, body TEXT NOT NULL);
    CREATE UNIQUE INDEX IF NOT EXISTS form_keys ON applications(json_extract(body,'$.formKey'));
    CREATE TABLE IF NOT EXISTS mail_jobs(id INTEGER PRIMARY KEY,event TEXT NOT NULL,kind TEXT NOT NULL,recipient TEXT NOT NULL,
      message TEXT NOT NULL, transport TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',attempts INTEGER NOT NULL DEFAULT 0,
      due INTEGER NOT NULL DEFAULT 0,last_error TEXT, finished INTEGER, UNIQUE(event,kind,recipient));
    CREATE INDEX IF NOT EXISTS mail_due ON mail_jobs(transport,status,due);`)
  transaction(db,()=>{
    const mode=config.demo?'demo':'private'
    const existing=db.prepare("SELECT value FROM settings WHERE key='mode'").get()
    if(existing && existing.value!==mode) throw Error('DATABASE_PATH belongs to a different authentication mode')
    if(!existing){
      db.prepare('INSERT INTO settings VALUES (?,?)').run('mode',mode)
      if(config.demo) for(const app of createSeedApplications()) writeApp(db,app)
    }
  })
  return db
}
export function writeApp(db:DatabaseSync,app:CreditApplication){
  db.prepare('INSERT INTO applications VALUES (?,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body').run(app.id,JSON.stringify(app))
}
export function applications(db:DatabaseSync):CreditApplication[]{
  return db.prepare('SELECT body FROM applications ORDER BY rowid DESC').all().map(row=>JSON.parse(String(row.body)))
}
