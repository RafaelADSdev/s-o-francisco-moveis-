import { cache } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ProductCard } from '@/components/ProductCard'
import { getProducts } from '@/lib/catalog'
import { brl, type Product } from '@/lib/model'
import { siteUrl } from '@/lib/urls'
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
  const base = siteUrl()
  const path = `${base}/produto/${encodeURIComponent(product.slug)}`
  const url = option.sku === sku ? `${path}?sku=${encodeURIComponent(option.sku)}` : path
  const title = product.name
  const description = `${brl(option.pix)} à vista. ${product.description}`.slice(0, 160)
  const image = option.images[0]

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url,
      type: 'website',
      locale: 'pt_BR',
      images: image ? [{ url: new URL(image, `${base}/`).href, alt: product.name }] : [],
    },
  }
}

export default async function ProductPage({ params, searchParams }: Props) {
  const [{ slug }, { sku }] = await Promise.all([params, searchParams])
  const products = await loadProducts()
  const product = products.find((p) => p.slug === slug)
  if (!product) notFound()

  // Mesma categoria primeiro, depois o restante do ambiente.
  const related = products
    .filter((p) => p.id !== product.id && (p.room === product.room || p.category === product.category))
    .sort((a, b) => Number(b.category === product.category) - Number(a.category === product.category))
    .slice(0, 4)

  return (
    <div className={`container ${styles.page}`}>
      <nav aria-label="Trilha de navegação" className={styles.crumbs}>
        <ol>
          <li><Link href="/">Início</Link></li>
          <li><Link href="/catalogo">Catálogo</Link></li>
          <li><Link href={`/catalogo?ambiente=${encodeURIComponent(product.room)}`}>{product.room}</Link></li>
          <li aria-current="page">{product.name}</li>
        </ol>
      </nav>

      <ProductView key={product.id} product={product} initialSku={pickOption(product, sku).sku} />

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
