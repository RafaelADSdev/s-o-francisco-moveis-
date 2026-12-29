import { createHash, randomBytes } from 'node:crypto'
import { z } from 'zod'
import type { CartLine, Product, QuoteData, QuoteItem } from '@/lib/model'
import { storeWhatsapp } from '@/lib/loja'
import { summarize, type PublicQuote } from '@/lib/quote'

const lineSchema = z.strictObject({
  productId: z.number().int().positive(),
  sku: z.string().min(1).max(255),
  quantity: z.number().int().min(1).max(999),
  pix: z.number().int().nonnegative(),
  card: z.number().int().nonnegative(),
})

function lineKey({ productId, sku }: Pick<CartLine, 'productId' | 'sku'>): string {
  return `${productId}:${sku}`
}

export const quoteRequestSchema = z.strictObject({
  lines: z.array(lineSchema).min(1).max(100).refine((lines) => (
    new Set(lines.map(lineKey)).size === lines.length
  )),
  fulfillment: z.enum(['delivery', 'pickup', '']),
  requestKey: z.string().regex(/^[A-Za-z0-9_-]{22,128}$/),
})

type QuoteRequest = z.infer<typeof quoteRequestSchema>
type Settings = { quoteDays: number; whatsapp: string }

export type StoredQuote = {
  code: string
  token: string
  data: QuoteData
  expiresAt: string
  revoked: boolean
}

type NewQuote = StoredQuote & { requestKey: string; status: 'generated' }

type QuoteDependencies = {
  byKey: (requestKey: string) => Promise<StoredQuote | null>
  insert: (quote: NewQuote) => Promise<void>
  hasIdentifier: (code: string, token: string) => Promise<boolean>
  getProducts: () => Promise<Product[]>
  getSettings: () => Promise<Settings>
  siteUrl: () => string
  demo: boolean
}

type Result = { status: 200 | 201 | 409 | 410; body: PublicQuote | { error: string; products?: Product[] } }

export const shareTokenPattern = /^[A-Za-z0-9_-]{32}$/

export function isShareable(quote: StoredQuote, now = Date.now()): boolean {
  return !quote.revoked && Date.parse(quote.expiresAt) > now
}

function currentItems(lines: CartLine[], products: Product[]): QuoteItem[] | null {
  const catalog = new Map(products.map((product) => [product.id, product]))
  const items: QuoteItem[] = []

  for (const line of lines) {
    const product = catalog.get(line.productId)
    const option = product?.options.find(({ sku }) => sku === line.sku)
    if (!product || !option || option.stock === 'unavailable' || option.pix !== line.pix || option.card !== line.card) {
      return null
    }

    items.push({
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
    })
  }

  return items
}

function isSameRequest(quote: QuoteData, request: QuoteRequest): boolean {
  if (quote.fulfillment !== request.fulfillment || quote.items.length !== request.lines.length) return false

  const items = new Map(quote.items.map((item) => [lineKey(item), item]))
  return request.lines.every((line) => {
    const item = items.get(lineKey(line))
    return item?.quantity === line.quantity && item.pix === line.pix && item.card === line.card
  })
}

function expiresAt(quoteDays: number): string {
  const days = Number.isFinite(quoteDays) && quoteDays > 0 ? quoteDays : 7
  const expiry = new Date(Date.now() + days * 86_400_000)
  return Number.isNaN(expiry.getTime()) ? new Date(Date.now() + 7 * 86_400_000).toISOString() : expiry.toISOString()
}

function whatsappNumber(value: string): string {
  if (!/^\+?[0-9\s()-]+$/.test(value.trim())) return ''
  const digits = value.replace(/\D/g, '')
  return /^[1-9]\d{7,14}$/.test(digits) ? digits : ''
}

export async function createQuote(request: QuoteRequest, dependencies: QuoteDependencies): Promise<Result> {
  const { byKey, insert, hasIdentifier, getProducts, getSettings, siteUrl, demo } = dependencies
  const requestKey = createHash('sha256').update(request.requestKey).digest('hex')

  function success(quote: StoredQuote, settings: Settings): PublicQuote {
    return {
      url: `${siteUrl()}/o/${quote.token}`,
      data: quote.data,
      whatsapp: whatsappNumber(settings.whatsapp) || storeWhatsapp,
      demo,
    }
  }

  async function replay(quote: StoredQuote): Promise<Result> {
    if (!isSameRequest(quote.data, request)) {
      return {
        status: 409,
        body: {
          error: 'Esta solicitação já foi usada para outro orçamento. Revise o carrinho e tente novamente.',
          products: await getProducts(),
        },
      }
    }
    if (!isShareable(quote)) {
      return { status: 410, body: { error: 'Este link não está mais disponível. Gere um novo orçamento.' } }
    }
    return { status: 200, body: success(quote, await getSettings()) }
  }

  const previous = await byKey(requestKey)
  if (previous) return replay(previous)

  const products = await getProducts()
  const items = currentItems(request.lines, products)
  if (!items) {
    return { status: 409, body: { error: 'Os preços ou a disponibilidade mudaram. Revise o carrinho.', products } }
  }
  const data = summarize(items, request.fulfillment)
  if (!Number.isSafeInteger(data.pixTotal) || !Number.isSafeInteger(data.cardTotal)) {
    return { status: 409, body: { error: 'Não foi possível calcular o subtotal. Revise as quantidades.', products } }
  }

  const settings = await getSettings()
  const expiry = expiresAt(settings.quoteDays)
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const quote: NewQuote = {
      requestKey,
      code: `SF-${randomBytes(4).toString('hex').toUpperCase()}`,
      token: randomBytes(24).toString('base64url'),
      data,
      expiresAt: expiry,
      revoked: false,
      status: 'generated',
    }
    try {
      await insert(quote)
    } catch (error) {
      // The unique requestKey on the collection resolves simultaneous retries.
      const winner = await byKey(requestKey)
      if (winner) return replay(winner)
      if (await hasIdentifier(quote.code, quote.token)) continue
      throw error
    }
    return { status: 201, body: success(quote, settings) }
  }

  throw new Error('Could not allocate a unique quote identifier')
}
