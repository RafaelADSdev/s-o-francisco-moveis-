import { brl, type Contact, type Fulfillment, type QuoteData, type QuoteItem, type QuoteSuccess } from '@/lib/model'

export function summarize(items: QuoteItem[], fulfillment: Fulfillment): QuoteData {
  const pixTotal = items.reduce((total, item) => total + item.pix * item.quantity, 0)
  const cardTotal = items.reduce((total, item) => total + item.card * item.quantity, 0)

  const fixedShipping = items.filter(({ shipping }) => shipping.mode === 'fixed')
  let shippingLabel = 'Frete a confirmar'
  if (fulfillment === 'pickup') {
    shippingLabel = 'Retirada na loja, sem frete'
  } else if (items.length && items.every(({ shipping }) => shipping.mode === 'free')) {
    shippingLabel = 'Frete grátis'
  } else if (fixedShipping.length === 1 && items.every(({ shipping }) => shipping.mode !== 'consult')) {
    shippingLabel = `Frete: ${brl(fixedShipping[0].shipping.amount)}`
  }

  let assemblyLabel = 'Montagem a confirmar'
  if (items.length && items.every(({ assembly }) => assembly.mode !== 'consult')) {
    const assemblyTotal = items.reduce((total, { assembly, quantity }) => (
      total + (assembly.mode === 'fixed' ? assembly.amount * quantity : 0)
    ), 0)
    if (Number.isSafeInteger(assemblyTotal)) {
      assemblyLabel = assemblyTotal ? `Montagem: ${brl(assemblyTotal)}` : 'Montagem grátis'
    }
  }

  return { items, pixTotal, cardTotal, fulfillment, shippingLabel, assemblyLabel }
}

export function paymentTotals(pix: number, card: number): string {
  return pix === card ? brl(pix) : `${brl(pix)} no Pix · ${brl(card)} no cartão`
}

export function installmentLabel(card: number, installments: number, interest: number): string {
  if (installments <= 1) return interest ? `${interest.toLocaleString('pt-BR')}% de juros` : ''
  const value = brl(Math.round(card / installments))
  const terms = interest ? `com ${interest.toLocaleString('pt-BR')}% de juros` : 'sem juros'
  return `Até ${installments}× de ${value} ${terms}`
}

/** O que o cliente recebe. O código SF-... fica no painel e no banco. */
export type PublicQuote = QuoteSuccess

/** Endereço local ou de rede interna não abre no aparelho de quem recebe a mensagem. */
export function isPublicUrl(value: string): boolean {
  let url: URL
  try {
    url = new URL(value)
  } catch {
    return false
  }
  const host = url.hostname.toLowerCase().replace(/\.$/, '')
  if (!/^https?:$/.test(url.protocol) || host.startsWith('[') || !host.includes('.')) return false
  if (/\.(?:localhost|local|internal|lan|home|test)$/.test(host)) return false
  return !/^(?:0|10|127|169\.254|192\.168|172\.(?:1[6-9]|2\d|3[01])|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7]))\.[\d.]+$/.test(host)
}

const compactItems = 20

function itemList(items: QuoteItem[], compact: boolean): string {
  const lines = items.slice(0, compact ? compactItems : undefined).map((item) => {
    const description = [item.name, item.label].filter(Boolean).join(' · ')
    const quantity = `${item.quantity} ${item.quantity === 1 ? 'unidade' : 'unidades'}`
    const price = compact ? '' : paymentTotals(item.pix * item.quantity, item.card * item.quantity)
    return `• ${[description, quantity, price].filter(Boolean).join(' · ')}`
  })
  const hidden = items.length - lines.length
  if (hidden) lines.push(`• e mais ${hidden} ${hidden === 1 ? 'item' : 'itens'}`)
  return lines.join('\n')
}

export function message(quote: PublicQuote, contact: Contact, compact = false): string {
  const { url, data, demo } = quote
  const link = isPublicUrl(url) ? url : ''
  const fulfillment = data.fulfillment || contact.fulfillment
  const shippingLabel = fulfillment === 'pickup' ? 'Retirada na loja, sem frete' : data.shippingLabel
  const location = [contact.neighborhood.trim(), contact.city.trim()].filter(Boolean).join(', ')
  const confirmation = fulfillment === 'pickup'
    ? 'Poderia confirmar a disponibilidade e o horário para retirada?'
    : shippingLabel === 'Frete a confirmar'
      ? 'Poderia confirmar a disponibilidade e cotar a entrega conjunta?'
      : 'Poderia confirmar a disponibilidade dos móveis?'
  const details = [
    contact.name.trim() && `Nome: ${contact.name.trim()}`,
    fulfillment && `Modalidade: ${fulfillment === 'pickup' ? 'Retirada' : 'Entrega'}`,
    location && `Local: ${location}`,
    contact.notes.trim() && `Observações: ${contact.notes.trim()}`,
  ].filter(Boolean)
  const subtotal = `Subtotal dos móveis: ${paymentTotals(data.pixTotal, data.cardTotal)}`

  return [
    'Olá! Vim pelo site da São Francisco Móveis e gostaria de finalizar minha compra.',
    demo && 'Demonstração · valores ilustrativos.',
    itemList(data.items, compact),
    [subtotal, shippingLabel, data.assemblyLabel].join('\n'),
    details.join('\n'),
    confirmation,
    link && `Itens com fotos: ${link}`,
  ].filter(Boolean).join('\n\n')
}
