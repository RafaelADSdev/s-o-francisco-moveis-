import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ProductCard } from '@/components/ProductCard'
import { JsonLd } from '@/components/JsonLd'
import { CategoryLinks } from '@/components/CategoryLinks'
import { getProducts, getSettings } from '@/lib/catalog'
import { whatsappLink } from '@/lib/loja'
import { activeCategories, categoryFor, categoryPath, seoCategories } from '@/lib/seo-categories'
import { breadcrumbSchema, pageMetadata } from '@/lib/seo'
import { demo } from '@/lib/urls'

type Props = { params: Promise<{ slug: string }> }

async function load({ params }: Props) {
  const { slug } = await params
  const category = seoCategories.find(entry => entry.slug === slug)
  if (!category) notFound()
  const all = await getProducts()
  const products = all.filter(product => categoryFor(product) === category)
  if (!products.length) notFound()
  return { category, products, all }
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { category } = await load(props)
  return pageMetadata(category.title, category.description, categoryPath(category))
}

export default async function CategoryPage(props: Props) {
  const { category, products, all } = await load(props)
  const { whatsapp } = await getSettings()
  const trail = [{ name: 'Início', path: '/' }, { name: 'Catálogo', path: '/catalogo' }, { name: category.name, path: categoryPath(category) }]
  return (
    <div className="container seo-page">
      {!demo && <JsonLd data={breadcrumbSchema(trail)} />}
      <nav className="seo-crumbs" aria-label="Trilha de navegação"><Link href="/">Início</Link><Link href="/catalogo">Catálogo</Link><span aria-current="page">{category.name}</span></nav>
      <header className="seo-page__header">
        <h1>{category.name} em Olinda</h1>
        <p>{category.intro}</p>
      </header>
      <section aria-labelledby="category-modelos">
        <h2 id="category-modelos">Modelos no catálogo</h2>
        <div className="product-grid">{products.map(product => <ProductCard key={product.id} product={product} />)}</div>
      </section>
      <section className="seo-help" aria-labelledby="category-ajuda">
        <h2 id="category-ajuda">Antes de escolher</h2>
        <p>{category.tip}</p>
        <a href={whatsappLink(whatsapp, 'Olá! Estou vendo ' + category.name.toLowerCase() + ' no site e gostaria de consultar disponibilidade e entrega para meu bairro.')}>
          Consultar disponibilidade e entrega pelo WhatsApp
        </a>
        <Link href="/loja">Ver endereço e informações de entrega</Link>
      </section>
      <CategoryLinks categories={activeCategories(all).filter(entry => entry !== category)} />
    </div>
  )
}
