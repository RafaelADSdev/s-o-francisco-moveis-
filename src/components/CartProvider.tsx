'use client'

import { createContext, useContext, useMemo, useSyncExternalStore, type ReactNode } from 'react'
import type { CartLine } from '@/lib/model'

const STORAGE_KEY = 'sao-francisco:carrinho:v1'
const MAX_QUANTITY = 99
const EMPTY: CartLine[] = []

type Cart = {
  lines: CartLine[]
  ready: boolean
  add: (line: CartLine) => void
  setQuantity: (productId: number, sku: string, quantity: number) => void
  remove: (productId: number, sku: string) => void
  clear: () => void
  replace: (lines: CartLine[]) => void
}

const isLine = (line: CartLine, productId: number, sku: string) =>
  line.productId === productId && line.sku === sku

const isCents = (value: unknown): value is number =>
  Number.isSafeInteger(value) && (value as number) >= 0

/** Aceita qualquer entrada e devolve apenas linhas válidas, sem repetição e só com os campos do contrato. */
function sanitize(input: unknown): CartLine[] {
  if (!Array.isArray(input)) return EMPTY
  const result: CartLine[] = []
  for (const entry of input as Partial<CartLine>[]) {
    if (!entry || typeof entry !== 'object') continue
    const { productId, sku, quantity, pix, card } = entry
    if (!Number.isSafeInteger(productId) || typeof sku !== 'string' || !sku) continue
    if (!Number.isFinite(quantity) || !isCents(pix) || !isCents(card)) continue
    const count = Math.min(MAX_QUANTITY, Math.floor(quantity as number))
    if (count < 1) continue
    const index = result.findIndex((line) => isLine(line, productId as number, sku))
    const previous = index < 0 ? 0 : result[index].quantity
    const line = {
      productId: productId as number,
      sku,
      quantity: Math.min(MAX_QUANTITY, previous + count),
      pix,
      card,
    }
    if (index < 0) result.push(line)
    else result[index] = line
  }
  return result
}

// Estado do navegador. No servidor só a versão vazia (getServerSnapshot) é usada.
let current: CartLine[] = EMPTY
let lastRaw: string | null | undefined
const listeners = new Set<() => void>()

/** Relê o armazenamento quando outra aba o alterou. Sem acesso a ele, o carrinho segue em memória. */
function sync(): CartLine[] {
  let raw: string | null
  try {
    raw = window.localStorage.getItem(STORAGE_KEY)
  } catch {
    return current
  }
  if (raw === lastRaw) return current
  lastRaw = raw
  try {
    current = raw ? sanitize(JSON.parse(raw)) : EMPTY
  } catch {
    current = EMPTY
  }
  return current
}

function commit(next: CartLine[]) {
  current = sanitize(next)
  const raw = JSON.stringify(current)
  try {
    window.localStorage.setItem(STORAGE_KEY, raw)
    lastRaw = raw
  } catch {
    // Armazenamento bloqueado ou cheio: mantém a seleção nesta aba.
  }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  const onChange = () => {
    const before = current
    if (sync() !== before) listener()
  }
  listeners.add(listener)
  window.addEventListener('storage', onChange)
  window.addEventListener('pageshow', onChange)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onChange)
    window.removeEventListener('pageshow', onChange)
  }
}

const getSnapshot = () => (lastRaw === undefined ? sync() : current)
const getServerSnapshot = () => EMPTY
const subscribeNever = () => () => {}

const actions = {
  add(line: CartLine) {
    // sanitize soma quantidades repetidas e fica com o preço visto por último.
    commit([...sync(), line])
  },
  setQuantity(productId: number, sku: string, quantity: number) {
    if (!Number.isFinite(quantity)) return
    commit(sync().map((line) => (isLine(line, productId, sku) ? { ...line, quantity } : line)))
  },
  remove(productId: number, sku: string) {
    commit(sync().filter((line) => !isLine(line, productId, sku)))
  },
  clear() {
    commit(EMPTY)
  },
  replace(lines: CartLine[]) {
    commit(lines)
  },
}

const CartContext = createContext<Cart | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const lines = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  const ready = useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  )
  const value = useMemo(() => ({ lines, ready, ...actions }), [lines, ready])
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): Cart {
  const cart = useContext(CartContext)
  if (!cart) throw new Error('useCart precisa estar dentro de CartProvider')
  return cart
}
