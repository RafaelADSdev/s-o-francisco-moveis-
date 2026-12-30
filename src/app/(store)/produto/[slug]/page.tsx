import { cache } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ProductCard } from '@/components/ProductCard'
import { JsonLd } from '@/components/JsonLd'
import { getProducts, getSettings } from '@/lib/catalog'
import type { Product } from '@/lib/model'
import { demo } from '@/lib/urls'
import { breadcrumbSchema, imageAlt, isProductPhoto, pageMetadata, productCopy, productPath, productSchema } from '@/lib/seo'
import { categoryFor, categoryPath } from '@/lib/seo-categories'
import { ProductView } from './ProductView'
import styles from './product.module.css'

export const dynamic = 'force-dynamic'

type Props = {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ sku?: string | string[] }>
}

const loadProducts = cache(getProducts)

function pickOption(product: Product, sku?: string | string[]) {
  return (
    product.options.find((o) => o.sku === sku) ??
    product.options.find((o) => o.stock !== 'unavailable') ??
    product.options[0]
  )
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ slug }, { sku }] = await Promise.all([params, searchParams])
  const product = (await loadProducts()).find((p) => p.slug === slug)
  if (!product) return { title: 'Móvel não encontrado' }

  const option = pickOption(product, sku)
  const { title, description } = productCopy(product)
  const image = option.images.find(isProductPhoto)
  return pageMetadata(title, description, productPath(product), image ? { url: image, alt: imageAlt(product, option) } : undefined)
}

export default async function ProductPage({ params, searchParams }: Props) {
  const [{ slug }, { sku }] = await Promise.all([params, searchParams])
  const [products, { whatsapp }] = await Promise.all([loadProducts(), getSettings()])
  const product = products.find((p) => p.slug === slug)
  if (!product) notFound()

  // Mesma categoria primeiro, depois o restante do ambiente.
  const related = products
    .filter((p) => p.id !== product.id && (p.room === product.room || p.category === product.category))
    .sort((a, b) => Number(b.category === product.category) - Number(a.category === product.category))
    .slice(0, 4)

  const category = categoryFor(product)
  const selected = pickOption(product, sku)
  const trail = [
    { name: 'Início', path: '/' },
    { name: 'Catálogo', path: '/catalogo' },
    ...(category ? [{ name: category.name, path: categoryPath(category) }] : []),
    { name: product.name, path: productPath(product) },
  ]

  return (
    <div className={`container ${styles.page}`}>
      {!demo && <>
        <JsonLd data={breadcrumbSchema(trail)} />
        {selected === pickOption(product) && <JsonLd data={productSchema(product, selected)} />}
      </>}
      <nav aria-label="Trilha de navegação" className={styles.crumbs}>
        <ol>
          {trail.slice(0, -1).map(crumb => <li key={crumb.path}><Link href={crumb.path}>{crumb.name}</Link></li>)}
          <li aria-current="page">{product.name}</li>
        </ol>
      </nav>

      <ProductView key={product.id} product={product} initialSku={selected.sku} whatsapp={whatsapp} />

      {related.length > 0 && (
        <section className={styles.related} aria-labelledby="relacionados">
          <h2 id="relacionados">Combina com este ambiente</h2>
          <div className={styles.relatedGrid}>
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}
    </div>
  )
}
