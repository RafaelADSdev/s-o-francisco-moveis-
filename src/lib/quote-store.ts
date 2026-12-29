import { cache } from 'react'
import type { Where } from 'payload'
import { cms } from '@/lib/cms'
import type { QuoteData } from '@/lib/model'
import { isShareable, shareTokenPattern, type StoredQuote } from '@/lib/quote-create'

async function findQuote(where: Where): Promise<StoredQuote | null> {
  const payload = await cms()
  const { docs: [doc] } = await payload.find({
    collection: 'quotes',
    depth: 0,
    limit: 1,
    pagination: false,
    overrideAccess: true,
    where,
    select: { code: true, token: true, data: true, expiresAt: true, revoked: true },
  })
  if (!doc || typeof doc.code !== 'string' || typeof doc.token !== 'string' || typeof doc.expiresAt !== 'string') return null
  if (!doc.data || typeof doc.data !== 'object' || !('items' in doc.data) || !Array.isArray(doc.data.items)) return null

  return {
    code: doc.code,
    token: doc.token,
    data: doc.data as QuoteData,
    expiresAt: doc.expiresAt,
    revoked: doc.revoked === true,
  }
}

export const quoteStore = {
  byKey(requestKey: string) {
    return findQuote({ requestKey: { equals: requestKey } })
  },
  async hasIdentifier(code: string, token: string) {
    const payload = await cms()
    const { totalDocs } = await payload.count({
      collection: 'quotes',
      overrideAccess: true,
      where: { or: [{ code: { equals: code } }, { token: { equals: token } }] },
    })
    return totalDocs > 0
  },
  async insert(quote: StoredQuote & { requestKey: string; status: 'generated' }) {
    const payload = await cms()
    await payload.create({
      collection: 'quotes',
      depth: 0,
      overrideAccess: true,
      data: quote,
    })
  },
}

export const getSharedQuote = cache(async (token: string) => {
  if (!shareTokenPattern.test(token)) return null
  const quote = await findQuote({ token: { equals: token } })
  if (!quote || !isShareable(quote)) return null

  return { data: quote.data, expiresAt: quote.expiresAt }
})

export const shareHeaders = {
  'Cache-Control': 'private, no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
}
