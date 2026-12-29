import type { Option, Product } from './model'

export function normalize(text: string) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
}
export function productUrl(product:Product, option:Option) {
  return '/produto/'+encodeURIComponent(product.slug)+'?sku='+encodeURIComponent(option.sku)
}
export const primaryOption = (p:Product) => p.options.find(o=>o.stock!=='unavailable') ?? p.options[0]
type Filters = { q:string; ambiente:string; categoria:string; ofertas:boolean; disponivel:boolean; preco:string; largura:string; ordem:string }

export function filterProducts(products:Product[],filters:Filters){
  const terms = normalize(filters.q).split(/\s+/).filter(Boolean)
  const maxPrice=Number(filters.preco.replace(',','.'))
  const maxWidth=Number(filters.largura.replace(',','.'))
  const filtered = products.flatMap(p=>{
    if(filters.ambiente && p.room!==filters.ambiente) return []
    if(filters.categoria && p.category!==filters.categoria) return []
    const base = [p.name,p.room,p.category,p.material]
    const choices=p.options.filter(o=>{
      if(filters.ofertas&&!o.promo) return false
      if(filters.disponivel&&o.stock!=='available') return false
      if(maxPrice>0&&o.pix>maxPrice*100) return false
      const width = /^(\d+(?:[.,]\d+)?)\s*(m|cm)$/i.exec(o.size)
      const cm = width ? Number(width[1].replace(',','.'))*(width[2].toLowerCase()==='m'?100:1) : p.width
      if(maxWidth>0&&(!cm||cm>maxWidth))return false
      if(terms.length===0)return true
      const text=normalize([...base,o.label,o.sku,o.material].join(' '))
      return terms.every(t=>text.includes(t))
    })
    if (!choices.length) return []
    if(filters.ordem==='menor')choices.sort((a,b)=>a.pix-b.pix)
    if(filters.ordem==='maior')choices.sort((a,b)=>b.pix-a.pix)
    return [{...p, options:choices}]
  })
  if(filters.ordem==='menor')filtered.sort((a,b)=>primaryOption(a).pix-primaryOption(b).pix)
  if(filters.ordem==='maior')filtered.sort((a,b)=>primaryOption(b).pix-primaryOption(a).pix)
  if(filters.ordem==='nome')filtered.sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'))
  if(!filters.ordem)filtered.sort((a,b)=>Number(b.featured)-Number(a.featured))
  return filtered
}

