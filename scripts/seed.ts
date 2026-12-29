import 'dotenv/config'
import { resolve } from 'node:path'
import { cms } from '../src/lib/cms'
import { demoItems } from './demo'
import { storeWhatsapp } from '../src/lib/loja'

const db = await cms()

async function media(photos:(string|number)[], alt:string) {
  const ids:number[] = []
  for (const key of photos) {
    const filename = String(key)+'.jpg'
    const found = await db.find({collection:'media',limit:1,where:{filename:{equals:filename}},depth:0})
    const image = found.docs[0] ?? await db.create({collection:'media',data:{alt},filePath:resolve('assets/demo',filename)})
    ids.push(Number(image.id))
  }
  return ids
}

async function bootstrap(){
  if (!(await db.count({collection:'users'})).totalDocs) {
    const {ADMIN_EMAIL:email, ADMIN_PASSWORD:password} = process.env
    if (!email || !password || password.length<14) throw Error('Defina ADMIN_EMAIL e ADMIN_PASSWORD com pelo menos 14 caracteres na senha.')
    await db.create({collection:'users',data:{email,password,role:'admin'}})
    console.log('Acesso inicial criado.')
  }
  const settings = await db.findGlobal({slug:'settings'})
  if (!settings.createdAt && !settings.updatedAt){
    await db.updateGlobal({slug:'settings',data:{installments:10,quoteDays:7,whatsapp:storeWhatsapp}})
  }
  if (process.env.DEMO_MODE!=='true') return
  let created = 0
  for (const item of demoItems) {
    const { totalDocs } = await db.count({collection:'products', where:{sku:{equals:item.sku}}})
    if (totalDocs) continue
    const photos = await media(item.photos,item.name)
    const variants = []
    for(const option of item.variants??[]){
      variants.push({...option,photos:await media(option.photos, item.name+' · '+option.color)})
    }
    await db.create({collection:'products',draft:false,depth:0,data:{...item,photos,variants,_status:'published'}})
    created++
  }
  console.log(created+' produto(s) de demonstração adicionado(s).')
}
try { await bootstrap() } finally { await db.destroy() }

