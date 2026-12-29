import { quotePreview } from '@/lib/quote-media'
import { getSharedQuote, shareHeaders } from '@/lib/quote-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const quote = await getSharedQuote(token)
  if (!quote) return new Response(null, { status: 404, headers: shareHeaders })

  const image = await quotePreview(quote.data.items.map(({ image }) => image))
  return new Response(Uint8Array.from(image), { headers: { ...shareHeaders, 'Content-Type': 'image/jpeg' } })
}
