import { rooms, type Option, type Product, type Room, type Service, type Stock } from './model'

const MEDIA_PREFIX = '/api/media/file/'
const FALLBACK_IMAGE = '/sem-foto.svg'
const VALID_STOCKS = new Set<Stock>(['available', 'order', 'unavailable'])
const VALID_ROOMS = new Set<Room>(rooms)
const VALID_SERVICE_MODES = new Set<Service['mode']>(['free', 'fixed', 'consult'])
const HEX_PATTERN = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/
const MAX_REAIS = 1e12

type UnknownRecord = Record<string, unknown>

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function trimString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function requireString(value: unknown, field: string): string {
  const result = trimString(value)
  if (!result) {
    throw new Error(`Produto inválido: campo "${field}" obrigatório.`)
  }
  return result
}

function parseRoom(value: unknown): Room {
  const text = trimString(value) as Room
  if (!VALID_ROOMS.has(text)) {
    throw new Error(`Produto inválido: ambiente "${text}" fora do contrato.`)
  }
  return text
}

function parseStock(value: unknown, fallback: Stock): Stock {
  return typeof value === 'string' && VALID_STOCKS.has(value as Stock)
    ? (value as Stock)
    : fallback
}

function parseDimension(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0
}

function parseHex(value: unknown): string {
  const text = trimString(value)
  return HEX_PATTERN.test(text) ? text : ''
}

function toCents(reais: number): number {
  if (!Number.isFinite(reais) || Math.abs(reais) >= MAX_REAIS) {
    throw new Error('Valor monetário inválido.')
  }
  const negative = reais < 0
  const fixed = Math.abs(reais).toFixed(6)
  const [intPart, fracPart] = fixed.split('.')
  const baseCents = BigInt(intPart) * 100n + BigInt(fracPart.slice(0, 2))
  const roundDigit = fracPart.charCodeAt(2) - 48
  const rounded = roundDigit >= 5 ? baseCents + 1n : baseCents
  return Number(negative ? -rounded : rounded)
}

function requirePositiveCents(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new Error(`Produto inválido: campo "${field}" deve ser número positivo.`)
  }
  return toCents(value)
}

function parseOptionalCents(value: unknown, field: string): number | null {
  if (value === undefined || value === null) return null
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new Error(`Produto inválido: campo "${field}" inválido.`)
  }
  return value > 0 ? toCents(value) : null
}

function mulPercentRounded(cents: number, percent: number): number {
  const negative = percent < 0
  const fixed = Math.abs(percent).toFixed(6)
  const scaled = BigInt(fixed.replace('.', ''))
  const denom = 100_000_000n
  const num = BigInt(cents) * scaled
  const result = (num + denom / 2n) / denom
  return Number(negative ? -result : result)
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function parseInstallments(value: unknown, defaultInstallments: number): number {
  const fallback =
    typeof defaultInstallments === 'number' && Number.isFinite(defaultInstallments)
      ? clamp(Math.trunc(defaultInstallments), 1, 24)
      : 10
  if (value === undefined || value === null) return fallback
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  return clamp(Math.trunc(value), 1, 24)
}

function parsePercent(value: unknown, max?: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return 0
  return max === undefined ? value : Math.min(max, value)
}

function parseDateBound(value: unknown): { present: boolean; time: number | null } {
  if (value === undefined || value === null || value === '') {
    return { present: false, time: null }
  }
  if (value instanceof Date) {
    const time = value.getTime()
    return { present: true, time: Number.isFinite(time) ? time : null }
  }
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return { present: false, time: null }
    const time = Date.parse(trimmed)
    return { present: true, time: Number.isFinite(time) ? time : null }
  }
  return { present: true, time: null }
}

function isPromoWindowActive(startRaw: unknown, endRaw: unknown, now: Date): boolean {
  const nowMs = now instanceof Date ? now.getTime() : Number.NaN
  if (!Number.isFinite(nowMs)) return false

  const start = parseDateBound(startRaw)
  const end = parseDateBound(endRaw)

  if (start.present && start.time === null) return false
  if (end.present && end.time === null) return false
  if (start.time !== null && end.time !== null && end.time <= start.time) return false
  if (start.time !== null && nowMs < start.time) return false
  if (end.time !== null && nowMs >= end.time) return false

  return true
}

function parseService(modeRaw: unknown, amountRaw: unknown): Service {
  const mode: Service['mode'] =
    typeof modeRaw === 'string' && VALID_SERVICE_MODES.has(modeRaw as Service['mode'])
      ? (modeRaw as Service['mode'])
      : 'consult'

  if (mode !== 'fixed') {
    return { mode, amount: 0 }
  }

  if (
    typeof amountRaw !== 'number' ||
    !Number.isFinite(amountRaw) ||
    amountRaw < 0 ||
    Math.abs(amountRaw) >= MAX_REAIS
  ) {
    return { mode: 'consult', amount: 0 }
  }

  return { mode: 'fixed', amount: toCents(amountRaw) }
}

function isSafeMediaFilename(name: string): boolean {
  if (!name || name.includes('/') || name.includes('\\') || name.includes('..')) {
    return false
  }
  try {
    const decoded = decodeURIComponent(name)
    if (!decoded || decoded.includes('/') || decoded.includes('\\') || decoded.includes('..')) {
      return false
    }
  } catch {
    return false
  }
  return true
}

function normalizeMediaUrl(entry: unknown): string | null {
  if (!isRecord(entry)) return null

  const rawUrl = trimString(entry.url)
  if (rawUrl) {
    let pathname = ''
    if (rawUrl.startsWith(MEDIA_PREFIX)) {
      pathname = rawUrl.split(/[?#]/, 1)[0]
    } else if (/^https?:\/\//i.test(rawUrl)) {
      try {
        const parsed = new URL(rawUrl)
        if (parsed.pathname.startsWith(MEDIA_PREFIX)) {
          pathname = parsed.pathname
        }
      } catch {
        pathname = ''
      }
    }

    if (pathname.startsWith(MEDIA_PREFIX)) {
      const filePart = pathname.slice(MEDIA_PREFIX.length)
      if (isSafeMediaFilename(filePart)) {
        return pathname
      }
    }
  }

  const filename = trimString(entry.filename)
  if (filename && isSafeMediaFilename(filename)) {
    return `${MEDIA_PREFIX}${encodeURIComponent(filename)}`
  }

  return null
}

function extractImages(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const images: string[] = []
  for (const entry of raw) {
    const url = normalizeMediaUrl(entry)
    if (url && !seen.has(url)) {
      seen.add(url)
      images.push(url)
    }
  }
  return images
}

function buildOption(params: {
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
  promoCandidate: number | null
  promoWindowActive: boolean
  pixDiscount: number
  stackPix: boolean
  installments: number
  interest: number
}): Option {
  const promo =
    params.promoWindowActive &&
    params.promoCandidate !== null &&
    params.promoCandidate > 0 &&
    params.promoCandidate < params.regular

  const price = promo ? params.promoCandidate! : params.regular
  const shouldApplyPix = params.pixDiscount > 0 && (!promo || params.stackPix)
  const pix = shouldApplyPix ? mulPercentRounded(price, 100 - params.pixDiscount) : price
  const card = params.interest > 0 ? mulPercentRounded(price, 100 + params.interest) : price

  return {
    sku: params.sku,
    label: params.label,
    color: params.color,
    hex: params.hex,
    size: params.size,
    fabric: params.fabric,
    material: params.material,
    stock: params.stock,
    images: params.images,
    regular: params.regular,
    price,
    pix,
    installments: params.installments,
    interest: params.interest,
    card,
    promo,
  }
}

function buildVariantLabel(
  color: string,
  fabric: string,
  size: string,
  variantMaterial: string,
): string {
  return [color, fabric, size, variantMaterial].filter(Boolean).join(' · ')
}

export function toProduct(
  raw: unknown,
  defaultInstallments: number,
  now: Date = new Date(),
): Product {
  if (!isRecord(raw)) {
    throw new Error('Produto inválido: documento esperado.')
  }

  const id = raw.id
  if (typeof id !== 'number' || !Number.isInteger(id) || id <= 0) {
    throw new Error('Produto inválido: campo "id" deve ser inteiro positivo.')
  }

  const name = requireString(raw.name, 'name')
  const slug = requireString(raw.slug, 'slug')
  const baseSku = requireString(raw.sku, 'sku')
  const room = parseRoom(raw.room)
  const category = trimString(raw.category)
  const description = trimString(raw.description)
  const material = trimString(raw.material)
  const width = parseDimension(raw.width)
  const height = parseDimension(raw.height)
  const depth = parseDimension(raw.depth)
  const featured = raw.featured === true
  const baseStock = parseStock(raw.stock, 'unavailable')

  const baseRegular = requirePositiveCents(raw.price, 'price')
  const basePromo = parseOptionalCents(raw.promoPrice, 'promoPrice')
  const promoWindowActive = isPromoWindowActive(raw.promoStart, raw.promoEnd, now)
  const pixDiscount = parsePercent(raw.pixDiscount, 100)
  const stackPix = raw.stackPix === true
  const installments = parseInstallments(raw.installments, defaultInstallments)
  const interest = parsePercent(raw.interest)

  const shipping = parseService(raw.shippingMode, raw.shippingPrice)
  const assembly = parseService(raw.assemblyMode, raw.assemblyPrice)

  const productImages = extractImages(raw.photos)
  const fallbackImages = productImages.length > 0 ? productImages : [FALLBACK_IMAGE]

  const rawVariants = Array.isArray(raw.variants) ? raw.variants : []
  const options: Option[] = []

  if (rawVariants.length > 0) {
    const seenSkus = new Set<string>()
    for (const item of rawVariants) {
      if (!isRecord(item)) {
        throw new Error('Produto inválido: variante esperada como objeto.')
      }

      const sku = requireString(item.sku, 'variants.sku')
      if (seenSkus.has(sku)) {
        throw new Error(`Produto inválido: SKU de variante duplicado "${sku}".`)
      }
      seenSkus.add(sku)

      const color = trimString(item.color)
      const hex = parseHex(item.hex)
      const size = trimString(item.size)
      const fabric = trimString(item.fabric)
      const variantMaterial = trimString(item.material)
      const stock = parseStock(item.stock, baseStock)

      const variantImages = extractImages(item.photos)
      const images = variantImages.length > 0 ? variantImages : [...fallbackImages]

      const hasOwnPrice = item.price !== undefined && item.price !== null
      const regular = hasOwnPrice
        ? requirePositiveCents(item.price, 'variants.price')
        : baseRegular

      const hasOwnPromo = item.promoPrice !== undefined && item.promoPrice !== null
      const ownPromo = parseOptionalCents(item.promoPrice, 'variants.promoPrice')
      const promoCandidate = hasOwnPromo ? ownPromo : hasOwnPrice ? null : basePromo

      options.push(
        buildOption({
          sku,
          label: buildVariantLabel(color, fabric, size, variantMaterial),
          color,
          hex,
          size,
          fabric,
          material: variantMaterial,
          stock,
          images,
          regular,
          promoCandidate,
          promoWindowActive,
          pixDiscount,
          stackPix,
          installments,
          interest,
        }),
      )
    }
  } else {
    options.push(
      buildOption({
        sku: baseSku,
        label: '',
        color: '',
        hex: '',
        size: '',
        fabric: '',
        material,
        stock: baseStock,
        images: [...fallbackImages],
        regular: baseRegular,
        promoCandidate: basePromo,
        promoWindowActive,
        pixDiscount,
        stackPix,
        installments,
        interest,
      }),
    )
  }

  return {
    id,
    slug,
    name,
    room,
    category,
    description,
    width,
    height,
    depth,
    material,
    featured,
    shipping,
    assembly,
    options,
  }
}
