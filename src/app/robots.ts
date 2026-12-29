import type { MetadataRoute } from 'next'
import { siteUrl, demo } from '@/lib/urls'

export const dynamic='force-dynamic'
export default function robots():MetadataRoute.Robots {
  return demo
    ? {rules:{userAgent:'*',disallow:'/',allow:'/o/'}}
    : {rules:{userAgent:'*',allow:'/',disallow:['/admin','/carrinho','/api/users','/api/quotes']},sitemap:siteUrl()+'/sitemap.xml'}
}
