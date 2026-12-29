'use client'

import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  ImageOff,
  LoaderCircle,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  TriangleAlert,
  Truck,
  Wrench,
} from 'lucide-react'
import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useCart } from '@/components/CartProvider'
import {
  brl,
  type CartLine,
  type Contact,
  type Fulfillment,
  type Product,
} from '@/lib/model'
import { installmentLabel, message, summarize, type PublicQuote } from '@/lib/quote'
import {
  recallCheckout,
  rememberCheckout,
  resolveRows,
  saveQuote,
  signatureOf,
  toQuoteItems,
  whatsappUrl,
  type Row,
  type SavedQuote,
} from './checkout'
import styles from './carrinho.module.css'

const EMPTY_CONTACT: Contact = { name: '', fulfillment: '', city: '', neighborhood: '', notes: '' }
const FULFILLMENTS: { value: Fulfillment; label: string }[] = [
  { value: '', label: 'Decidir depois' },
  { value: 'delivery', label: 'Entrega' },
  { value: 'pickup', label: 'Retirada' },
]
const MAX_QUANTITY = 99
const SAVE_TIMEOUT = 25_000

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

export function CartView({ products: initialProducts }: { products: Product[] }) {
  const { lines, ready, setQuantity, remove, clear, replace } = useCart()

  // A resposta 409 traz o catálogo atual, que vale até o servidor renovar a página.
  const [source, setSource] = useState(initialProducts)
  const [products, setProducts] = useState(initialProducts)
  if (source !== initialProducts) {
    setSource(initialProducts)
    setProducts(initialProducts)
  }

  const [contact, setContact] = useState<Contact>(EMPTY_CONTACT)
  const [saved, setSaved] = useState<SavedQuote | null>(null)
  const [saving, setSaving] = useState<'open' | 'copy' | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [undo, setUndo] = useState<{ text: string; lines: CartLine[] } | null>(null)

  const request = useRef<AbortController | null>(null)
  const focusReview = useRef(false)
  const reviewRef = useRef<HTMLDivElement>(null)
  const undoRef = useRef<HTMLButtonElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const quoteRef = useRef<HTMLHeadingElement>(null)
  const messageRef = useRef<HTMLTextAreaElement>(null)
  const detailsRef = useRef<HTMLDetailsElement>(null)

  const rows = useMemo(() => resolveRows(lines, products), [lines, products])
  const data = useMemo(
    () => summarize(toQuoteItems(rows), contact.fulfillment),
    [rows, contact.fulfillment],
  )
  const changed = rows.filter((row) => row.state === 'changed')
  const blocked = rows.filter((row) => row.state === 'missing' || row.state === 'unavailable')
  const needsReview = changed.length + blocked.length > 0
  const pieces = lines.reduce((total, line) => total + line.quantity, 0)

  const quote =
    saved && !needsReview && saved.signature === signatureOf(lines, contact.fulfillment)
      ? saved.quote
      : null

  const first = data.items[0]
  const sameTerms =
    first &&
    data.items.every(
      (item) => item.installments === first.installments && item.interest === first.interest,
    )
  const cartTerms = sameTerms
    ? installmentLabel(data.cardTotal, first.installments, first.interest)
    : 'Parcelamento conforme cada item'

  useEffect(() => () => request.current?.abort(), [])
  useEffect(() => {
    if (undo) undoRef.current?.focus()
  }, [undo])
  useEffect(() => {
    // Só depois da hidratação: o servidor não conhece o armazenamento da aba.
    const checkout = recallCheckout()
    if (!checkout) return
    setSaved(checkout.saved)
    setContact({...EMPTY_CONTACT, fulfillment:checkout.saved.quote.data.fulfillment})
  }, [])
  useEffect(() => {
    if (!needsReview || !focusReview.current) return
    focusReview.current = false
    reviewRef.current?.focus()
  }, [needsReview, saving])

  function edited() {
    focusReview.current = false
    setUndo(null)
    setError('')
    setNotice('')
  }

  function removeLines(text: string, action: () => void) {
    const previous = lines
    action()
    edited()
    setUndo({ text, lines: previous })
  }

  function restore() {
    if (undo) replace(undo.lines)
    edited()
    titleRef.current?.focus()
  }

  function acceptPrices() {
    replace(
      rows.map(({ line, option }) =>
        option ? { ...line, pix: option.pix, card: option.card } : line,
      ),
    )
    edited()
    setNotice('Preços atualizados no carrinho.')
    titleRef.current?.focus()
  }

  function changeContact(change: Partial<Contact>) {
    setContact((previous) => ({ ...previous, ...change }))
    setNotice('')
    if (change.fulfillment !== undefined) setError('')
  }

  async function copyMessage(target: PublicQuote) {
    const text = message(target, contact)
    try {
      await navigator.clipboard.writeText(text)
      setNotice('Mensagem copiada.')
      return
    } catch {
      // Sem permissão ou fora de HTTPS: usa o campo visível da mensagem.
    }
    const field = messageRef.current
    if (detailsRef.current) detailsRef.current.open = true
    field?.focus()
    field?.select()
    let copied = false
    try {
      copied = document.execCommand('copy')
    } catch {
      // A seleção continua pronta para cópia manual.
    }
    setNotice(copied ? 'Mensagem copiada.' : 'A mensagem está selecionada. Copie o texto abaixo.')
  }

  async function generate(intent: 'open' | 'copy') {
    if (request.current) return
    if (needsReview) {
      reviewRef.current?.focus()
      return
    }
    const controller = new AbortController()
    request.current = controller
    let timedOut = false
    const timer = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, SAVE_TIMEOUT)
    edited()
    setSaving(intent)
    const result = await saveQuote(lines, contact.fulfillment, controller.signal)
    clearTimeout(timer)
    request.current = null
    if (controller.signal.aborted && !timedOut) return // Saiu da página.

    if (!result.ok) {
      setSaving(null)
      setError(result.error)
      if (result.review) {
        focusReview.current = true
        if (result.products) setProducts(result.products)
      }
      return
    }

    const next = { signature: signatureOf(lines, contact.fulfillment), quote: result.quote }
    // O painel com a mensagem precisa existir antes de copiar, caso a cópia direta seja bloqueada.
    flushSync(() => {
      setSaving(null)
      setSaved(next)
    })
    quoteRef.current?.focus()
    rememberCheckout(next)
    if (intent === 'copy') {
      await copyMessage(result.quote)
      return
    }
    // Na mesma aba: uma janela nova, aberta depois da espera pela rede, seria bloqueada no celular.
    window.location.assign(whatsappUrl(result.quote, contact))
  }

  const undoBar = undo && (
    <div className={styles.undo}>
      <span id="desfazer" role="status">
        {undo.text}
      </span>
      <button
        ref={undoRef}
        type="button"
        aria-describedby="desfazer"
        className={styles.textButton}
        onClick={restore}
      >
        Desfazer
      </button>
    </div>
  )

  if (!ready || lines.length === 0) {
    return (
      <div className={`container ${styles.page}`}>
        <h1 ref={titleRef} tabIndex={-1} className={styles.title}>
          Seu carrinho
        </h1>
        {!ready ? (
          <p className={styles.loading} role="status">
            Carregando sua seleção…
          </p>
        ) : (
          <>
            {undoBar}
            <div className={styles.empty}>
              <ShoppingBag size={36} strokeWidth={1.25} aria-hidden />
              <h2>Nenhum móvel por aqui ainda</h2>
              <p>Escolha os móveis no catálogo e reúna tudo em um só orçamento.</p>
              <Link href="/catalogo" className={styles.primary}>
                Ver catálogo <ArrowRight size={18} aria-hidden />
              </Link>
            </div>
          </>
        )}
      </div>
    )
  }

  return (
    <div className={`container ${styles.page}`}>
      <Link href="/catalogo" className={styles.back}>
        <ArrowLeft size={16} aria-hidden /> Continuar escolhendo
      </Link>
      <div className={styles.heading}>
        <h1 ref={titleRef} tabIndex={-1} className={styles.title}>
          Seu carrinho
        </h1>
        <p>{plural(pieces, 'unidade', 'unidades')}</p>
      </div>

      {undoBar}

      {needsReview && (
        <div
          ref={reviewRef}
          tabIndex={-1}
          className={styles.review}
          role="group"
          aria-labelledby="revisao"
        >
          <TriangleAlert size={20} aria-hidden />
          <div>
            <h2 id="revisao">Sua seleção mudou no catálogo</h2>
            <p>
              {[
                changed.length > 0 &&
                  `${plural(changed.length, 'item teve', 'itens tiveram')} alteração de preço.`,
                blocked.length > 0 &&
                  `${plural(blocked.length, 'item não está disponível', 'itens não estão disponíveis')}.`,
              ]
                .filter(Boolean)
                .join(' ')}{' '}
              Revise antes de gerar o orçamento.
            </p>
            <div className={styles.reviewActions}>
              {changed.length > 0 && (
                <button
                  type="button"
                  className={styles.secondary}
                  onClick={acceptPrices}
                  disabled={!!saving}
                >
                  Aceitar novos preços
                </button>
              )}
              {blocked.length > 0 && (
                <button
                  type="button"
                  className={styles.secondary}
                  disabled={!!saving}
                  onClick={() =>
                    removeLines('Itens indisponíveis removidos.', () =>
                      replace(rows.filter((row) => !blocked.includes(row)).map((row) => row.line)),
                    )
                  }
                >
                  Remover indisponíveis
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <div className={styles.layout}>
        <div className={styles.content}>
          <section aria-labelledby="itens">
            <div className={styles.sectionHead}>
              <h2 id="itens">Itens escolhidos</h2>
              <button
                type="button"
                className={styles.textButton}
                disabled={!!saving}
                onClick={() => removeLines('Carrinho esvaziado.', clear)}
              >
                Limpar carrinho
              </button>
            </div>
            <ul className={styles.items}>
              {rows.map((row) => (
                <ItemRow
                  key={`${row.line.productId}:${row.line.sku}`}
                  row={row}
                  disabled={!!saving}
                  onQuantity={(quantity) => {
                    setQuantity(row.line.productId, row.line.sku, quantity)
                    edited()
                  }}
                  onRemove={() =>
                    removeLines(`${row.product?.name ?? 'Item'} removido.`, () =>
                      remove(row.line.productId, row.line.sku),
                    )
                  }
                />
              ))}
            </ul>
          </section>

          <section aria-labelledby="dados" className={styles.contact}>
            <h2 id="dados">Dados para atendimento</h2>
            <p className={styles.hint}>Tudo opcional. Preencha só o que ajudar na conversa.</p>
            <form onSubmit={(event) => event.preventDefault()}>
              <fieldset className={styles.fields} disabled={!!saving} aria-labelledby="dados">
                <fieldset className={styles.choices}>
                  <legend>Como prefere receber?</legend>
                  <div>
                    {FULFILLMENTS.map(({ value, label }) => (
                      <label key={label}>
                        <input
                          type="radio"
                          name="fulfillment"
                          value={value}
                          checked={contact.fulfillment === value}
                          onChange={() => changeContact({ fulfillment: value })}
                        />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <label className={`${styles.field} ${styles.wide}`}>
                  Nome
                  <input
                    name="name"
                    autoComplete="name"
                    maxLength={80}
                    value={contact.name}
                    onChange={(event) => changeContact({ name: event.target.value })}
                  />
                </label>
                <label className={styles.field}>
                  Cidade
                  <input
                    name="city"
                    autoComplete="address-level2"
                    maxLength={80}
                    value={contact.city}
                    onChange={(event) => changeContact({ city: event.target.value })}
                  />
                </label>
                <label className={styles.field}>
                  Bairro
                  <input
                    name="neighborhood"
                    autoComplete="address-level3"
                    maxLength={80}
                    value={contact.neighborhood}
                    onChange={(event) => changeContact({ neighborhood: event.target.value })}
                  />
                </label>
                <label className={`${styles.field} ${styles.wide}`}>
                  Observações
                  <textarea
                    name="notes"
                    rows={3}
                    maxLength={500}
                    value={contact.notes}
                    onChange={(event) => changeContact({ notes: event.target.value })}
                  />
                </label>
              </fieldset>
            </form>
            <p className={styles.hint}>
              Nome, cidade, bairro e observações vão somente na mensagem do WhatsApp. Não aparecem
              no link do orçamento.
            </p>
          </section>
        </div>

        <aside className={styles.summary} aria-labelledby="resumo">
          <h2 id="resumo">Resumo</h2>
          <dl className={styles.totals}>
            <div className={styles.pixTotal}>
              <dt>À vista no Pix</dt>
              <dd>{brl(data.pixTotal)}</dd>
            </div>
            <div>
              <dt>
                No cartão
                {data.items.length > 0 && cartTerms && <small>{cartTerms}</small>}
              </dt>
              <dd>{brl(data.cardTotal)}</dd>
            </div>
          </dl>
          {data.items.length > 0 && (
            <ul className={styles.services}>
              <li>
                <Truck size={18} strokeWidth={1.6} aria-hidden /> {data.shippingLabel}
              </li>
              <li>
                <Wrench size={18} strokeWidth={1.6} aria-hidden /> {data.assemblyLabel}
              </li>
            </ul>
          )}
          <p className={styles.hint}>
            Totais somente dos móveis. A loja confirma a disponibilidade e as condições na conversa.
          </p>

          {quote ? (
            <div className={styles.quote}>
              <h3 ref={quoteRef} tabIndex={-1}>
                <Check size={18} aria-hidden /> Orçamento pronto
              </h3>
              <p>
                Revise a mensagem e toque em enviar na conversa da loja.
              </p>
              <a
                className={styles.primary}
                href={whatsappUrl(quote, contact)}
                rel="noreferrer"
              >
                <MessageCircle size={19} aria-hidden /> Abrir WhatsApp
              </a>
              <button
                type="button"
                className={styles.secondary}
                onClick={() => void copyMessage(quote)}
              >
                <Copy size={17} aria-hidden /> Copiar mensagem
              </button>
              <a
                className={styles.quoteLink}
                href={new URL(quote.url).pathname}
                target="_blank"
                rel="noopener noreferrer"
              >
                Ver orçamento com fotos <ExternalLink size={15} aria-hidden />
              </a>
              <details ref={detailsRef} className={styles.message}>
                <summary>Ver mensagem</summary>
                <textarea
                  ref={messageRef}
                  readOnly
                  rows={10}
                  aria-label="Mensagem do orçamento"
                  value={message(quote, contact)}
                />
              </details>
            </div>
          ) : (
            <div className={styles.quote}>
              <button
                type="button"
                className={styles.primary}
                aria-disabled={!!saving}
                onClick={() => void generate('open')}
              >
                {saving === 'open' ? (
                  <LoaderCircle size={19} className={styles.spin} aria-hidden />
                ) : (
                  <MessageCircle size={19} aria-hidden />
                )}
                {saving === 'open'
                  ? 'Preparando mensagem…'
                  : needsReview
                    ? 'Revisar mudanças'
                    : 'Continuar no WhatsApp'}
              </button>
              {!needsReview && (
                <button
                  type="button"
                  className={styles.secondary}
                  aria-disabled={!!saving}
                  onClick={() => void generate('copy')}
                >
                  <Copy size={17} aria-hidden />
                  {saving === 'copy' ? 'Preparando mensagem…' : 'Copiar mensagem'}
                </button>
              )}
              <p className={styles.hint}>
                Abrimos a conversa da loja com seus itens e preços já escritos. Você revisa a mensagem
                antes de enviar.
              </p>
            </div>
          )}
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
          <p className={styles.notice} role="status">
            {notice}
          </p>
        </aside>
      </div>
    </div>
  )
}

function ItemRow({
  row,
  disabled,
  onQuantity,
  onRemove,
}: {
  row: Row
  disabled: boolean
  onQuantity: (quantity: number) => void
  onRemove: () => void
}) {
  const { line, product, option, state } = row
  const name = product?.name ?? 'Produto fora do catálogo'
  const image = option?.images[0] ?? product?.options[0]?.images[0]
  const blocked = state === 'missing' || state === 'unavailable'
  // Quando a opção tem tamanho próprio, ele já aparece no rótulo.
  const dimensions =
    product && option && !option.size && product.width && product.height && product.depth
      ? `${product.width} × ${product.height} × ${product.depth} cm (L × A × P)`
      : ''
  const terms =
    option && installmentLabel(option.card * line.quantity, option.installments, option.interest)

  return (
    <li className={`${styles.item} ${blocked ? styles.blocked : ''}`}>
      <div className={styles.photo}>
        {image ? (
          <img
            src={image}
            alt={[name, option?.label].filter(Boolean).join(', ')}
            width={180}
            height={150}
            loading="lazy"
            decoding="async"
          />
        ) : (
          <ImageOff size={24} strokeWidth={1.4} aria-hidden />
        )}
      </div>

      <div className={styles.details}>
        <h3>
          {product ? (
            <Link href={`/produto/${product.slug}?sku=${encodeURIComponent(line.sku)}`}>
              {name}
            </Link>
          ) : (
            name
          )}
        </h3>
        {option?.label && <p>{option.label}</p>}
        {dimensions && <p>{dimensions}</p>}
        {option?.stock === 'order' && <p className={styles.tag}>Sob encomenda</p>}
        {state === 'missing' && <p className={styles.warning}>Esta opção saiu do catálogo.</p>}
        {state === 'unavailable' && <p className={styles.warning}>Indisponível no momento.</p>}
        {state === 'changed' && option && (
          <div className={styles.priceChange}>
            <strong>Preço unitário atualizado</strong>
            {option.pix !== line.pix && (
              <span>
                Pix: de <s>{brl(line.pix)}</s> para {brl(option.pix)}
              </span>
            )}
            {option.card !== line.card && (
              <span>
                Cartão: de <s>{brl(line.card)}</s> para {brl(option.card)}
              </span>
            )}
          </div>
        )}
      </div>

      {option && !blocked && (
        <div className={styles.price}>
          <strong>
            {brl(option.pix * line.quantity)} <span>no Pix</span>
          </strong>
          <span>{brl(option.card * line.quantity)} no cartão</span>
          {line.quantity > 1 && <small>{brl(option.pix)} por unidade no Pix</small>}
          {terms && <small>{terms}</small>}
        </div>
      )}

      <div className={styles.controls}>
        {!blocked && (
          <QuantityField
            name={name}
            value={line.quantity}
            disabled={disabled}
            onChange={onQuantity}
          />
        )}
        <button
          type="button"
          className={styles.remove}
          disabled={disabled}
          onClick={onRemove}
          aria-label={`Remover ${[name, option?.label].filter(Boolean).join(', ')}`}
        >
          <Trash2 size={17} aria-hidden /> <span>Remover</span>
        </button>
      </div>
    </li>
  )
}

function QuantityField({
  name,
  value,
  disabled,
  onChange,
}: {
  name: string
  value: number
  disabled: boolean
  onChange: (quantity: number) => void
}) {
  const [draft, setDraft] = useState<string | null>(null)

  function commit() {
    if (draft === null) return
    const quantity = Math.min(MAX_QUANTITY, Math.max(1, Number.parseInt(draft, 10)))
    if (Number.isFinite(quantity) && quantity !== value) onChange(quantity)
    setDraft(null)
  }

  return (
    <div className={styles.quantity} role="group" aria-label={`Quantidade de ${name}`}>
      <button
        type="button"
        aria-label="Diminuir quantidade"
        disabled={disabled || value <= 1}
        onClick={() => onChange(value - 1)}
      >
        <Minus size={16} aria-hidden />
      </button>
      <input
        aria-label="Quantidade"
        inputMode="numeric"
        maxLength={2}
        disabled={disabled}
        value={draft ?? value}
        onChange={(event) => setDraft(event.target.value.replace(/\D/g, ''))}
        onFocus={(event) => event.target.select()}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') commit()
          if (event.key === 'Escape') setDraft(null)
        }}
      />
      <button
        type="button"
        aria-label="Aumentar quantidade"
        disabled={disabled || value >= MAX_QUANTITY}
        onClick={() => onChange(value + 1)}
      >
        <Plus size={16} aria-hidden />
      </button>
    </div>
  )
}
