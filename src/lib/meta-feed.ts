import { createHash } from 'node:crypto'
import { productUrl } from './browse'
import { brl, type Product } from './model'
import { brand } from './loja'

const columns = ['id','title','description','availability','condition','price','sale_price','link','image_link','additional_image_link','brand','item_group_id','color','size','material','product_type']
const money = (cents:number) => (cents / 100).toFixed(2)+' BRL'
const availability = { available:'in stock', order:'available for order', unavailable:'out of stock' }

function cell(value:string) {
  const flat=value.replace(/[\u0000-\u001F]+/g,' ').trim()
  const safe = /^[=+\-@＝＋－＠]/.test(flat) ? "'"+flat : flat
  return '"'+safe.replaceAll('"','""')+'"'
}

export function metaFeed(products:Product[], origin:string) {
  const rows:string[][]=[]
  for (const p of products){
    for (const o of p.options) {
      const images = o.images.filter(image=>image.startsWith('/api/media/file/')).map(image=>new URL(image,origin).href)
      if(!images.length)continue
      const id = 'sf-'+p.id+'-'+createHash('sha256').update(o.sku).digest('hex').slice(0,20)
      const title=[p.name,o.label].filter(Boolean).join(' · ').slice(0,200)
      const description=[
        p.description||title, o.stock==='order'?'Sob encomenda.':'',
        o.pix<o.price?'No Pix por '+brl(o.pix)+'.':'',
        'Consulte disponibilidade, entrega e montagem.'
      ].filter(Boolean).join(' ').slice(0,5000)
      rows.push([
        id, title, description, availability[o.stock], 'new', money(o.regular),
        o.promo?money(o.price):'', new URL(productUrl(p,o),origin).href,
        images[0], images.slice(1,11).join(','), p.manufacturer||brand,
        p.options.length>1?'sf-'+p.id:'', o.color, o.size,
        [o.material,o.fabric].filter(Boolean).join(' · '),p.room+' > '+p.category,
      ])
    }
  }
  return { count:rows.length, csv:[columns.join(','),...rows.map(row=>row.map(cell).join(','))].join('\r\n')+'\r\n' }
}

