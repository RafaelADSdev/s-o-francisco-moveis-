// Valores monetários neste contrato público usam centavos. O painel usa reais.
export const rooms = ['Sala de estar','Quarto','Sala de jantar','Cozinha','Escritório'] as const
export type Room = typeof rooms[number]
export type Stock = 'available' | 'order' | 'unavailable'
export type Service = { mode: 'free'|'fixed'|'consult'; amount: number }
export type Option = {
  sku: string
  label: string
  color: string
  hex: string
  size: string
  fabric: string
  material: string
  stock: Stock
  images: string[]
  regular: number
  price: number // preço base vigente (cartão)
  pix: number // à vista
  installments: number // 1 ou maior
  interest: number // taxa total em % sobre o preço base, zero para sem juros
  card: number // total a prazo, já inclui juros
  promo: boolean
}
export type Product = {
  id: number
  slug: string
  name: string
  room: Room
  category: string
  manufacturer?:string
  description: string
  width: number
  height: number
  depth: number
  material: string
  featured: boolean
  shipping: Service
  assembly: Service
  options: Option[] // sempre ao menos uma opção, mesmo nos produtos simples
}
export type CartLine = { productId:number; sku:string; quantity:number; pix:number; card:number }
export type Fulfillment = 'delivery'|'pickup'|''
export type Contact = { name:string; fulfillment:Fulfillment; city:string; neighborhood:string; notes:string }
export type QuoteItem = { productId:number; slug:string; sku:string; name:string; label:string; image:string; quantity:number; pix:number; card:number; installments:number; interest:number; shipping:Service; assembly:Service }
export type QuoteData = { items:QuoteItem[]; pixTotal:number; cardTotal:number; fulfillment:Fulfillment; shippingLabel:string; assemblyLabel:string }
export type QuoteSuccess = { url:string; data: QuoteData; whatsapp:string; demo:boolean }
export type QuoteResponse = QuoteSuccess | { error:string; products?:Product[] }
export function brl(cents:number){return (cents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}
export function lineFor(product:Product, opt:Option, quantity=1): CartLine {
  return {productId:product.id,sku:opt.sku,quantity,pix:opt.pix,card:opt.card}
}

