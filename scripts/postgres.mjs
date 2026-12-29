import { config } from 'dotenv'
import { existsSync, mkdirSync, writeFileSync, unlinkSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import pg from 'pg'

config({quiet:true})
const db = new URL(process.env.DATABASE_URL)
if (db.hostname !== '127.0.0.1' || db.pathname !== '/catalogo' || process.env.DEMO_MODE !== 'true' || !db.port) {
  throw Error('O PostgreSQL de desenvolvimento requer a configuração local do npm run setup.')
}
const arch = process.platform === 'win32' ? 'windows' : process.platform
const bin = resolve('node_modules','@embedded-postgres',arch+'-'+process.arch,'native','bin')
const data = resolve('.local/pgdata')
const log = resolve('.local/postgres.log')
const run = (cmd, args, extra={}) => execFileSync(join(bin,cmd + (process.platform === 'win32' ? '.exe':'')), args, {windowsHide:true, stdio:'inherit', ...extra})
const ctl = (...args) => run('pg_ctl', ['-D',data,'-w',...args])
mkdirSync('.local',{recursive:true})
if (process.argv[2] === 'stop') {
  if(existsSync(join(data,'postmaster.pid'))) ctl('stop','-m','fast')
} else {
  if (!existsSync(join(data,'PG_VERSION'))) {
    const pw = resolve('.local/init.secret')
    writeFileSync(pw,decodeURIComponent(db.password)+'\n',{mode:0o600,flag:'wx'})
    try {
      run('initdb',['-D',data,'-U',db.username,'--pwfile='+pw,'--auth=scram-sha-256','--locale=C','--encoding=UTF8'])
    } finally { unlinkSync(pw) }
  }
  let running = false
  try { run('pg_ctl',['-D',data,'status'],{stdio:'ignore'}); running = true } catch {}
  if (!running) ctl('start','-l',log,'-o','-p '+db.port+' -h 127.0.0.1')
  db.pathname='/postgres'
  const client=new pg.Client({connectionString:db.href})
  await client.connect()
  try {
    const {rowCount}=await client.query("SELECT 1 FROM pg_database WHERE datname='catalogo'")
    if(!rowCount) await client.query('CREATE DATABASE catalogo')
    console.log('PostgreSQL local em 127.0.0.1, porta '+db.port)
  } finally { await client.end() }
}
