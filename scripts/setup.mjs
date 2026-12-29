import { existsSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { config } from 'dotenv'

const secret = (size) => randomBytes(size).toString('hex')
if (!existsSync('.env')) {
  writeFileSync('.env', [
    'SITE_URL=http://127.0.0.1:3077',
    'DATABASE_URL=postgres://sfc:' + secret(24) + '@127.0.0.1:55479/catalogo',
    'PAYLOAD_SECRET=' + secret(32),
    'PAYLOAD_PUSH=false',
    'MEDIA_DIR=media',
    'DEMO_MODE=true',
    'ADMIN_EMAIL=admin@catalogo.local',
    'ADMIN_PASSWORD=' + secret(14),
    '',
  ].join('\n'), {mode: 0o600, flag:'wx'})
}
config({ quiet:true })
const target = new URL(process.env.DATABASE_URL)
if (process.env.DEMO_MODE !== 'true' || target.hostname !== '127.0.0.1' || target.pathname !== '/catalogo') {
  throw Error('Este instalador é exclusivo da demonstração local.')
}
function run(...args) {
  execFileSync(process.execPath, args, {stdio:'inherit'})
}
run('scripts/postgres.mjs', 'start')
if (!process.argv.includes('--db-only')) {
  run('node_modules/payload/bin.js', 'migrate')
  run('--import', 'tsx', 'scripts/seed.ts')
  console.log('Catálogo pronto. Acesso inicial em ADMIN_EMAIL e ADMIN_PASSWORD no arquivo .env.')
}
