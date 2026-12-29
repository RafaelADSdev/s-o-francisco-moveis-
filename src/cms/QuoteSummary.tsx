import type { UIFieldServerProps } from 'payload'
import type { QuoteData } from '@/lib/model'
import { installmentLabel, paymentTotals } from '@/lib/quote'

const fulfillmentLabels = { delivery: 'Entrega', pickup: 'Retirada na loja', '': 'Modalidade a combinar' }

export function QuoteSummary({ data }: Pick<UIFieldServerProps, 'data'>) {
  const quote = data.data as QuoteData | undefined
  if (!quote?.items?.length) return <p role="status">Nenhum item registrado.</p>
  const expired = Date.parse(data.expiresAt) <= Date.now()
  return (
    <section className="sf-quote" aria-label="Resumo do orçamento">
      <div className="sf-quote__heading">
        <h2>{fulfillmentLabels[quote.fulfillment]}</h2>
        {data.revoked || expired ? (
          <span>{data.revoked ? 'Link revogado' : 'Link expirado'}</span>
        ) : data.token ? (
          <a href={'/o/' + encodeURIComponent(data.token)} target="_blank" rel="noreferrer">
            Abrir orçamento ↗
          </a>
        ) : null}
      </div>
      <ul>
        {quote.items.map((item) => (
          <li key={item.productId + '-' + item.sku}>
            <img src={item.image} alt="" loading="lazy" width={88} height={88} />
            <div>
              <strong>{item.name}</strong>
              <p>{[item.sku, item.label].filter(Boolean).join(' · ')}</p>
              <p>
                {item.quantity} × {paymentTotals(item.pix, item.card)}
              </p>
              <small>{installmentLabel(item.card, item.installments, item.interest)}</small>
            </div>
            <strong>{paymentTotals(item.pix * item.quantity, item.card * item.quantity)}</strong>
          </li>
        ))}
      </ul>
      <footer>
        <strong>Subtotal dos móveis</strong>
        <strong>{paymentTotals(quote.pixTotal, quote.cardTotal)}</strong>
        <p>
          {quote.shippingLabel} · {quote.assemblyLabel}
        </p>
      </footer>
    </section>
  )
}
