import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import '@/styles/base.css'

export const metadata: Metadata = {
  referrer: 'no-referrer',
  robots: { index: false, follow: false, noarchive: true },
}

export default function ShareLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  )
}
