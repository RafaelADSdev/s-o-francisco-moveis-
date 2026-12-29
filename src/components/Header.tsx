'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { ArrowRight, Menu, Search, ShoppingBag, X, MapPin } from 'lucide-react'
import { rooms } from '@/lib/model'
import { address, directions, instagram } from '@/lib/loja'
import { Brand, InstagramIcon } from './Brand'
import { useCart } from './CartProvider'

export function Header() {
  const pathname=usePathname()
  const params=useSearchParams()
  const [panel,setPanel]=useState<'menu'|'search'>('menu')
  const dialog=useRef<HTMLDialogElement>(null)
  const field=useRef<HTMLInputElement>(null)
  const {lines}=useCart()
  const count=lines.reduce((n,l)=>n+l.quantity,0)
  const current=params.get('ambiente')
  const offers=params.get('ofertas')==='1'
  const navLinks = rooms.map((name,i)=><Link key={name} data-active={current===name || (i===0 && pathname==='/') || undefined} href={'/catalogo?ambiente='+encodeURIComponent(name)}><span className="wide-label">{name}</span><span className="short-label">{['Sala','Quarto','Jantar','Cozinha','Escritório'][i]}</span></Link>)
  const close=()=>dialog.current?.close()
  const open=(p: typeof panel)=>{
    setPanel(p)
    dialog.current?.showModal()
    if(p==='search') requestAnimationFrame(()=>field.current?.focus())
  }
  useEffect(()=>{ close() },[pathname,params])
  return <>
    <a className="skip-to" href="#conteudo">Pular para o conteúdo</a>
    <header className="store-header">
      <div className="container store-bar">
        <button className="header-icon hamb" aria-label="Abrir menu" onClick={()=>open('menu')}><Menu/></button>
        <Link href="/" aria-label="São Francisco Móveis, página inicial" className="home-brand"><Brand/></Link>
        <nav className="header-nav" aria-label="Ambientes">
          <Link className="nav-all" data-active={pathname==='/catalogo'&&!current&&!offers||undefined} href="/catalogo">Catálogo</Link>
          {navLinks}
          <Link data-active={offers||undefined} href="/catalogo?ofertas=1">Ofertas</Link>
        </nav>
        <div className="bar-actions">
          <button className="header-icon" aria-label="Buscar móveis" onClick={()=>open('search')}><Search/></button>
          <Link className="header-icon cart-link" href="/carrinho" aria-label={'Carrinho, '+count+' '+(count===1?'item':'itens')}><ShoppingBag/>{count>0&&<b key={count}>{count>99?'99+':count}</b>}</Link>
        </div>
      </div>
    </header>
    <dialog ref={dialog} className={'store-dialog '+panel} aria-label={panel==='search'?'Buscar móveis':'Menu de navegação'} onClick={e=>{if(e.target===dialog.current)close()}}>
      <div className="dialog-interior">
        <div className="dialog-head">
          <strong>{panel==='search'?'Encontre um móvel':'Menu'}</strong>
          <button onClick={close} className="header-icon" aria-label="Fechar"><X/></button>
        </div>
        {panel==='menu'?<>
          <nav onClick={close} aria-label="Menu principal">
            <Link href="/">Início</Link>
            <Link href="/catalogo">Todos os móveis</Link>
            {navLinks}<Link href="/catalogo?ofertas=1">Ofertas</Link>
            <Link href="/#loja">Nossa loja</Link>
          </nav>
          <div className="drawer-contact">
            <a href={directions} target="_blank" rel="noreferrer"><MapPin size={18}/>{address}</a>
            <a href={instagram} target="_blank" rel="noreferrer"><InstagramIcon/>@sao_francisco_moveis</a>
          </div>
        </>:<>
          <form className="search-field" role="search" action="/catalogo">
            <Search size={21}/>
            <input ref={field} type="search" name="q" defaultValue={params.get('q')||''} aria-label="Nome, material ou ambiente" placeholder="Sofá, mesa, armário…" maxLength={90}/>
            <button type="submit" aria-label="Pesquisar"><ArrowRight/></button>
          </form>
          <p className="kicker">Por ambiente</p>
          <nav className="suggestions" onClick={close}>{navLinks}</nav>
        </>}
      </div>
    </dialog>
  </>
}

