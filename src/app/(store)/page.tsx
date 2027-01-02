import { CatalogPhoto } from '@/components/CatalogPhoto'
import Link from 'next/link'
import { ArrowRight, ArrowUpRight, MapPin } from 'lucide-react'
import { InstagramIcon } from '@/components/Brand'
import { Hero } from '@/components/Hero'
import { ProductCard } from '@/components/ProductCard'
import { StoreMap } from '@/components/StoreMap'
import { CategoryLinks } from '@/components/CategoryLinks'
import { JsonLd } from '@/components/JsonLd'
import { getProducts, getSettings } from '@/lib/catalog'
import { rooms } from '@/lib/model'
import { primaryOption } from '@/lib/browse'
import { address, brand, deliveryRegion, directions, instagram, storeDescription } from '@/lib/loja'
import { demo } from '@/lib/urls'
import { activeCategories } from '@/lib/seo-categories'
import { homeHeading, homeTitle, imageAlt, isProductPhoto, pageMetadata, storeSchema } from '@/lib/seo'

export async function generateMetadata() {
  const products = await getProducts()
  const first = products.find(product => product.featured && isProductPhoto(primaryOption(product).images[0]))
    ?? products.find(product => isProductPhoto(primaryOption(product).images[0]))
  const option = first && primaryOption(first)
  return pageMetadata(homeTitle, storeDescription, '/', first && option
    ? { url: option.images[0], alt: imageAlt(first, option) }
    : undefined)
}

export default async function Home(){
  const [all, { whatsapp }] = await Promise.all([getProducts(), getSettings()])
  const available=all.filter(p=>p.options.some(o=>o.stock!=='unavailable'))
  const categories = activeCategories(all)
  const featured=available.filter(p=>p.featured)
  const spotlights=(featured.length?featured:available).slice(0,3)
  const collection=available.filter(p=>!spotlights.includes(p))
  const highlights=[...collection.filter(p=>p.featured),...collection.filter(p=>!p.featured)].slice(0,4)
  const offers=available.filter(p=>p.options.some(o=>o.promo)&&!highlights.includes(p)&&!spotlights.includes(p)).slice(0,4)
  return <>
    {!demo && <JsonLd data={storeSchema(whatsapp)} />}
    <header className="container seo-home-intro">
      <div>
        <p className="kicker">{brand}</p>
        <h1>{homeHeading}</h1>
        <p>Encontre sofás, mesas, camas e guarda-roupas. Entregamos em toda a {deliveryRegion}. Consulte o frete para seu CEP.</p>
      </div>
      <div className="seo-home-actions">
        <Link className="primary-link" href="/catalogo">Ver móveis e preços <ArrowRight size={18} aria-hidden="true" /></Link>
        <Link href="/loja">Visitar a loja em Olinda <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </div>
    </header>
    {spotlights.length
      ? <div><h2 className="sr-only">Móveis em destaque</h2><Hero products={spotlights}/></div>
      : <div className="container store-empty"><h2>Novos móveis em breve</h2><p>Conheça a nossa loja em Olinda.</p><a href={directions} className="primary-link">Ver rota <ArrowRight/></a></div>}
    {demo&&<div className="demo-note">Demonstração · Fotos, preços e condições ilustrativos</div>}
    {categories.length > 0 && <section className="container seo-home-categories" aria-labelledby="seo-home-categorias">
      <h2 id="seo-home-categorias">Encontre por categoria</h2>
      <CategoryLinks categories={categories} />
    </section>}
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
              <Link href="/loja" className="store-visit-link">Entrega, montagem e formas de pagamento<ArrowRight size={16} aria-hidden="true" /></Link>
            </div>
          </div>
        </div>
        <StoreMap/>
      </div>
    </section>
  </>
}
