'use client'

import Link from 'next/link'
import { CatalogPhoto } from './CatalogPhoto'
import { useEffect, useId, useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, Check, Plus, ShoppingBag, X } from 'lucide-react'
import { primaryOption, productUrl } from '@/lib/browse'
import { brl, lineFor, type Option, type Product } from '@/lib/model'
import { useCart } from './CartProvider'

export function Swatches({product,current,choose}:{product:Product;current:Option;choose:(o:Option)=>void}){
  const options=product.options.filter((o,i,all)=>o.hex&&o.color&&all.findIndex(x=>x.hex===o.hex)===i)
  if(options.length<2)return null
  return <div className="swatches" role="group" aria-label={'Cores de '+product.name}>
    {options.slice(0,4).map(o=><button type="button" key={o.sku} aria-label={o.color+(o.stock==='unavailable'?', indisponível':'')} aria-pressed={o.hex===current.hex} title={o.color} onClick={()=>choose(o)}><i style={{backgroundColor:o.hex}}/></button>)}
    {options.length>4&&<Link href={productUrl(product,current)} aria-label="Mais opções">+{options.length-4}</Link>}
  </div>
}
export function ProductPrice({option:o}:{option:Option}) {
  return <div className="store-price">
    {o.promo && <s>{brl(o.regular)}</s>}
    <div><strong>{brl(o.pix)}</strong> <span>no Pix</span></div>
    {o.installments>1?<p>ou {o.installments}× de {brl(Math.round(o.card/o.installments))} {o.interest?'com juros':'sem juros'}</p>:o.pix!==o.card&&<p>{brl(o.card)} no cartão</p>}
    {o.interest>0&&<p>Total de {brl(o.card)} com {o.interest.toLocaleString('pt-BR')}% de juros</p>}
  </div>
}
type QuickAddView = 'choose' | 'added' | 'limit' | null

function combinationLabel(choice: Option, options: Option[]) {
  const unique = !options.some((other) => other !== choice && other.label === choice.label)
  return choice.label && unique ? choice.label : [choice.label, 'Opção ' + (options.indexOf(choice) + 1)].filter(Boolean).join(' · ')
}

function CardImage({ product, option, chosen, choose }: {
  product: Product
  option: Option
  chosen: boolean
  choose: (option: Option) => void
}) {
  const { add, lines, ready } = useCart()
  const titleId = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const picker = useRef<HTMLSelectElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const [view, setView] = useState<QuickAddView>(null)
  const [pendingSku, setPendingSku] = useState('')

  const canBuy = product.options.some((choice) => choice.stock !== 'unavailable')
  const colorIsUnique = chosen && Boolean(option.hex) &&
    product.options.filter((choice) => choice.hex === option.hex).length === 1
  const needsChoice = product.options.length > 1 && (!colorIsUnique || option.stock === 'unavailable')
  const pending = product.options.find((choice) => choice.sku === pendingSku) ?? option
  const photo = option.images[0]
  const preview = pending.images[0]

  useEffect(() => {
    const element = dialog.current
    if (!view || !element) return
    if (!element.open) element.showModal()
    if (view === 'choose') picker.current?.focus()
    else heading.current?.focus()
  }, [view])

  function addOption(choice: Option) {
    if (!ready || choice.stock === 'unavailable') return
    setPendingSku(choice.sku)
    // O carrinho limita cada SKU a 99 unidades.
    if (lines.some((line) => line.productId === product.id && line.sku === choice.sku && line.quantity >= 99)) {
      setView('limit')
      return
    }
    add(lineFor(product, choice))
    if (option.sku !== choice.sku) choose(choice)
    setView('added')
  }

  function openQuickAdd() {
    if (needsChoice) {
      setPendingSku(option.sku)
      setView('choose')
    } else {
      addOption(option)
    }
  }

  const title = view === 'choose' ? 'Escolha uma combinação' :
    view === 'limit' ? 'Limite de unidades atingido' : 'Adicionado ao carrinho'

  return <>
    <div className="card-image">
      <Link href={productUrl(product, option)} className="quick-add-photo-link" tabIndex={-1} aria-hidden="true">
        <CatalogPhoto src={photo} alt={[product.name, option.label].filter(Boolean).join(', ')} sizes="(max-width: 700px) 46vw, (max-width: 1000px) 31vw, 340px" />
        {option.stock==='unavailable'?<span className="card-flag paused">Indisponível</span>:option.promo?<span className="card-flag">−{Math.round(100-(option.price/option.regular*100))}%</span>:option.stock==='order'?<span className="card-flag paused">Sob encomenda</span>:null}
        <span className="card-arrow"><ArrowUpRight size={20}/></span>
      </Link>
      {canBuy ? <button
        type="button"
        ref={trigger}
        className="quick-add-trigger"
        aria-haspopup="dialog"
        title={needsChoice ? 'Escolher opções' : 'Adicionar ao carrinho'}
        aria-label={needsChoice ? `Escolher combinação de ${product.name}` : `Adicionar ${product.name} ao carrinho`}
        onClick={openQuickAdd}
        disabled={!ready}
      >
        <ShoppingBag size={16} aria-hidden="true" /><Plus className="quick-add-plus" size={14} aria-hidden="true" />
        <span>{needsChoice ? 'Escolher' : 'Adicionar'}<span className="quick-add-detail">{needsChoice ? ' opções' : ' ao carrinho'}</span></span>
      </button> : <span className="sr-only">Indisponível</span>}
    </div>

    {canBuy && view && <dialog
      ref={dialog}
      className="store-dialog quick-add-dialog"
      aria-labelledby={titleId}
      onClose={() => {
        setView(null)
        trigger.current?.focus({ preventScroll: true })
      }}
    >
      <div className="quick-add-content">
        <div className="quick-add-heading">
          <h2 id={titleId} ref={heading} tabIndex={-1}>
            {view === 'added' && <Check size={19} aria-hidden="true" />}{title}
          </h2>
          <button type="button" className="quick-add-close" aria-label="Fechar" onClick={() => dialog.current?.close()}><X size={20} aria-hidden="true" /></button>
        </div>
        <div className="quick-add-summary" aria-live="polite" aria-atomic="true">
          <div className="quick-add-preview">
            <CatalogPhoto src={preview} sizes="80px" />
          </div>
          <div>
            <strong className="quick-add-name">{product.name}</strong>
            {product.options.length > 1 && <p className="quick-add-note">{combinationLabel(pending, product.options)}</p>}
            <ProductPrice option={pending} />
            {pending.stock !== 'available' && <p className="quick-add-note">{pending.stock === 'order' ? 'Sob encomenda' : 'Indisponível'}</p>}
          </div>
        </div>
        {view === 'choose' ? <>
          <label className="quick-add-select">
            <span>Combinação</span>
            <select ref={picker} value={pending.sku} onChange={(event) => setPendingSku(event.target.value)}>
              {product.options.map((choice) => <option key={choice.sku} value={choice.sku}>
                {combinationLabel(choice, product.options)}{choice.stock === 'unavailable' ? ' · Indisponível' : choice.stock === 'order' ? ' · Sob encomenda' : ''}
              </option>)}
            </select>
          </label>
          <button type="button" className="primary-link" disabled={!ready || pending.stock === 'unavailable'} onClick={() => addOption(pending)}>
            {pending.stock === 'unavailable' ? 'Combinação indisponível' : 'Adicionar ao carrinho'}
            <ShoppingBag size={17} aria-hidden="true" />
          </button>
        </> : <>
          {view === 'limit' && <p className="quick-add-note">Você já tem 99 unidades desta opção no carrinho.</p>}
          <Link href="/carrinho" className="primary-link">Ver carrinho <ArrowRight size={19} aria-hidden="true" /></Link>
          <button type="button" className="quick-add-continue" onClick={() => dialog.current?.close()}>Continuar escolhendo</button>
        </>}
      </div>
    </dialog>}
  </>
}

export function ProductCard({product}:{product:Product}){
  const [sku,set]=useState('')
  const o=product.options.find(o=>o.sku===sku)??primaryOption(product)
  const href=productUrl(product,o)
  return <article className="product-card">
    <CardImage product={product} option={o} chosen={sku === o.sku} choose={v=>set(v.sku)}/>
    <div className="card-caption">
      <h3><Link href={href}>{product.name}</Link></h3>
      <Swatches product={product} current={o} choose={v=>set(v.sku)}/>
    </div>
    <ProductPrice option={o}/>
  </article>
}
