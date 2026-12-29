import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { storeWhatsapp } from '@/lib/loja'
import { brl, lineFor, type Contact, type Product, type QuoteItem } from '@/lib/model'
import { recallCheckout, whatsappUrl } from '@/app/(store)/carrinho/checkout'
import { createQuote, isShareable, quoteRequestSchema, shareTokenPattern, type StoredQuote } from '@/lib/quote-create'
import { installmentLabel, isPublicUrl, message, summarize, type PublicQuote } from '@/lib/quote'

const chair: Product = {
  id: 1,
  name: 'Cadeira estofada',
  slug: 'cadeira-estofada',
  description: '',
  room: 'Sala de jantar',
  category: 'Cadeiras',
  material: 'Madeira',
  width: 58,
  height: 89,
  depth: 56,
  featured: false,
  shipping: { mode: 'fixed', amount: 5000 },
  assembly: { mode: 'free', amount: 0 },
  options: [{
    sku: 'CAD-BEGE', label: 'Bege', color: 'Bege', hex: '', size: '', fabric: '', material: '', stock: 'order',
    images: ['/api/media/file/cadeira.jpg'], regular: 33_000, price: 30_000,
    promo: true, pix: 28_500, installments: 3, interest: 10, card: 33_000,
  }],
}

const item: QuoteItem = {
  productId: chair.id, slug: chair.slug, sku: chair.options[0].sku, name: chair.name,
  label: 'Bege', image: '/api/media/file/cadeira.jpg', quantity: 4, pix: 28_500, card: 33_000,
  installments: 3, interest: 10, shipping: chair.shipping, assembly: chair.assembly,
}
const free = { mode: 'free', amount: 0 } as const
const consult = { mode: 'consult', amount: 0 } as const

test('preserva centavos, quantidade, subtotal por pagamento e condições separadas', () => {
  const extra = { ...item, quantity: 1, shipping: free, assembly: { mode: 'fixed', amount: 2000 } as const }
  const quote = summarize([item, extra], 'delivery')

  assert.equal(quote.pixTotal, 142_500)
  assert.equal(quote.cardTotal, 165_000)
  assert.equal(quote.shippingLabel, `Frete: ${brl(5000)}`)
  assert.equal(quote.assemblyLabel, `Montagem: ${brl(2000)}`)
  assert.equal(summarize([item, item], 'delivery').shippingLabel, 'Frete a confirmar')
  assert.equal(summarize([item, { ...item, shipping: consult }], '').shippingLabel, 'Frete a confirmar')
  assert.equal(summarize([{ ...item, shipping: free }], 'delivery').shippingLabel, 'Frete grátis')
  assert.equal(summarize([item], 'pickup').shippingLabel, 'Retirada na loja, sem frete')
  assert.equal(summarize([item], '').assemblyLabel, 'Montagem grátis')
  assert.equal(summarize([{ ...item, assembly: consult }, extra], '').assemblyLabel, 'Montagem a confirmar')
  assert.equal(summarize([{ ...extra, quantity: 3 }], '').assemblyLabel, `Montagem: ${brl(6000)}`)
  assert.equal(installmentLabel(item.card, item.installments, item.interest), `Até 3× de ${brl(11_000)} com 10% de juros`)
})

test('monta a mensagem completa e a compacta preservando itens, link e dados opcionais preenchidos', () => {
  const quote: PublicQuote = {
    url: 'https://loja.example/o/token', data: summarize([item], 'pickup'), whatsapp: '', demo: true,
  }
  const empty: Contact = { name: '', fulfillment: '', neighborhood: '', city: '', notes: '' }
  const full = message(quote, empty)
  assert.match(full, /^Olá! Vim pelo site da São Francisco Móveis/)
  assert.match(full, /Cadeira estofada · Bege · 4 unidades/)
  assert.ok(full.includes(`${brl(114_000)} no Pix · ${brl(132_000)} no cartão`))
  assert.match(full, /disponibilidade e o horário para retirada/)
  assert.ok(full.endsWith(`Itens com fotos: ${quote.url}`))
  assert.match(full, /valores ilustrativos/)
  assert.doesNotMatch(message({ ...quote, demo: false }, empty), /[Dd]emonstração/)
  assert.doesNotMatch(full, /SF-|CAD-BEGE|[Cc]ódigo/)
  assert.doesNotMatch(full, /Nome:|Local:|Observações:/)

  const contact = { ...empty, name: '  Ana  ', neighborhood: 'Bairro Exemplo', city: 'Cidade Exemplo', notes: 'Portaria' }
  const compact = message(quote, contact, true)
  assert.match(compact, /Nome: Ana\nModalidade: Retirada\nLocal: Bairro Exemplo, Cidade Exemplo\nObservações: Portaria/)
  assert.ok(compact.includes(quote.url))
  assert.match(compact, /• Cadeira estofada · Bege · 4 unidades\n/)
  assert.doesNotMatch(JSON.stringify(quote.data), /Ana|Bairro Exemplo|Portaria/)
  const delivery = { ...quote, data: summarize([{ ...item, shipping: consult }], 'delivery') }
  assert.match(message(delivery, empty), /cotar a entrega conjunta/)
})

test('deixa fora da mensagem o link que só abre neste computador', () => {
  for (const url of ['https://loja.example/o/t', 'http://203.0.113.9/o/t', 'https://10.example.com/o/t']) {
    assert.equal(isPublicUrl(url), true, url)
  }
  for (const url of [
    'http://127.0.0.1:3077/o/t', 'http://localhost:3077/o/t', 'http://[::1]/o/t', 'http://0.0.0.0/o/t',
    'http://10.0.0.5/o/t', 'http://192.168.0.7:3077/o/t', 'http://172.20.1.1/o/t', 'http://loja.local/o/t', 'inválida',
  ]) assert.equal(isPublicUrl(url), false, url)

  const contact: Contact = { name: '', fulfillment: '', neighborhood: '', city: '', notes: '' }
  const quote: PublicQuote = { url: 'http://127.0.0.1:3077/o/token', data: summarize([item], ''), whatsapp: '', demo: true }
  assert.doesNotMatch(message(quote, contact), /http|127\.0\.0\.1|Itens com fotos/)
})

test('abre a conversa da loja com o texto pronto e encurta seleções longas sem perder o subtotal', () => {
  const contact: Contact = { name: 'Ana & Bia', fulfillment: '', neighborhood: '', city: '', notes: 'Ligar? #2' }
  const quote: PublicQuote = { url: 'http://127.0.0.1:3077/o/token', data: summarize([item], ''), whatsapp: '', demo: true }
  const url = new URL(whatsappUrl(quote, contact))
  assert.equal(url.origin + url.pathname, 'https://wa.me/558187401810')
  assert.equal(url.searchParams.get('text'), message(quote, contact))
  assert.equal(new URL(whatsappUrl({ ...quote, whatsapp: '12025550171' }, contact)).pathname, '/12025550171')

  const long = { ...quote, data: summarize(Array.from({ length: 60 }, () => item), '') }
  const text = new URL(whatsappUrl(long, contact)).searchParams.get('text') ?? ''
  assert.equal(text, message(long, contact, true))
  assert.match(text, /• e mais 40 itens/)
  assert.ok(text.includes(brl(long.data.pixTotal)))
  assert.equal(recallCheckout(), null)
})

function fixture() {
  const stored = new Map<string, StoredQuote>()
  let products = [structuredClone(chair)]
  const settings = { quoteDays: 7, whatsapp: '' }
  const deps: Parameters<typeof createQuote>[1] = {
    async byKey(key) { return stored.get(key) ?? null },
    async insert(quote) {
      if (stored.has(quote.requestKey)) throw new Error('duplicate request key')
      stored.set(quote.requestKey, quote)
    },
    async hasIdentifier() { return false },
    async getProducts() { return products },
    async getSettings() { return settings },
    siteUrl() { return 'https://loja.example' },
    demo: true,
  }
  const request = { lines: [lineFor(chair, chair.options[0], 4)], fulfillment: 'delivery' as const, requestKey: randomUUID() }
  return { stored, deps, request, settings, setProducts: (value: Product[]) => { products = value } }
}

test('valida corpo, quantidades, duplicatas, chaves e ausência de dados de contato', () => {
  const { request } = fixture()
  assert.ok(quoteRequestSchema.safeParse(request).success)
  for (const bad of [
    { ...request, lines: [] },
    { ...request, lines: [...request.lines, ...request.lines] },
    { ...request, lines: [{ ...request.lines[0], quantity: 0 }] },
    { ...request, lines: [{ ...request.lines[0], quantity: 1.5 }] },
    { ...request, lines: [{ ...request.lines[0], pix: -1 }] },
    { ...request, lines: [{ ...request.lines[0], card: 9e17 }] },
    { ...request, requestKey: '1' },
    { ...request, name: 'Ana' },
    { ...request, fulfillment: 'correio' },
  ]) assert.equal(quoteRequestSchema.safeParse(bad).success, false)
})

test('pede revisão do catálogo para valores divergentes, item ausente ou variante indisponível', async () => {
  const { deps, request, stored, setProducts } = fixture()
  for (const products of [
    [{ ...chair, options: [{ ...chair.options[0], pix: 26_000 }] }],
    [{ ...chair, options: [{ ...chair.options[0], sku: 'CAD-VERDE' }] }],
    [{ ...chair, options: [{ ...chair.options[0], stock: 'unavailable' as const }] }],
    [],
  ]) {
    setProducts(products)
    const result = await createQuote(request, deps)
    assert.equal(result.status, 409)
    assert.ok('error' in result.body)
    assert.deepEqual(result.body.products, products)
    assert.equal(stored.size, 0)
  }
})

test('concorrência grava um orçamento e o reenvio recupera o retrato original', async () => {
  const { deps, request, stored, setProducts } = fixture()
  const results = await Promise.all([createQuote(request, deps), createQuote(request, deps)])
  const statuses = results.map(({ status }) => status).sort()
  assert.deepEqual(statuses, [200, 201])
  assert.deepEqual(results[0].body, results[1].body)
  assert.equal(stored.size, 1)
  const saved = results[0].body
  assert.ok('url' in saved)
  assert.deepEqual(Object.keys(saved).sort(), ['data', 'demo', 'url', 'whatsapp'])
  assert.match([...stored.values()][0].code, /^SF-[A-F\d]{8}$/)
  assert.doesNotMatch(JSON.stringify(saved), /SF-/)
  assert.match(saved.url.split('/').at(-1) ?? '', shareTokenPattern)
  assert.deepEqual(saved.data.items, [item])
  assert.equal(saved.whatsapp, storeWhatsapp)
  assert.ok(!stored.has(request.requestKey))

  setProducts([])
  assert.deepEqual(await createQuote(request, deps), { status: 200, body: saved })
  const changed = { ...request, lines: [{ ...request.lines[0], quantity: 2 }] }
  const rejected = await createQuote(changed, deps)
  assert.equal(rejected.status, 409)
  assert.ok('error' in rejected.body)
  assert.deepEqual(rejected.body.products, [])
  assert.equal(stored.size, 1)
})

test('usa o contato comercial em qualquer ambiente e bloqueia links revogados ou expirados', async () => {
  const { deps, request, settings, stored } = fixture()
  settings.whatsapp = '1 (202) 555-0171'
  const demo = await createQuote(request, deps)
  assert.ok('whatsapp' in demo.body)
  assert.equal(demo.body.whatsapp, '12025550171')
  const live = await createQuote({ ...request, requestKey: randomUUID() }, { ...deps, demo: false })
  assert.ok('whatsapp' in live.body)
  assert.equal(live.body.whatsapp, '12025550171')

  const quote = [...stored.values()][0]
  assert.equal(isShareable(quote, Date.parse(quote.expiresAt) - 1), true)
  assert.equal(isShareable(quote, Date.parse(quote.expiresAt)), false)
  assert.equal(isShareable({ ...quote, expiresAt: 'invalid' }), false)
  quote.revoked = true
  assert.equal(isShareable(quote), false)
  const unavailable = await createQuote(request, deps)
  assert.equal(unavailable.status, 410)
  assert.ok('error' in unavailable.body)
})
