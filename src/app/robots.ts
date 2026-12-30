import type { MetadataRoute } from 'next'
import { siteUrl, demo } from '@/lib/urls'
import { catalogFacetKeys } from '@/lib/seo'

export const dynamic='force-dynamic'
export default function robots():MetadataRoute.Robots {
  return demo
    ? { rules: { userAgent: '*', disallow: '/', allow: '/o/' } }
    : {
        rules: {
          userAgent: '*',
          allow: ['/', '/api/media/file/'],
          disallow: [
            '/admin', '/api/', '/integracoes/',
            ...catalogFacetKeys.flatMap(key => [`/catalogo?${key}=`, `/catalogo?*&${key}=`]),
          ],
        },
        sitemap: siteUrl() + '/sitemap.xml',
      }
}
