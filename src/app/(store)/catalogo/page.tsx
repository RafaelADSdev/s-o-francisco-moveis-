import type { Metadata } from 'next'
import { CategoryLinks } from '@/components/CategoryLinks'
import { getProducts } from '@/lib/catalog'
import { catalogFacetKeys, catalogTitle, pageMetadata } from '@/lib/seo'
import { activeCategories } from '@/lib/seo-categories'
import { demo } from '@/lib/urls'
import { Catalog } from './Catalog'

const catalogDescription = 'Compare preços, medidas e acabamentos dos móveis da São Francisco Móveis. Filtre por ambiente e consulte entrega para Recife ou Olinda.'

export async function generateMetadata({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}): Promise<Metadata> {
  const params = await searchParams
  const metadata = pageMetadata(catalogTitle, catalogDescription, '/catalogo')
  return catalogFacetKeys.some(key => Boolean(params[key]))
    ? { ...metadata, robots: { index: false, follow: !demo } }
    : metadata
}

export default async function CatalogPage() {
  const products = await getProducts()
  return <Catalog products={products} categoryLinks={<CategoryLinks categories={activeCategories(products)} />} />
}
