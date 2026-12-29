'use client'

import { LayoutGrid } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useConfig } from '@payloadcms/ui'

export function AdminNavigation() {
  const { config } = useConfig()
  const route = config.routes.admin
  const pathname = usePathname()
  const atHome = pathname === route || pathname === route + '/'
  return (
    <div className="sf-admin-nav">
      <Link href={route} className="sf-admin-nav__brand" prefetch={false}>
        <img src="/identidade/assinatura-branca.svg" alt="São Francisco Móveis" width="174" height="59" />
      </Link>
      <Link href={route} className="sf-admin-nav__home" aria-current={atHome ? 'page' : undefined} prefetch={false}>
        <LayoutGrid size={17} aria-hidden="true" /> Central da loja
      </Link>
    </div>
  )
}
