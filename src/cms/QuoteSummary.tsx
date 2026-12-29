import {
  CalendarClock,
  CheckCircle2,
  CircleDot,
  Clock3,
  ExternalLink,
  HelpCircle,
  ImageOff,
  Link2Off,
  PackageOpen,
  Store,
  Truck,
  Wrench,
  XCircle,
} from 'lucide-react'
import type { UIFieldServerProps } from 'payload'
import { brl, type QuoteData, type Service } from '@/lib/model'
import { installmentLabel, paymentTotals } from '@/lib/quote'
import { localPhotoName } from '@/lib/quote-media'

const fulfillmentMeta = {
  delivery: { label: 'Entrega', icon: Truck },
  pickup: { label: 'Retirada na loja', icon: Store },
  '': { label: 'Modalidade a combinar', icon: HelpCircle },
} as const

const statusMeta = {
  generated: { label: 'Gerado', tone: 'generated', icon: CircleDot },
  contact: { label: 'Em atendimento', tone: 'contact', icon: Clock3 },
  sold: { label: 'Vendido', tone: 'sold', icon: CheckCircle2 },
  lost: { label: 'Perdido', tone: 'lost', icon: XCircle },
} as const

const dateTimeFormatter = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Recife',
})

function parseDate(value: unknown): Date | null {
  if (typeof value !== 'string' || !value.trim()) return null
  const ms = Date.parse(value)
  if (!Number.isFinite(ms)) return null
  return new Date(ms)
}

function safeItemImage(image: unknown): string | null {
  if (typeof image !== 'string') return null
  if (image === '/sem-foto.svg') return image
  return localPhotoName(image) ? image : null
}

function safeProductHref(slug: unknown): string | null {
  if (typeof slug !== 'string') return null
  const trimmed = slug.trim()
  if (!trimmed || trimmed.includes('/') || trimmed.includes('\\') || trimmed.includes('..')) return null
  return `/produto/${encodeURIComponent(trimmed)}`
}

function formatServiceLabel(service: Service | undefined, kind: 'shipping' | 'assembly'): string | null {
  if (!service || typeof service !== 'object') return null
  const name = kind === 'shipping' ? 'Frete' : 'Montagem'
  if (service.mode === 'free') return `${name} grátis`
  if (service.mode === 'fixed' && Number.isFinite(service.amount) && service.amount > 0) {
    return `${name}: ${brl(service.amount)}`
  }
  if (service.mode === 'consult') return `${name} a combinar`
  return null
}

function unitLabel(count: number): string {
  return `${count} ${count === 1 ? 'unidade' : 'unidades'}`
}

function itemCountLabel(count: number): string {
  return `${count} ${count === 1 ? 'item' : 'itens'}`
}

export function QuoteSummary({ data }: Pick<UIFieldServerProps, 'data'>) {
  const quote = data.data as QuoteData | undefined
  if (!quote?.items?.length) {
    return (
      <section className="sf-quote-view sf-quote-view--empty" role="status" aria-label="Resumo do orçamento">
        <span className="sf-quote-view__empty-icon" aria-hidden="true">
          <PackageOpen size={24} />
        </span>
        <div>
          <h2>Nenhum item registrado</h2>
          <p>Este orçamento não possui móveis salvos no registro original.</p>
        </div>
      </section>
    )
  }

  const demo = process.env.DEMO_MODE !== 'false'
  const createdDate = parseDate(data.createdAt)
  const expiresDate = parseDate(data.expiresAt)
  const expired = expiresDate !== null && expiresDate.getTime() <= Date.now()
  const revoked = data.revoked === true
  const token = typeof data.token === 'string' && data.token.length > 0 ? data.token : ''
  const canOpenLink = !revoked && !expired && Boolean(token)
  const referenceCode = typeof data.code === 'string' && data.code.trim() ? data.code.trim() : null

  const statusKey = typeof data.status === 'string' && data.status in statusMeta
    ? (data.status as keyof typeof statusMeta)
    : null
  const currentStatus = statusKey ? statusMeta[statusKey] : null
  const StatusIcon = currentStatus?.icon

  const fulfillment = quote.fulfillment in fulfillmentMeta ? fulfillmentMeta[quote.fulfillment] : fulfillmentMeta['']
  const FulfillmentIcon = fulfillment.icon

  const totalUnits = quote.items.reduce((sum, item) => sum + item.quantity, 0)
  const samePaymentTotal = quote.pixTotal === quote.cardTotal
  const first = quote.items[0]
  const sharedTerms = first && quote.items.every(({ installments, interest }) => (
    installments === first.installments && interest === first.interest
  ))
  const summaryInstallments = sharedTerms
    ? installmentLabel(quote.cardTotal, first.installments, first.interest)
    : ''

  const linkState = revoked
    ? { tone: 'revoked', label: 'Link revogado', detail: 'O cliente não consegue mais abrir este orçamento.' }
    : expired
      ? { tone: 'expired', label: 'Link expirado', detail: 'Gere um novo orçamento se o cliente ainda tiver interesse.' }
      : { tone: 'active', label: 'Link ativo', detail: '' }

  return (
    <section className="sf-quote-view" aria-labelledby="sf-quote-heading">
      <header className="sf-quote-view__header">
        <div className="sf-quote-view__intro">
          <div className="sf-quote-view__badges">
            {currentStatus && StatusIcon && (
              <span className="sf-q-badge" data-tone={currentStatus.tone}>
                <StatusIcon size={14} aria-hidden="true" />
                {currentStatus.label}
              </span>
            )}
            <span className="sf-q-badge" data-tone={linkState.tone}>
              {canOpenLink ? (
                <CheckCircle2 size={14} aria-hidden="true" />
              ) : (
                <Link2Off size={14} aria-hidden="true" />
              )}
              {linkState.label}
            </span>
            <span className="sf-q-badge" data-tone="neutral">
              <FulfillmentIcon size={14} aria-hidden="true" />
              {fulfillment.label}
            </span>
            {demo && (
              <span className="sf-q-badge" data-tone="demo">
                Demonstração
              </span>
            )}
          </div>

          <h2 id="sf-quote-heading" className="sf-quote-view__title">
            Resumo do orçamento
          </h2>

          <p className="sf-quote-view__timestamps">
            {referenceCode && (
              <span className="sf-quote-view__code">{referenceCode}</span>
            )}
            {createdDate && (
              <span>
                <CalendarClock size={14} aria-hidden="true" />
                Criado em{' '}
                <time dateTime={createdDate.toISOString()}>
                  {dateTimeFormatter.format(createdDate)}
                </time>
              </span>
            )}
            {expiresDate && (
              <span>
                {expired ? 'Expirou em ' : 'Válido até '}
                <time dateTime={expiresDate.toISOString()}>
                  {dateTimeFormatter.format(expiresDate)}
                </time>
              </span>
            )}
          </p>
        </div>

        <div className="sf-quote-view__actions">
          {canOpenLink ? (
            <a
              className="sf-quote-view__cta"
              href={'/o/' + encodeURIComponent(token)}
              target="_blank"
              rel="noreferrer"
              aria-label="Abrir orçamento do cliente em nova aba"
            >
              Abrir orçamento
              <ExternalLink size={16} aria-hidden="true" />
            </a>
          ) : (
            <p className="sf-quote-view__link-note" data-tone={linkState.tone} role="status">
              <Link2Off size={16} aria-hidden="true" />
              <span>{linkState.detail || 'Link público indisponível.'}</span>
            </p>
          )}
        </div>
      </header>

      <dl className="sf-quote-view__stats" aria-label="Indicadores rápidos do orçamento">
        <div className="sf-quote-view__stat">
          <dt>Itens selecionados</dt>
          <dd>
            <strong>{itemCountLabel(quote.items.length)}</strong>
            <span>{unitLabel(totalUnits)}</span>
          </dd>
        </div>

        {samePaymentTotal ? (
          <div className="sf-quote-view__stat sf-quote-view__stat--accent">
            <dt>Subtotal (Pix ou cartão)</dt>
            <dd>
              <strong>{brl(quote.pixTotal)}</strong>
              {summaryInstallments && <span>{summaryInstallments}</span>}
            </dd>
          </div>
        ) : (
          <>
            <div className="sf-quote-view__stat sf-quote-view__stat--accent">
              <dt>Subtotal no Pix</dt>
              <dd>
                <strong>{brl(quote.pixTotal)}</strong>
                <span>Valor à vista</span>
              </dd>
            </div>
            <div className="sf-quote-view__stat">
              <dt>Subtotal no cartão</dt>
              <dd>
                <strong>{brl(quote.cardTotal)}</strong>
                {summaryInstallments && <span>{summaryInstallments}</span>}
              </dd>
            </div>
          </>
        )}

        <div className="sf-quote-view__stat">
          <dt>Frete e montagem</dt>
          <dd>
            <strong>{quote.shippingLabel}</strong>
            <span>{quote.assemblyLabel}</span>
          </dd>
        </div>
      </dl>

      <div className="sf-quote-view__section">
        <div className="sf-quote-view__section-head">
          <h3 id="sf-quote-items-heading">Móveis do orçamento</h3>
          <span>{itemCountLabel(quote.items.length)} · {unitLabel(totalUnits)}</span>
        </div>

        <ul className="sf-quote-view__items" aria-labelledby="sf-quote-items-heading">
          {quote.items.map((item) => {
            const imageSrc = safeItemImage(item.image)
            const productHref = safeProductHref(item.slug)
            const itemPixTotal = item.pix * item.quantity
            const itemCardTotal = item.card * item.quantity
            const itemTerms = installmentLabel(itemCardTotal, item.installments, item.interest)
            const shippingChip = formatServiceLabel(item.shipping, 'shipping')
            const assemblyChip = formatServiceLabel(item.assembly, 'assembly')
            const sameItemPrice = item.pix === item.card

            return (
              <li key={`${item.productId}-${item.sku}`} className="sf-quote-view__item">
                <div className="sf-quote-view__media">
                  {imageSrc ? (
                    <img
                      src={imageSrc}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      width={112}
                      height={112}
                    />
                  ) : (
                    <span className="sf-quote-view__placeholder">
                      <ImageOff size={20} aria-hidden="true" />
                      <span>Sem foto</span>
                    </span>
                  )}
                </div>

                <div className="sf-quote-view__info">
                  <div className="sf-quote-view__item-head">
                    <h4>{item.name}</h4>
                    <span className="sf-quote-view__qty" aria-label={`Quantidade: ${unitLabel(item.quantity)}`}>
                      {item.quantity} un.
                    </span>
                  </div>

                  {item.label && <p className="sf-quote-view__variant">{item.label}</p>}

                  <div className="sf-quote-view__meta">
                    {item.sku && (
                      <span className="sf-quote-view__sku">
                        SKU <code>{item.sku}</code>
                      </span>
                    )}
                    {productHref && (
                      <a
                        className="sf-quote-view__product-link"
                        href={productHref}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Ver no catálogo
                        <ExternalLink size={13} aria-hidden="true" />
                      </a>
                    )}
                  </div>

                  {(shippingChip || assemblyChip) && (
                    <div className="sf-quote-view__services">
                      {shippingChip && (
                        <span>
                          <Truck size={13} aria-hidden="true" />
                          {shippingChip}
                        </span>
                      )}
                      {assemblyChip && (
                        <span>
                          <Wrench size={13} aria-hidden="true" />
                          {assemblyChip}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <dl className="sf-quote-view__pricing">
                  <div className="sf-quote-view__price-total">
                    <dt>Total ({item.quantity}×)</dt>
                    <dd>
                      {sameItemPrice ? (
                        <strong>{brl(itemPixTotal)}</strong>
                      ) : (
                        <>
                          <strong className="sf-quote-view__pix">
                            {brl(itemPixTotal)} <span>Pix</span>
                          </strong>
                          <span className="sf-quote-view__card">
                            {brl(itemCardTotal)} <span>cartão</span>
                          </span>
                        </>
                      )}
                    </dd>
                  </div>

                  <div className="sf-quote-view__price-unit">
                    <dt>Unitário</dt>
                    <dd>{paymentTotals(item.pix, item.card)}</dd>
                  </div>

                  {itemTerms && (
                    <div className="sf-quote-view__price-terms">
                      <dt className="sf-q-sr-only">Parcelamento</dt>
                      <dd>{itemTerms}</dd>
                    </div>
                  )}
                </dl>
              </li>
            )
          })}
        </ul>
      </div>

      <footer className="sf-quote-view__footer">
        <div className="sf-quote-view__footer-details">
          <h3>Subtotal dos móveis</h3>
          <ul className="sf-quote-view__footer-list">
            <li>
              <FulfillmentIcon size={15} aria-hidden="true" />
              <span>{fulfillment.label}</span>
            </li>
            <li>
              <Truck size={15} aria-hidden="true" />
              <span>{quote.shippingLabel}</span>
            </li>
            <li>
              <Wrench size={15} aria-hidden="true" />
              <span>{quote.assemblyLabel}</span>
            </li>
          </ul>
          <p className="sf-quote-view__hint">
            Confirme a disponibilidade em estoque antes de fechar o pedido.
            {demo ? ' Valores ilustrativos (modo demonstração).' : ''}
          </p>
        </div>

        <div className="sf-quote-view__totals-box">
          <dl className="sf-quote-view__totals">
            {samePaymentTotal ? (
              <div className="sf-quote-view__total-row sf-quote-view__total-row--accent">
                <dt>Pix ou cartão</dt>
                <dd>{brl(quote.pixTotal)}</dd>
              </div>
            ) : (
              <>
                <div className="sf-quote-view__total-row sf-quote-view__total-row--accent">
                  <dt>No Pix</dt>
                  <dd>{brl(quote.pixTotal)}</dd>
                </div>
                <div className="sf-quote-view__total-row">
                  <dt>No cartão</dt>
                  <dd>{brl(quote.cardTotal)}</dd>
                </div>
              </>
            )}
          </dl>
          {summaryInstallments && (
            <p className="sf-quote-view__terms">{summaryInstallments}</p>
          )}
        </div>
      </footer>
    </section>
  )
}
