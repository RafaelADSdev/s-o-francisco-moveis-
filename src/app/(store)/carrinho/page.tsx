import type { Metadata } from 'next'
import { getProducts } from '@/lib/catalog'
import { CartView } from './CartView'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Seu carrinho',
  description: 'Revise os móveis escolhidos e leve o orçamento para o WhatsApp.',
  robots: { index: false },
}

export default async function CartPage() {
  return <CartView products={await getProducts()} />
}
