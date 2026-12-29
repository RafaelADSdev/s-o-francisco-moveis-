import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { brl, type QuoteItem } from '@/lib/model'
import { installmentLabel, paymentTotals } from '@/lib/quote'
import { localPhotoName, ogHeight, ogWidth } from '@/lib/quote-media'
import { getSharedQuote } from '@/lib/quote-store'
import { siteUrl } from '@/lib/urls'
import styles from './quote.module.css'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

type PageProps = { params: Promise<{ token: string }> }

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { token } = await params
  const quote = await getSharedQuote(token)
  if (!quote) return { title: 'Orçamento indisponível | São Francisco Móveis' }

  const url = `${siteUrl()}/o/${token}`
  const title = 'Seu orçamento | São Francisco Móveis'
  const names = quote.data.items.slice(0, 2).map(({ name, quantity }) => `${quantity} × ${name}`)
  const remaining = quote.data.items.length - names.length
  if (remaining > 0) names.push(`mais ${remaining} ${remaining === 1 ? 'item' : 'itens'}`)
  const description = names.join(' · ')

  return {
    title,
    description,
    openGraph: {
      type: 'website',
      locale: 'pt_BR',
      siteName: 'São Francisco Móveis',
      title,
      description,
      url,
      images: [{ url: `${url}/og.jpg`, type: 'image/jpeg', width: ogWidth, height: ogHeight, alt: 'Prévia do orçamento São Francisco Móveis' }],
    },
  }
}

const expiryLabel = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Recife',
})

function ItemRow({ item, index, photoPath }: { item: QuoteItem; index: number; photoPath: string }) {
  const hasPhoto = Boolean(localPhotoName(item.image))
  const cardTotal = item.card * item.quantity
  const terms = installmentLabel(cardTotal, item.installments, item.interest)

  return (
    <li className={styles.item}>
      <div className={styles.photo}>
        {hasPhoto ? (
          <img
            src={photoPath}
            alt={[item.name, item.label].filter(Boolean).join(' · ')}
            width={384}
            height={300}
            loading={index < 2 ? 'eager' : 'lazy'}
            decoding="async"
          />
        ) : <span>Sem foto</span>}
      </div>
      <div className={styles.itemDetails}>
        <h3>{item.name}</h3>
        {item.label && <p className={styles.variant}>{item.label}</p>}
        <p className={styles.quantity}>{item.quantity} {item.quantity === 1 ? 'unidade' : 'unidades'}</p>
        <dl className={styles.linePrices}>
          <div><dt>Por unidade</dt><dd>{paymentTotals(item.pix, item.card)}</dd></div>
          <div><dt>Total do item</dt><dd>{paymentTotals(item.pix * item.quantity, cardTotal)}</dd></div>
        </dl>
        {terms && <p className={styles.terms}>{terms}</p>}
      </div>
    </li>
  )
}

export default async function QuotePage({ params }: PageProps) {
  const { token } = await params
  const quote = await getSharedQuote(token)
  if (!quote) notFound()

  const { items, pixTotal, cardTotal, shippingLabel, assemblyLabel } = quote.data
  const pieces = items.reduce((total, item) => total + item.quantity, 0)
  const first = items[0]
  const sharedTerms = first && items.every(({ installments, interest }) => (
    installments === first.installments && interest === first.interest
  ))
  const terms = sharedTerms ? installmentLabel(cardTotal, first.installments, first.interest) : ''

  return (
    <div className={styles.share}>
      <header className={styles.header}>
        <div className={styles.frame}>
          <img className={styles.mark} src="/identidade/assinatura-azul.svg" alt="São Francisco Móveis" width={132} height={60} />
        </div>
      </header>
      <main className={styles.frame}>
        <div className={styles.intro}>
          <h1>Seu orçamento</h1>
          <p>Link válido até <time dateTime={quote.expiresAt}>{expiryLabel.format(new Date(quote.expiresAt))}</time></p>
          {process.env.DEMO_MODE !== 'false' && <p className={styles.demo}>Demonstração · Valores ilustrativos</p>}
        </div>
        <div className={styles.columns}>
          <section aria-labelledby="quote-items">
            <div className={styles.listHeader}>
              <h2 id="quote-items">Itens do orçamento</h2>
              <p>{pieces} {pieces === 1 ? 'unidade' : 'unidades'}</p>
            </div>
            <ul role="list" className={styles.items}>
              {items.map((item, index) => (
                <ItemRow
                  key={index}
                  item={item}
                  index={index}
                  photoPath={`/o/${token}/foto/${index}`}
                />
              ))}
            </ul>
          </section>

          <section aria-labelledby="quote-summary" className={styles.summary}>
            <h2 id="quote-summary">Subtotal dos móveis</h2>
            <dl className={styles.totals}>
              {pixTotal === cardTotal ? (
                <div><dt>Pix ou cartão</dt><dd>{brl(pixTotal)}</dd></div>
              ) : (
                <>
                  <div><dt>No Pix</dt><dd>{brl(pixTotal)}</dd></div>
                  <div><dt>No cartão</dt><dd>{brl(cardTotal)}</dd></div>
                </>
              )}
            </dl>
            {terms && <p className={styles.terms}>{terms}</p>}
            <ul role="list" className={styles.services}>
              <li>{shippingLabel}</li>
              <li>{assemblyLabel}</li>
            </ul>
            <p className={styles.terms}>Confirme a disponibilidade com a loja.</p>
          </section>
        </div>
      </main>
    </div>
  )
}
