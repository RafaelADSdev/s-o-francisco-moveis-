'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react'
import type { Product } from '@/lib/model'
import { primaryOption, productUrl } from '@/lib/browse'
import { ProductPrice, Swatches } from './ProductCard'

const rotationDelay = 6000

function FeaturePhoto({src, alt, onReady}: {src:string; alt:string; onReady:(url:string) => void}) {
  // Next chama onLoad depois da decodificação. Mantenha a foto anterior
  // opaca por baixo da próxima durante o carregamento e a transição.
  const [loaded, setLoaded] = useState([{src, id:0}])
  const [failed, setFailed] = useState('')
  const pending = loaded[0].src !== src
  const sources = pending ? [{src, id:loaded[0].id + 1}, ...loaded] : loaded

  return sources.map(({src:url, id}, i) => (
    <Image key={id + ':' + url} src={url === failed ? '/sem-foto.svg' : url} alt={i === 0 ? alt : ''} fill
      sizes="(max-width: 760px) 100vw, 62vw"
      preload={id === 0}
      loading={id === 0 ? undefined : 'eager'}
      style={{zIndex:sources.length - i, objectPosition:url.endsWith('/14.jpg') ? 'center 66%' : 'center 55%'}}
      data-layer={i > 0 ? 'back' : pending ? 'pending' : 'front'}
      onLoad={event => {
        if (i === 0 && event.currentTarget.isConnected) {
          onReady(url)
          if (pending) setLoaded(sources.slice(0, 3))
        }
      }}
      onTransitionEnd={event => {
        if (i === 0 && !pending && event.propertyName === 'opacity') setLoaded([sources[0]])
      }}
      onError={event => {
        if (i === 0 && event.currentTarget.isConnected) {
          setFailed(url)
          onReady(url)
          setLoaded([sources[0]])
        }
      }}
    />
  ))
}

export function Hero({products}: {products:Product[]}) {
  const section = useRef<HTMLElement>(null)
  const start = useRef<{x:number; y:number} | null>(null)
  const [index, setIndex] = useState(0)
  const [direction, setDirection] = useState(0)
  const [sku, select] = useState('')
  const [paused, setPaused] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [touching, setTouching] = useState(false)
  const [visible, setVisible] = useState(false)
  const [inView, setInView] = useState(false)
  const [reduced, setReduced] = useState(false)
  const [ready, setReady] = useState('')
  const count = products.length
  const current = index < count ? index : 0
  const p = products[current]
  const o = p && (p.options.find(option => option.sku === sku) ?? primaryOption(p))
  const rotating = count > 1 && visible && inView && !reduced && !paused && !hovered && !focused && !touching
  const photoReady = ready === o?.images[0]

  useEffect(() => {
    const element = section.current
    if (!element || count < 2) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updateMotion = () => setReduced(motion.matches)
    const updateVisibility = () => setVisible(!document.hidden)
    updateMotion()
    updateVisibility()
    motion.addEventListener('change', updateMotion)
    document.addEventListener('visibilitychange', updateVisibility)
    const observer = new IntersectionObserver(([entry]) => setInView(entry.intersectionRatio >= 0.25), {threshold:0.25})
    observer.observe(element)
    return () => {
      observer.disconnect()
      motion.removeEventListener('change', updateMotion)
      document.removeEventListener('visibilitychange', updateVisibility)
    }
  }, [count])

  const slide = useCallback((target:number) => {
    if (count < 2 || target === current) return
    setDirection(target > current ? 1 : -1)
    setIndex((target + count) % count)
    select('')
  }, [count, current])

  useEffect(() => {
    if (!rotating || !photoReady) return
    const timer = window.setTimeout(() => slide(current + 1), rotationDelay)
    return () => window.clearTimeout(timer)
  }, [current, rotating, photoReady, slide])

  if (!p || !o) return null
  const href = productUrl(p, o)
  const size = p.options.some(option => option.size)
  const title = p.options.length > 1 ? (size ? 'Escolher cor e tamanho' : 'Escolher opção') : 'Ver detalhes'
  const rotationLabel = paused ? 'Retomar rotação automática' : 'Pausar rotação automática'

  return <section ref={section} className="feature" aria-label="Móveis em destaque"
    aria-roledescription={count > 1 ? 'carrossel' : undefined}
    data-direction={direction} data-multiple={count > 1 || undefined} data-keyboard={focused || undefined}
    onPointerEnter={event => { if (event.pointerType === 'mouse') setHovered(true) }}
    onPointerLeave={event => { if (event.pointerType === 'mouse') setHovered(false) }}
    onFocus={event => setFocused(event.target.matches(':focus-visible'))}
    onKeyDown={() => setFocused(true)}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false) }}
  >
    <div className="feature-photo" data-loading={!ready || undefined}
      onTouchStart={event => {
        const touch = event.touches[0]
        start.current = event.touches.length === 1 ? {x:touch.clientX, y:touch.clientY} : null
        setTouching(true)
      }}
      onTouchCancel={() => { start.current = null; setTouching(false) }}
      onTouchEnd={event => {
        const origin = start.current
        start.current = null
        setTouching(false)
        if (!origin) return
        const touch = event.changedTouches[0]
        const dx = touch.clientX - origin.x
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(touch.clientY - origin.y) * 1.8) {
          slide(current + (dx < 0 ? 1 : -1))
        }
      }}>
      {count > 1 && !reduced && <button className="feature-rotation" type="button"
        aria-label={rotationLabel} title={rotationLabel} onClick={() => setPaused(value => !value)}>
        {paused ? <Play size={16} fill="currentColor"/> : <Pause size={16} fill="currentColor"/>}
      </button>}
      <Link href={href} tabIndex={-1} aria-hidden="true">
        <FeaturePhoto src={o.images[0]} onReady={setReady} alt={p.name + (o.color ? ' em ' + o.color.toLowerCase() : '')}/>
      </Link>
      {count > 1 && <div className="feature-dots">{products.map((item, i) => (
        <button type="button" key={item.id} onClick={() => slide(i)}
          aria-label={'Ver destaque ' + (i + 1) + ', ' + item.name} aria-pressed={i === current}><span/></button>
      ))}</div>}
    </div>
    <div className="feature-content">
      <div className="feature-copy">
        <div aria-live={rotating ? 'off' : 'polite'} aria-atomic="true">
          <div key={p.id} className="feature-details">
            <div className="kicker">{p.room}<span>/</span>{p.category}</div>
            <div className="feature-name"><h3>{p.name}</h3>
              <Swatches product={p} current={o} choose={option => { select(option.sku); setDirection(0); setPaused(true) }}/>
            </div>
            <div className="feature-option">{o.label || [p.material, p.width ? p.width + ' cm' : ''].filter(Boolean).join(' · ')}</div>
          </div>
          <div key={o.sku} className="feature-price"><ProductPrice option={o}/></div>
        </div>
        <Link href={href} className="primary-link">{o.stock === 'unavailable' ? 'Ver outras opções' : title}<ArrowRight size={20}/></Link>
      </div>
      {count > 1 && <div className="feature-controls">
        <button type="button" onClick={() => slide(current - 1)} aria-label="Destaque anterior"><ArrowLeft size={20}/></button>
        <span>{String(current + 1).padStart(2, '0')} <b>/</b> {String(count).padStart(2, '0')}</span>
        <button type="button" onClick={() => slide(current + 1)} aria-label="Próximo destaque"><ArrowRight size={20}/></button>
      </div>}
    </div>
  </section>
}
