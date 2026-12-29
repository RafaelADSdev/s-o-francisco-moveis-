import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowUpRight, MapPin } from 'lucide-react'
import { CartProvider } from '@/components/CartProvider'
import { Header } from '@/components/Header'
import { Brand, InstagramIcon } from '@/components/Brand'
import { address, directions, instagram, brand, storeDescription } from '@/lib/loja'
import { siteUrl, demo } from '@/lib/urls'
import '@/styles/base.css'
import '@/styles/store.css'
import '@/styles/responsive.css'
import '@/styles/skeleton.css'
import '@/styles/interactions.css'
import '@/styles/quick-add.css'
import '@/styles/hero.css'
import '@/styles/store-map.css'

export const dynamic='force-dynamic'
export function generateMetadata():Metadata { return {
  metadataBase:new URL(siteUrl()), title:{default:brand+' | Móveis em Olinda',template:'%s | '+brand},
  description:storeDescription, icons:{icon:'/identidade/simbolo.svg'},
  ...(demo?{robots:{index:false,follow:false}}:{}),
} }

export default function StoreLayout({children}:{children:React.ReactNode}){
  return <html lang="pt-BR"><body>
    <CartProvider>
      <Header/>
      <main id="conteudo">{children}</main>
      <footer className="store-footer">
        <div className="container footer-columns">
          <div><Link href="/" aria-label="São Francisco Móveis, início"><Brand inverse/></Link>
            <p>Há mais de 20 anos no mercado.</p>
          </div>
          <div className="footer-links"><strong>Visite a loja</strong><a href={directions} target="_blank" rel="noreferrer"><MapPin size={17}/>{address}<ArrowUpRight size={16}/></a>
            <a href={instagram} target="_blank" rel="noreferrer"><InstagramIcon/>@sao_francisco_moveis<ArrowUpRight size={16}/></a>
          </div>
          <nav className="footer-links" aria-label="Rodapé">
            <Link href="/catalogo">Catálogo completo</Link><Link href="/carrinho">Meu carrinho</Link>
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
