import type { ReactNode } from 'react'
import type { ServerFunctionClient } from 'payload'
import config from '@payload-config'
import { handleServerFunctions, RootLayout } from '@payloadcms/next/layouts'
import '@payloadcms/next/css'
import './admin.css'
import './admin-login.css'
import './dashboard.css'
import './price-preview.css'
import './product-editor.css'
import './quote-admin.css'
import './settings-admin.css'
import { importMap } from './admin/importMap'

export const dynamic = 'force-dynamic'

const serverFunction: ServerFunctionClient = async (args) => {
  'use server'
  return handleServerFunctions({ ...args, config, importMap })
}

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <RootLayout
      config={config}
      importMap={importMap}
      serverFunction={serverFunction}
      htmlProps={{ lang: 'pt-BR' }}
    >
      {children}
    </RootLayout>
  )
}
