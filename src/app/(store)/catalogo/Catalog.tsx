'use client'

import Link from 'next/link'
import { useSearchParams, useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition, type ReactNode } from 'react'
import { ArrowRight, SlidersHorizontal, Search, X, ChevronDown } from 'lucide-react'
import { ProductCard } from '@/components/ProductCard'
import { SkeletonCards } from '@/components/Skeleton'
import { rooms,type Product } from '@/lib/model'
import { filterProducts } from '@/lib/browse'

export function Catalog({products, categoryLinks}:{products:Product[]; categoryLinks?: ReactNode}) {
  const params=useSearchParams()
  const router=useRouter()
  const dialog=useRef<HTMLDialogElement>(null)
  const [pushing,startTransition]=useTransition()
  const [following,setFollowing]=useState(false)
  const [slow,setSlow]=useState(false)
  const pending=pushing||following
  const loading=pending&&slow
  const go=(href:string,options?:{scroll:boolean})=>startTransition(()=>router.push(href,options))
  // Links para outra busca, daqui ou do cabeçalho: a query muda sem acionar o loading.tsx.
  useEffect(()=>{
    const follow=(e:MouseEvent)=>{
      const a=(e.target as Element).closest?.('a[href]') as HTMLAnchorElement|null
      if(!a||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||(a.target&&a.target!=='_self'))return
      const url=new URL(a.href)
      if(url.origin===location.origin&&url.pathname==='/catalogo')setFollowing(url.search!==location.search)
    }
    const stop=()=>setFollowing(false)
    document.addEventListener('click',follow,true)
    window.addEventListener('popstate',stop)
    return ()=>{document.removeEventListener('click',follow,true);window.removeEventListener('popstate',stop)}
  },[])
  useEffect(()=>setFollowing(false),[params])
  // Espera antes de trocar os resultados; o limite evita esqueleto preso se a navegação falhar.
  useEffect(()=>{
    setSlow(false)
    if(!pending)return
    const show=setTimeout(()=>setSlow(true),350)
    const giveUp=setTimeout(()=>{setSlow(false);setFollowing(false)},20000)
    return ()=>{clearTimeout(show);clearTimeout(giveUp)}
  },[pending])
  const get=(key:string)=>params.get(key)?.slice(0,90)??''
  const filters={q:get('q'),ambiente:get('ambiente'),categoria:get('categoria'),preco:get('preco'),largura:get('largura'),ordem:get('ordem'),ofertas:get('ofertas')==='1',disponivel:get('disponivel')==='1'}
  const categories=[...new Set(products.filter(p=>!filters.ambiente||p.room===filters.ambiente).map(p=>p.category))].sort((a,b)=>a.localeCompare(b,'pt-BR'))
  const items=filterProducts(products, filters)
  const change=(newFields:Record<string,string>)=>{
    const next=new URLSearchParams(params)
    Object.entries(newFields).forEach(([key,v])=>{if(v.trim())next.set(key,v.trim());else next.delete(key)})
    return '/catalogo'+(next.size?'?'+next.toString():'')
  }
  const labels:Record<string,string>={categoria:filters.categoria,preco:filters.preco&&'Até R$ '+filters.preco,largura:filters.largura&&'Até '+filters.largura+' cm',disponivel:filters.disponivel?'Pronta entrega':'',ofertas:filters.ofertas?'Ofertas':''}
  const form=<form className="filter-form" key={params.toString()} onSubmit={e=>{
    e.preventDefault()
    const data=new FormData(e.currentTarget)
    const fields=Object.fromEntries(Object.keys(labels).map(k=>[k,String(data.get(k)??'')]))
    go(change(fields),{scroll:false})
    dialog.current?.close()
  }}>
    <label>Categoria<select name="categoria" defaultValue={filters.categoria}><option value="">Todas as categorias</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
    <div className="price-row">
      <label>Preço até (R$)<input type="number" name="preco" defaultValue={filters.preco} min="1" step="any" inputMode="decimal" placeholder="Ex. 2000"/></label>
      <label>Largura até (cm)<input type="number" name="largura" defaultValue={filters.largura} min="1" step="any" inputMode="decimal" placeholder="Ex. 180"/></label>
    </div>
    <label className="check"><input type="checkbox" name="ofertas" value="1" defaultChecked={filters.ofertas}/> Somente ofertas</label>
    <label className="check"><input type="checkbox" name="disponivel" value="1" defaultChecked={filters.disponivel}/> Pronta entrega</label>
    <button className="primary-link" type="submit">Aplicar filtros<ArrowRight size={19}/></button>
    <Link href="/catalogo" onClick={()=>dialog.current?.close()}>Limpar tudo</Link>
  </form>
  return <div className="container catalog">
    <div className="catalog-heading">
      <div><p className="kicker">Catálogo</p><h1>{filters.q?'Resultados para “'+filters.q+'”':filters.ambiente|| (filters.ofertas?'Ofertas':'Todos os móveis')}</h1></div>
      <form className="search-field" key={filters.q} role="search" onSubmit={e=>{e.preventDefault();go(change({q:String(new FormData(e.currentTarget).get('q')??'')}))}}>
        <Search size={19}/><input type="search" name="q" defaultValue={filters.q} maxLength={90} placeholder="O que você procura?" aria-label="Buscar no catálogo"/>
        <button type="submit" aria-label="Pesquisar"><ArrowRight size={20}/></button>
      </form>
    </div>
    {categoryLinks}
    <nav className="filter-rooms" aria-label="Filtrar por ambiente">
      {['',...rooms].map(r=><Link key={r} href={change({ambiente:r,categoria:''})} data-active={r===filters.ambiente} scroll={false}>{r||'Todos'}</Link>)}
    </nav>
    <div className="result-bar">
      <button type="button" className="filter-btn" onClick={()=>dialog.current?.showModal()}><SlidersHorizontal size={17}/>Filtros</button>
      <p role="status">{loading?'Atualizando…':items.length+(items.length===1?' móvel':' móveis')}</p>
      <label className="order-select"><span className="sr-only">Ordenar por</span>
        <select value={filters.ordem} onChange={e=>go(change({ordem:e.target.value}),{scroll:false})}>
          <option value="">Destaques</option><option value="menor">Menor preço</option><option value="maior">Maior preço</option><option value="nome">Nome (A–Z)</option>
        </select><ChevronDown size={16}/>
      </label>
    </div>
    <div className="filter-chips">{Object.entries({...labels,q:filters.q}).map(([key,caption])=>caption&&<Link scroll={false} href={change({[key]:''})} key={key} aria-label={'Remover filtro '+caption}>{caption}<X size={14}/></Link>)}</div>
    <dialog ref={dialog} className="store-dialog filters" onClick={e=>{if(e.target===dialog.current)dialog.current?.close()}} aria-label="Filtros">
      <div className="dialog-interior"><div className="dialog-head"><strong>Filtros</strong><button className="header-icon" onClick={()=>dialog.current?.close()} aria-label="Fechar"><X/></button></div>{form}</div>
    </dialog>
    <div aria-busy={loading}>
      {loading?<div className="product-grid" aria-hidden="true"><SkeletonCards count={8}/></div>:
      items.length?<div className="product-grid" key={params.toString()}>{items.map(p=><ProductCard key={p.id} product={p}/>)}</div>:<div className="store-empty"><h2>Nenhum móvel encontrado</h2><p>Tente outro termo ou remova um filtro para ampliar a busca.</p><Link href="/catalogo" className="primary-link">Ver todos os móveis <ArrowRight size={20}/></Link></div>}
    </div>
  </div>
}
