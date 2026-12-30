import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowUpRight, MapPin, MessageCircle } from 'lucide-react'
import { CartProvider } from '@/components/CartProvider'
import { Header } from '@/components/Header'
import { Brand, InstagramIcon } from '@/components/Brand'
import { address, directions, instagram, brand, storeDescription, displayPhone, whatsappLink } from '@/lib/loja'
import { getSettings } from '@/lib/catalog'
import { siteUrl, demo } from '@/lib/urls'
import '@/styles/base.css'
import '@/styles/store.css'
import '@/styles/responsive.css'
import '@/styles/skeleton.css'
import '@/styles/interactions.css'
import '@/styles/quick-add.css'
import '@/styles/hero.css'
import '@/styles/store-map.css'
import '@/styles/seo.css'

export const dynamic='force-dynamic'
export function generateMetadata(): Metadata {
  const verification = process.env.GOOGLE_SITE_VERIFICATION?.trim()
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: brand + ' | Móveis em Olinda', template: '%s | ' + brand },
    description: storeDescription,
    icons: { icon: '/identidade/simbolo.svg' },
    ...(verification ? { verification: { google: verification } } : {}),
    ...(demo ? { robots: { index: false, follow: false } } : {}),
  }
}

export default async function StoreLayout({children}:{children:React.ReactNode}){
  const { whatsapp } = await getSettings()
  return <html lang="pt-BR"><body>
    <CartProvider>
      <Header/>
      <main id="conteudo">{children}</main>
      <footer className="store-footer">
        <div className="container footer-columns">
          <div><Link href="/" aria-label="São Francisco Móveis, início"><Brand inverse/></Link>
            <p>Há mais de 20 anos no mercado.</p>
          </div>
          <div className="footer-links"><strong>{brand}</strong><address><a href={directions} target="_blank" rel="noreferrer"><MapPin size={17} aria-hidden="true"/>{address}<ArrowUpRight size={16} aria-hidden="true"/></a></address>
            <a href={whatsappLink(whatsapp)}><MessageCircle size={17} aria-hidden="true"/> WhatsApp {displayPhone(whatsapp)}</a>
            <a href={instagram} target="_blank" rel="noreferrer"><InstagramIcon/>@sao_francisco_moveis<ArrowUpRight size={16}/></a>
          </div>
          <nav className="footer-links" aria-label="Rodapé">
            <Link href="/catalogo">Catálogo completo</Link><Link href="/carrinho">Meu carrinho</Link>
            <Link href="/loja">Loja e entrega em Recife e Olinda</Link>
            <Link href="/privacidade">Privacidade</Link>
          </nav>
        </div>
        <div className="container footer-end"><span>© {new Date().getFullYear()} {brand}</span>
          {demo&&<span>Catálogo demonstrativo. Fotos, preços e condições ilustrativos.</span>}
          <a href="/admin">Acesso da equipe</a>
        </div>
      </footer>
    </CartProvider>
  </body></html>
}
