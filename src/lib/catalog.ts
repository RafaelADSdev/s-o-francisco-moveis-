import { cache } from 'react'
import { cms } from './cms'
import { toProduct } from './product'
import type { Product } from './model'
import { storeWhatsapp } from './loja'

export const getSettings = cache(async () => {
  const payload = await cms()
  const s = await payload.findGlobal({ slug:'settings', depth:0, overrideAccess:true })
  return {
    whatsapp: String(s.whatsapp || storeWhatsapp),
    metaCatalog: s.metaCatalog === true,
    installments: Number(s.installments) || 10,
    quoteDays: Number(s.quoteDays) || 7,
  }
})

export const getProducts = cache(async ():Promise<Product[]> => {
  const [payload, settings] = await Promise.all([cms(),getSettings()])
  const {docs} = await payload.find({
    collection: 'products', depth: 1, pagination:false, sort:['position','name'],
    draft:false, overrideAccess:true, where:{_status:{equals:'published'}},
  })
  const now = new Date()
  return docs
    .filter((doc) => process.env.DEMO_MODE !== 'false' || !String(doc.sku).startsWith('DEMO-'))
    .map((raw) => ({ ...toProduct(raw, settings.installments, now), manufacturer:String(raw.manufacturer || '').trim() }))
})

