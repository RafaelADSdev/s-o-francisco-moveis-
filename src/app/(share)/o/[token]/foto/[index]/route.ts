import { readQuotePhoto } from '@/lib/quote-media'
import { getSharedQuote, shareHeaders } from '@/lib/quote-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_request: Request, { params }: { params: Promise<{ token: string; index: string }> }) {
  const { token, index } = await params
  if (!/^(?:0|[1-9]\d{0,2})$/.test(index)) return new Response(null, { status: 404, headers: shareHeaders })

  const quote = await getSharedQuote(token)
  const item = quote?.data.items[Number(index)]
  const image = item && await readQuotePhoto(item.image)
  if (!image) return new Response(null, { status: 404, headers: shareHeaders })

  return new Response(Uint8Array.from(image), { headers: { ...shareHeaders, 'Content-Type': 'image/jpeg' } })
}
