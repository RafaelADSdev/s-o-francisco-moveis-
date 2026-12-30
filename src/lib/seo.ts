import type { Metadata } from 'next'
import { primaryOption } from './browse'
import { address, brand, deliveryRegion, directions, instagram, storeDescription, storeLocation, whatsappLink } from './loja'
import type { Option, Product } from './model'
import { siteUrl } from './urls'

export const homeTitle = 'Loja de móveis em Olinda | Atendimento em Recife'
export const homeHeading = 'Loja de móveis em Olinda, com atendimento em Recife'
export const catalogTitle = 'Catálogo de móveis em Olinda | São Francisco Móveis'
export const storeTitle = 'Loja de móveis em Olinda | Visita e entrega em Recife'
export const storeMeta = 'Veja o endereço da São Francisco Móveis em Olinda. Planeje sua visita ou consulte entrega, montagem e pagamento para seu bairro de Recife ou Olinda.'
export const catalogFacetKeys = ['q', 'ambiente', 'categoria', 'ofertas', 'disponivel', 'preco', 'largura', 'ordem']

export function limitText(value: string, limit: number) {
  const line = value.replace(/\s+/g, ' ').trim()
  const chars = Array.from(line)
  if (chars.length <= limit) return line
  const trimmed = chars.slice(0, limit - 1).join('')
  const boundary = trimmed.lastIndexOf(' ')
  return (boundary > limit * .65 ? trimmed.slice(0, boundary) : trimmed) + '…'
}

export function pageMetadata(title: string, description: string, path: string, image?: { url: string; alt: string }): Metadata {
  const heading = limitText(title, 60)
  const copy = limitText(description, 155)
  return {
    title: { absolute: heading },
    description: copy,
    alternates: { canonical: path },
    openGraph: { title: heading, description: copy, url: path, type: 'website', locale: 'pt_BR', siteName: brand, ...(image ? { images: [image] } : {}) },
  }
}

export const productPath = (product: Product) => '/produto/' + encodeURIComponent(product.slug)

export function productCopy(product: Product) {
  const suffix = ' em Olinda | São Francisco'
  const name = limitText(product.name, 60 - suffix.length)
  const base = limitText(product.name, 66)
  return {
    title: name + suffix,
    description: `${base} na São Francisco Móveis. Veja preço e medidas e consulte entrega em Recife ou Olinda.`,
  }
}

export function imageAlt(product: Product, option: Option) {
  return [product.name, option.label].filter(Boolean).join(' · ')
}

export const isProductPhoto = (src: string | undefined): src is string => Boolean(src && src !== '/sem-foto.svg')

const dayNames = {
  segunda: 'Monday', terca: 'Tuesday', quarta: 'Wednesday', quinta: 'Thursday',
  sexta: 'Friday', sabado: 'Saturday', domingo: 'Sunday',
} as const

export function parseOpeningHours(value?: string) {
  if (!value) return []
  try {
    const data: unknown = JSON.parse(value)
    if (!data || typeof data !== 'object' || Array.isArray(data)) return []
    return Object.entries(dayNames).flatMap(([key, day]) => {
      const interval = (data as Record<string, unknown>)[key]
      if (typeof interval !== 'string') return []
      const match = /^((?:[01]\d|2[0-3]):[0-5]\d)-((?:[01]\d|2[0-3]):[0-5]\d)$/.exec(interval)
      return match ? [{ '@type': 'OpeningHoursSpecification', dayOfWeek: 'https://schema.org/' + day, opens: match[1], closes: match[2] }] : []
    })
  } catch {
    return []
  }
}

export function storeSchema(phone: string, image?: string) {
  const base = siteUrl()
  const opens = parseOpeningHours(process.env.STORE_OPENING_HOURS)
  return {
    '@context': 'https://schema.org',
    '@type': 'FurnitureStore',
    '@id': base + '/#loja',
    name: brand,
    description: storeDescription,
    url: base + '/loja',
    logo: base + '/identidade/assinatura-azul.svg',
    telephone: '+' + phone.replace(/\D/g, ''),
    address: {
      '@type': 'PostalAddress',
      streetAddress: storeLocation.street + ' - ' + storeLocation.neighborhood,
      postalCode: storeLocation.postalCode,
      addressLocality: storeLocation.city,
      addressRegion: storeLocation.state,
      addressCountry: storeLocation.country,
    },
    areaServed: [
      { '@type': 'AdministrativeArea', name: deliveryRegion },
      ...['Recife', 'Olinda'].map(name => ({ '@type': 'City', name })),
    ],
    hasMap: directions,
    sameAs: [instagram],
    contactPoint: { '@type': 'ContactPoint', contactType: 'atendimento ao cliente', telephone: '+' + phone.replace(/\D/g, ''), url: whatsappLink(phone), availableLanguage: 'pt-BR' },
    ...(isProductPhoto(image) ? { image: new URL(image, base).href } : {}),
    ...(opens.length ? { openingHoursSpecification: opens } : {}),
  }
}

const availability = { available: 'InStock', order: 'BackOrder', unavailable: 'OutOfStock' } as const

export function productSchema(product: Product, option = primaryOption(product)) {
  const base = siteUrl()
  const url = new URL(productPath(product), base).href
  const images = option.images.filter(isProductPhoto).map(src => new URL(src, base).href)
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': url + '#produto',
    url,
    name: product.name,
    sku: option.sku,
    ...(product.description ? { description: product.description } : {}),
    ...(images.length ? { image: [...new Set(images)] } : {}),
    ...(option.color ? { color: option.color } : {}),
    ...(option.material || product.material ? { material: option.material || product.material } : {}),
    offers: {
      '@type': 'Offer',
      price: (option.pix / 100).toFixed(2),
      priceCurrency: 'BRL',
      availability: 'https://schema.org/' + availability[option.stock],
      url,
      seller: { '@type': 'FurnitureStore', '@id': base + '/#loja', name: brand },
      availableAtOrFrom: { '@id': base + '/#loja' },
    },
  }
}

export function breadcrumbSchema(links: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: links.map(({ name, path }, index) => ({
      '@type': 'ListItem', position: index + 1, name, item: new URL(path, siteUrl()).href,
    })),
  }
}
