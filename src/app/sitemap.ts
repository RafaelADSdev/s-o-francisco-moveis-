import type { MetadataRoute } from 'next'
import { getProducts } from '@/lib/catalog'
import { siteUrl, demo } from '@/lib/urls'

export const dynamic='force-dynamic'
export default async function sitemap():Promise<MetadataRoute.Sitemap> {
  if(demo) return []
  return ['','/catalogo',...(await getProducts()).map(p=>'/produto/'+encodeURIComponent(p.slug))].map(path=>({url:siteUrl()+path}))
}
