'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Check, MessageCircle, Minus, Plus, Share2, Truck, Wrench, X } from 'lucide-react'
import { useCart } from '@/components/CartProvider'
import { brl, lineFor, type Option, type Product, type Service, type Stock } from '@/lib/model'
import { whatsappLink } from '@/lib/loja'
import { Gallery } from './Gallery'
import styles from './product.module.css'

type Key = 'color' | 'size' | 'fabric' | 'material' | 'label'

const axisNames: Record<Key, string> = {
  color: 'Cor', size: 'Tamanho', fabric: 'Tecido', material: 'Material', label: 'Versão',
}

const stockText: Record<Stock, string> = {
  available: 'Disponível', order: 'Sob encomenda', unavailable: 'Indisponível',
}

// Só vira seletor o que muda entre as opções. Se os atributos não identificam
// cada combinação, usa o rótulo para nenhuma opção ficar inalcançável.
function axesOf(options: Option[]): Key[] {
  if (options.length < 2) return []
  const axes = (['color', 'size', 'fabric', 'material'] as const).filter(
    (key) => new Set(options.map((o) => o[key])).size > 1,
  )
  const combos = new Set(options.map((o) => JSON.stringify(axes.map((key) => o[key]))))
  return combos.size === options.length ? axes : ['label']
}

function serviceText(service: Service, free: string) {
  if (service.mode === 'free') return free
  if (service.mode === 'fixed') return brl(service.amount)
  return 'A combinar pelo WhatsApp'
}

const cm = (value: number) => (value > 0 ? `${value.toLocaleString('pt-BR')} cm` : 'A confirmar')

export function ProductView({ product, initialSku, whatsapp }: { product: Product; initialSku: string; whatsapp: string }) {
  const { add, ready } = useCart()
  const [sku, setSku] = useState(initialSku)
  const [quantity, setQuantity] = useState(1)
  const [adjusted, setAdjusted] = useState('')
  const [shared, setShared] = useState('')
  const [added, setAdded] = useState(0)
  const confirmation = useRef<HTMLDialogElement>(null)

  const option = product.options.find((o) => o.sku === sku) ?? product.options[0]
  const axes = axesOf(product.options)
  const soldOut = option.stock === 'unavailable'
  const discount = option.regular > option.price ? Math.round((1 - option.price / option.regular) * 100) : 0
  const pixSaving = option.price - option.pix
  const installment = Math.round(option.card / option.installments)
  const contact = whatsappLink(whatsapp, [
    `Olá! Gostaria de saber mais sobre ${product.name}${option.label ? ' · ' + option.label : ''}.`,
    `Quantidade: ${quantity}.`,
    'Podem confirmar a disponibilidade, o frete e o prazo para meu bairro em Recife ou Olinda?',
  ].join('\n'))

  function choose(key: Key, value: string) {
    // Vai sempre para uma combinação cadastrada: a mais parecida com a atual.
    const score = (o: Option) =>
      axes.filter((a) => a !== key && o[a] === option[a]).length * 2 + Number(o.stock !== 'unavailable')
    const next = product.options.filter((o) => o[key] === value).sort((a, b) => score(b) - score(a))[0]
    const changed = axes.filter((a) => a !== key && next[a] !== option[a])
    setAdjusted(changed.map((a) => `${axisNames[a]}: ${next[a] || 'Padrão'}`).join(', '))
    setSku(next.sku)
    setShared('')
    const url = new URL(window.location.href)
    url.searchParams.set('sku', next.sku)
    window.history.replaceState(null, '', url)
  }

  async function share() {
    const url = new URL(window.location.href)
    url.searchParams.set('sku', option.sku)
    try {
      if (navigator.share) await navigator.share({ title: product.name, url: url.href })
      else {
        await navigator.clipboard.writeText(url.href)
        setShared('Link copiado')
      }
    } catch (error) {
      if ((error as Error).name !== 'AbortError') setShared('Copie o endereço da barra do navegador')
    }
  }

  function addToCart() {
    if (soldOut || !ready) return
    add(lineFor(product, option, quantity))
    setAdded(quantity)
    confirmation.current?.showModal()
  }

  const clamp = (n: number) => Math.min(99, Math.max(1, Math.trunc(n) || 1))

  return (
    <>
      <div className={styles.product}>
        <Gallery key={option.sku} images={option.images} alt={[product.name, option.label].filter(Boolean).join(', ')} />

        <div className={styles.panel}>
          <p className={styles.eyebrow}>{product.room} <span aria-hidden="true">/</span> {product.category}</p>
          <h1>{product.name}</h1>
          <div className={styles.status}>
            <span className={styles.stock} data-stock={option.stock}>{stockText[option.stock]}</span>
            {option.promo && <span className={styles.badge}>Promoção{discount > 0 && ` −${discount}%`}</span>}
          </div>

          <div className={styles.price} aria-live="polite" aria-atomic="true">
            {option.promo && option.regular > option.price && (
              <p className={styles.was}>De <s>{brl(option.regular)}</s> por {brl(option.price)}</p>
            )}
            <p className={styles.pix}>
              <strong>{brl(option.pix)}</strong> {pixSaving > 0 ? 'no Pix' : 'à vista'}
            </p>
            {pixSaving > 0 && <p className={styles.saving}>{brl(pixSaving)} de desconto no Pix</p>}
            {option.installments > 1 ? (
              <p>
                ou {option.installments}× de {brl(installment)}{' '}
                {option.interest > 0 ? 'com juros' : 'sem juros'}
              </p>
            ) : (
              <p>ou {brl(option.card)} no cartão em 1×</p>
            )}
            <p className={styles.fine}>
              Total a prazo: {brl(option.card)}
              {option.interest > 0 &&
                ` (encargos de ${brl(option.card - option.price)}, taxa total de ${option.interest.toLocaleString('pt-BR')}%)`}
            </p>
          </div>

          {axes.map((key) => (
            <fieldset key={key} className={styles.axis}>
              <legend>{axisNames[key]}: <strong>{option[key] || 'Padrão'}</strong></legend>
              <div className={key === 'color' ? styles.swatches : styles.chips}>
                {[...new Set(product.options.map((o) => o[key]))].map((value) => {
                  const matches = product.options.filter(
                    (o) => o[key] === value && axes.every((a) => a === key || o[a] === option[a]),
                  )
                  const any = product.options.filter((o) => o[key] === value)
                  const off = (matches.length ? matches : any).every((o) => o.stock === 'unavailable')
                  const note = off ? 'indisponível' : matches.length ? '' : 'muda outras opções'
                  const text = value || 'Padrão'
                  return (
                    <label key={value} title={note ? `${text} (${note})` : text} data-off={off} data-other={!matches.length}>
                      <input
                        type="radio"
                        name={`opcao-${key}`}
                        checked={option[key] === value}
                        onChange={() => choose(key, value)}
                        aria-label={note ? `${text}, ${note}` : text}
                      />
                      {key === 'color'
                        ? <span className={styles.dot} style={{ background: any[0].hex || '#ccc' }} />
                        : <span className={styles.chip}>{text}</span>}
                    </label>
                  )
                })}
              </div>
            </fieldset>
          ))}
          <p className={styles.adjusted} role="status">
            {adjusted && `Ajustamos para uma combinação oferecida. ${adjusted}.`}
          </p>

          <a href={contact} className={styles.whatsapp}>
            <MessageCircle size={20} aria-hidden="true" />
            Consultar disponibilidade e entrega no WhatsApp
          </a>
          <p className={styles.fine}>Informe seu CEP para a loja confirmar frete e prazo em Recife ou Olinda.</p>
          <div className={styles.buy}>
            <div className={styles.quantity}>
              <label htmlFor="quantidade">Quantidade</label>
              <div>
                <button type="button" onClick={() => setQuantity((q) => clamp(q - 1))} disabled={quantity <= 1} aria-label="Diminuir quantidade"><Minus size={16} /></button>
                <input id="quantidade" type="number" inputMode="numeric" min={1} max={99} value={quantity} onChange={(e) => setQuantity(clamp(e.target.valueAsNumber))} />
                <button type="button" onClick={() => setQuantity((q) => clamp(q + 1))} disabled={quantity >= 99} aria-label="Aumentar quantidade"><Plus size={16} /></button>
              </div>
            </div>
            <button type="button" className={styles.primary} onClick={addToCart} disabled={soldOut || !ready}>
              <span>{soldOut ? 'Combinação indisponível' : 'Adicionar ao carrinho'}</span>
              <ArrowRight size={20} aria-hidden="true" />
            </button>
          </div>

          <button type="button" className={styles.share} onClick={share}>
            <Share2 size={16} aria-hidden="true" /> Compartilhar esta opção
          </button>
          <span className={styles.fine} role="status">{shared}</span>

          <ul className={styles.services}>
            <li>
              <Truck size={22} aria-hidden="true" />
              <div>
                <strong>Entrega: {serviceText(product.shipping, 'Frete grátis')}</strong>
                <p>Retirada na loja sem frete. Com vários itens, a entrega conjunta pode ser confirmada pelo WhatsApp.</p>
              </div>
            </li>
            <li>
              <Wrench size={22} aria-hidden="true" />
              <div><strong>Montagem: {serviceText(product.assembly, 'Grátis')}</strong></div>
            </li>
          </ul>
        </div>
      </div>

      <div className={styles.details}>
        <section aria-labelledby="descricao">
          <h2 id="descricao">Sobre o móvel</h2>
          <p className={styles.description}>{product.description || 'Consulte a loja para mais detalhes.'}</p>
        </section>
        <section aria-labelledby="medidas">
          <h2 id="medidas">Medidas e acabamento</h2>
          <dl>
            {([
              ['Largura', cm(product.width)],
              ['Altura', cm(product.height)],
              ['Profundidade', cm(product.depth)],
              ['Tamanho escolhido', option.size],
              ['Cor', option.color],
              ['Tecido', option.fabric],
              ['Material', option.material || product.material],
            ] as const).filter(([, value]) => value).map(([term, value]) => (
              <div key={term}><dt>{term}</dt><dd>{value}</dd></div>
            ))}
          </dl>
          {axes.includes('size') && (
            <p className={styles.fine}>Largura, altura e profundidade são as de referência do modelo. Confirme as do tamanho escolhido com a loja.</p>
          )}
        </section>
      </div>

      <dialog ref={confirmation} className={styles.confirm} aria-labelledby="confirmacao">
        <form method="dialog">
          <button className={styles.close} aria-label="Fechar"><X size={20} /></button>
        </form>
        <span className={styles.tick}><Check size={26} aria-hidden="true" /></span>
        <h2 id="confirmacao">Adicionado ao carrinho</h2>
        <p>{added}× {product.name}{product.options.length > 1 && `, ${option.label}`}</p>
        <Link href="/carrinho" className={styles.primary}>
          <span>Ir para o carrinho</span><ArrowRight size={20} aria-hidden="true" />
        </Link>
        <form method="dialog">
          <button className={styles.secondary}>Continuar escolhendo</button>
        </form>
      </dialog>
    </>
  )
}
