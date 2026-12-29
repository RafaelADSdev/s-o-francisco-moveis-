import { CatalogPhoto } from '@/components/CatalogPhoto'
import Link from 'next/link'
import { ArrowRight, ArrowUpRight, MapPin } from 'lucide-react'
import { InstagramIcon } from '@/components/Brand'
import { Hero } from '@/components/Hero'
import { ProductCard } from '@/components/ProductCard'
import { StoreMap } from '@/components/StoreMap'
import { getProducts } from '@/lib/catalog'
import { rooms } from '@/lib/model'
import { primaryOption } from '@/lib/browse'
import { address, brand, directions, instagram, storeDescription } from '@/lib/loja'
import { demo,siteUrl } from '@/lib/urls'

export async function generateMetadata(){
 const [first] = await getProducts()
 return {alternates:{canonical:'/'},openGraph:{title:brand,description:storeDescription,url:siteUrl(),type:'website' as const,images:first?[primaryOption(first).images[0]]:[]}}
}

export default async function Home(){
  const all=await getProducts()
  const available=all.filter(p=>p.options.some(o=>o.stock!=='unavailable'))
  const featured=available.filter(p=>p.featured)
  const spotlights=(featured.length?featured:available).slice(0,3)
  const collection=available.filter(p=>!spotlights.includes(p))
  const highlights=[...collection.filter(p=>p.featured),...collection.filter(p=>!p.featured)].slice(0,4)
  const offers=available.filter(p=>p.options.some(o=>o.promo)&&!highlights.includes(p)&&!spotlights.includes(p)).slice(0,4)
  const schema={'@context':'https://schema.org','@type':'FurnitureStore',name:brand,url:siteUrl(),sameAs:[instagram],logo:siteUrl()+'/identidade/assinatura-azul.svg',address:{'@type':'PostalAddress',streetAddress:'Rua Francisco Gomes, 283',postalCode:'53210-230',addressLocality:'Olinda',addressRegion:'PE',addressCountry:'BR'}}
  return <>
    {!demo&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replaceAll('<','\\u003c')}}/>}
    {spotlights.length ? <Hero products={spotlights}/> : <div className="container store-empty"><h1>São Francisco Móveis</h1><p>Novos móveis em breve. Conheça a nossa loja em Olinda.</p><a href={directions} className="primary-link">Ver rota <ArrowRight/></a></div>}
    {demo&&<div className="demo-note">Demonstração · Fotos, preços e condições ilustrativos</div>}
    {highlights.length>0&&<section className="container home-section">
      <div className="section-title"><h2>Seleção da loja</h2><Link href="/catalogo">Ver catálogo <ArrowRight size={18}/></Link></div>
      <div className="product-grid">{highlights.map(p=><ProductCard key={p.id} product={p}/>)}</div>
    </section>}
    {available.length>0&&<section className="container home-section">
      <div className="section-title"><h2>Por ambiente</h2></div>
      <div className="rooms-grid">{rooms.map(room=>{
        const list=available.filter(p=>p.room===room)
        const p=list[room==='Sala de estar'?2:0]??list[0]
        return p?<Link className="room-link" href={'/catalogo?ambiente='+encodeURIComponent(room)} key={room}>
          <CatalogPhoto src={primaryOption(p).images[0]} sizes="(max-width: 700px) 45vw, 280px"/>
          <span>{room}<ArrowUpRight size={18}/></span>
        </Link>:null
      })}</div>
    </section>}
    {offers.length>0&&<section className="container home-section">
      <div className="section-title"><h2>Em oferta</h2><Link href="/catalogo?ofertas=1">Ver ofertas <ArrowRight size={18}/></Link></div>
      <div className="product-grid">{offers.map(p=><ProductCard key={p.id} product={p}/>)}</div>
    </section>}
    <section id="loja" className="about-store">
      <div className="container store-visit">
        <div className="store-visit-info">
          <span className="kicker">São Francisco Móveis <span>/</span> Olinda, PE</span>
          <h2>Há mais de 20 anos<br/>no mercado.</h2>
          <div className="about-location store-visit-details">
            <h3>Venha conhecer nossa loja</h3>
            <address className="store-visit-address">{address}</address>
            <div className="store-visit-links">
              <a href={directions} target="_blank" rel="noopener noreferrer" className="store-visit-link">
                <MapPin size={18} aria-hidden="true"/><span>Como chegar</span><ArrowUpRight size={16} aria-hidden="true"/>
              </a>
              <a href={instagram} target="_blank" rel="noopener noreferrer" className="store-visit-link">
                <InstagramIcon/><span>@sao_francisco_moveis</span><ArrowUpRight size={16} aria-hidden="true"/>
              </a>
            </div>
          </div>
        </div>
        <StoreMap/>
      </div>
    </section>
  </>
}
