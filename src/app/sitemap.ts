import type { MetadataRoute } from 'next'
import { getProducts } from '@/lib/catalog'
import { activeCategories, categoryPath } from '@/lib/seo-categories'
import { isProductPhoto, productPath } from '@/lib/seo'
import { siteUrl, demo } from '@/lib/urls'

export const dynamic='force-dynamic'
export default async function sitemap():Promise<MetadataRoute.Sitemap> {
  if (demo) return []
  const base = siteUrl()
  const products = await getProducts()
  const pages = ['/', '/catalogo', '/loja', ...activeCategories(products).map(categoryPath)]
  return [
    ...pages.map(path => ({ url: base + path })),
    ...products.map(product => {
      const images = [...new Set(product.options.flatMap(option => option.images).filter(isProductPhoto))]
      return {
        url: base + productPath(product),
        ...(images.length ? { images: images.map(src => new URL(src, base).href) } : {}),
      }
    }),
  ]
}
