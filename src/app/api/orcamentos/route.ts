import { getProducts, getSettings } from '@/lib/catalog'
import type { QuoteResponse } from '@/lib/model'
import { createQuote, quoteRequestSchema } from '@/lib/quote-create'
import { quoteStore } from '@/lib/quote-store'
import { siteUrl } from '@/lib/urls'

export const runtime = 'nodejs'

const bodyLimit = 256 * 1024

async function readBody(request: Request): Promise<unknown> {
  if (!request.body || Number(request.headers.get('content-length')) > bodyLimit) return null
  const reader = request.body.getReader()
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let text = ''
  let size = 0
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > bodyLimit) return null
      text += decoder.decode(value, { stream: true })
    }
    return JSON.parse(text + decoder.decode())
  } catch {
    return null
  } finally {
    await reader.cancel().catch(() => undefined)
  }
}

function json(body: QuoteResponse, status: number): Response {
  return Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

export async function POST(request: Request): Promise<Response> {
  const parsed = quoteRequestSchema.safeParse(await readBody(request))
  if (!parsed.success) return json({ error: 'Os dados do orçamento são inválidos. Revise o carrinho.' }, 400)

  try {
    const { body, status } = await createQuote(parsed.data, {
      ...quoteStore,
      getProducts,
      getSettings,
      siteUrl,
      demo: process.env.DEMO_MODE !== 'false',
    })
    return json(body, status)
  } catch {
    return json({ error: 'Não foi possível gerar o orçamento agora. Tente novamente.' }, 500)
  }
}
