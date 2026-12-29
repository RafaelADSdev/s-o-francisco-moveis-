import type {
  CartLine,
  Contact,
  Fulfillment,
  Option,
  Product,
  QuoteItem,
  QuoteResponse,
} from '@/lib/model'
import { storeWhatsapp } from '@/lib/loja'
import { message, type PublicQuote } from '@/lib/quote'

export type Row = {
  line: CartLine
  product?: Product
  option?: Option
  state: 'ok' | 'changed' | 'unavailable' | 'missing'
}

/** Compara o que o cliente viu ao adicionar com o catálogo atual. */
export function resolveRows(lines: CartLine[], products: Product[]): Row[] {
  const byId = new Map(products.map((product) => [product.id, product]))
  return lines.map((line) => {
    const product = byId.get(line.productId)
    const option = product?.options.find((item) => item.sku === line.sku)
    if (!product || !option) return { line, product, state: 'missing' }
    if (option.stock === 'unavailable') return { line, product, option, state: 'unavailable' }
    const changed = option.pix !== line.pix || option.card !== line.card
    return { line, product, option, state: changed ? 'changed' : 'ok' }
  })
}

export function toQuoteItems(rows: Row[]): QuoteItem[] {
  return rows.flatMap(({ line, product, option, state }) =>
    !product || !option || state === 'unavailable'
      ? []
      : [
          {
            productId: product.id,
            slug: product.slug,
            sku: option.sku,
            name: product.name,
            label: option.label,
            image: option.images[0] ?? '',
            quantity: line.quantity,
            pix: option.pix,
            card: option.card,
            installments: option.installments,
            interest: option.interest,
            shipping: product.shipping,
            assembly: product.assembly,
          },
        ],
  )
}

/** Tudo que define o orçamento salvo. Nome, cidade, bairro e observações ficam de fora. */
export const signatureOf = (lines: CartLine[], fulfillment: Fulfillment) =>
  JSON.stringify([fulfillment, lines.map((l) => [l.productId, l.sku, l.quantity, l.pix, l.card])])

const KEY_STORAGE = 'sao-francisco:orcamento:v1'
const KEY_TTL = 24 * 60 * 60 * 1000
type SavedKey = { signature: string; key: string; at: number }
let memoryKey: SavedKey | null = null

// crypto.randomUUID não existe em HTTP fora do localhost, como no teste pelo celular na rede local.
function uuid() {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5')
}

/** A mesma seleção reutiliza a chave, inclusive depois de falha de rede ou de recarregar a página. */
function requestKeyFor(signature: string) {
  let saved = memoryKey
  try {
    saved = JSON.parse(sessionStorage.getItem(KEY_STORAGE) ?? 'null') ?? saved
  } catch {
    // Segue com a chave em memória.
  }
  if (saved?.signature === signature && saved.key && Date.now() - saved.at < KEY_TTL)
    return saved.key
  memoryKey = { signature, key: uuid(), at: Date.now() }
  try {
    sessionStorage.setItem(KEY_STORAGE, JSON.stringify(memoryKey))
  } catch {
    // Idem.
  }
  return memoryKey.key
}

function forgetRequestKey() {
  memoryKey = null
  try {
    sessionStorage.removeItem(KEY_STORAGE)
  } catch {
    // Idem.
  }
}

export type SaveResult =
  | { ok: true; quote: PublicQuote }
  | { ok: false; error: string; review: boolean; products?: Product[] }

const RETRY_ERROR =
  'Não conseguimos confirmar o orçamento. Tente de novo. Sua seleção continua no carrinho.'

export async function saveQuote(
  lines: CartLine[],
  fulfillment: Fulfillment,
  signal: AbortSignal,
): Promise<SaveResult> {
  const requestKey = requestKeyFor(signatureOf(lines, fulfillment))
  let response: Response
  let body: QuoteResponse | null
  try {
    response = await fetch('/api/orcamentos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lines, fulfillment, requestKey }),
      signal,
    })
    body = (await response.json()) as QuoteResponse | null
  } catch {
    return { ok: false, error: RETRY_ERROR, review: false }
  }

  if (response.ok && body && 'url' in body && body.url)
    return { ok: true, quote: body }

  const { status } = response
  // Recusa definitiva: a próxima tentativa precisa de outra chave. Falhas temporárias mantêm a atual.
  if (status >= 400 && status < 500 && status !== 408 && status !== 429) forgetRequestKey()
  const failure = body && 'error' in body ? body : null
  return {
    ok: false,
    error: (status < 500 && failure?.error) || RETRY_ERROR,
    review: status === 409,
    products: failure?.products,
  }
}

const CHECKOUT_STORAGE = 'sao-francisco:atendimento:v1'
export type SavedQuote = { signature: string; quote: PublicQuote }
type Checkout = { saved: SavedQuote; at: number }

/** Só o resumo público acompanha a navegação. Dados pessoais ficam no formulário. */
export function rememberCheckout(saved: SavedQuote) {
  try {
    const checkout: Checkout = { saved, at: Date.now() }
    sessionStorage.setItem(CHECKOUT_STORAGE, JSON.stringify(checkout))
  } catch {
    // Sem armazenamento, basta gerar de novo ao voltar.
  }
}

export function recallCheckout(): Checkout | null {
  try {
    const checkout = JSON.parse(sessionStorage.getItem(CHECKOUT_STORAGE) ?? 'null') as Checkout | null
    if (checkout?.saved?.quote?.url && checkout.saved.quote.data && Date.now() - checkout.at < KEY_TTL)
      return checkout
    sessionStorage.removeItem(CHECKOUT_STORAGE)
  } catch {
    // Idem.
  }
  return null
}

const MAX_ENCODED_TEXT = 4000

/** Abre sempre a conversa da loja, nunca a escolha de contato. */
export function whatsappUrl(quote: PublicQuote, contact: Contact) {
  let text = encodeURIComponent(message(quote, contact))
  if (text.length > MAX_ENCODED_TEXT) text = encodeURIComponent(message(quote, contact, true))
  return `https://wa.me/${quote.whatsapp.replace(/\D/g, '') || storeWhatsapp}?text=${text}`
}
