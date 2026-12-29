import assert from 'node:assert/strict'
import test from 'node:test'
import { toProduct } from '../src/lib/product'

const PRODUCT_KEYS = [
  'assembly',
  'category',
  'depth',
  'description',
  'featured',
  'height',
  'id',
  'material',
  'name',
  'options',
  'room',
  'shipping',
  'slug',
  'width',
]

const OPTION_KEYS = [
  'card',
  'color',
  'fabric',
  'hex',
  'images',
  'installments',
  'interest',
  'label',
  'material',
  'pix',
  'price',
  'promo',
  'regular',
  'sku',
  'stock',
  'size',
].sort()

const SERVICE_KEYS = ['amount', 'mode']

function baseRaw(overrides: Record<string, unknown> = {}) {
  return {
    id: 1,
    name: 'Sofá Olinda',
    slug: 'sofa-olinda',
    sku: 'SOF-OLI',
    description: 'Sofá retrátil confortável',
    room: 'Sala de estar',
    category: 'Sofás',
    material: 'Madeira de eucalipto',
    width: 250,
    height: 92,
    depth: 105,
    featured: true,
    position: 3,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
    _status: 'published',
    photos: [
      {
        id: 10,
        alt: 'Sofá na sala',
        filename: 'sofa-olinda.jpg',
        url: '/api/media/file/sofa-olinda.jpg',
        sizes: {
          thumbnail: { url: '/api/media/file/sofa-olinda-400x300.jpg' },
        },
      },
    ],
    stock: 'available',
    price: 2000,
    pixDiscount: 10,
    stackPix: false,
    interest: 0,
    shippingMode: 'free',
    shippingPrice: 99,
    assemblyMode: 'fixed',
    assemblyPrice: 120.5,
    ...overrides,
  }
}

test('converte produto simples e não expõe campos fora do contrato', () => {
  const product = toProduct(baseRaw(), 10, new Date('2026-05-10T12:00:00.000Z'))

  assert.deepEqual(Object.keys(product).sort(), PRODUCT_KEYS)
  assert.deepEqual(Object.keys(product.shipping).sort(), SERVICE_KEYS)
  assert.deepEqual(Object.keys(product.assembly).sort(), SERVICE_KEYS)
  assert.equal(product.options.length, 1)
  assert.deepEqual(Object.keys(product.options[0]).sort(), OPTION_KEYS)

  assert.equal(product.id, 1)
  assert.equal(product.slug, 'sofa-olinda')
  assert.equal(product.name, 'Sofá Olinda')
  assert.equal(product.room, 'Sala de estar')
  assert.equal(product.category, 'Sofás')
  assert.equal(product.material, 'Madeira de eucalipto')
  assert.equal(product.width, 250)
  assert.equal(product.height, 92)
  assert.equal(product.depth, 105)
  assert.equal(product.featured, true)

  // shipping free zera amount mesmo com shippingPrice legado
  assert.deepEqual(product.shipping, { mode: 'free', amount: 0 })
  assert.deepEqual(product.assembly, { mode: 'fixed', amount: 12050 })

  const [opt] = product.options
  assert.equal(opt.sku, 'SOF-OLI')
  assert.equal(opt.label, '')
  assert.equal(opt.color, '')
  assert.equal(opt.fabric, '')
  assert.equal(opt.size, '')
  assert.equal(opt.hex, '')
  assert.equal(opt.material, 'Madeira de eucalipto')
  assert.equal(opt.stock, 'available')
  assert.deepEqual(opt.images, ['/api/media/file/sofa-olinda.jpg'])
  assert.equal(opt.regular, 200000)
  assert.equal(opt.price, 200000)
  assert.equal(opt.pix, 180000)
  assert.equal(opt.installments, 10)
  assert.equal(opt.interest, 0)
  assert.equal(opt.card, 200000)
  assert.equal(opt.promo, false)
})

test('conversão de reais para centavos e percentuais sem erros de ponto flutuante', () => {
  const cases: Array<[number, number]> = [
    [19.99, 1999],
    [1.005, 101],
    [35.855, 3586],
    [0.1 + 0.2, 30],
    [1999.9, 199990],
    [1.15, 115],
  ]

  for (const [reais, expectedCents] of cases) {
    const product = toProduct(
      baseRaw({ price: reais, pixDiscount: 0, interest: 0 }),
      6,
      new Date('2026-05-10T00:00:00.000Z'),
    )
    assert.equal(product.options[0].regular, expectedCents, `falhou para ${reais}`)
  }

  // 7% de desconto no Pix (evita erro binário de 1 - 0.07)
  const pixCase = toProduct(
    baseRaw({ price: 100, pixDiscount: 7, interest: 12.5, installments: 12 }),
    10,
  )
  assert.equal(pixCase.options[0].pix, 9300)
  assert.equal(pixCase.options[0].card, 11250)
  assert.equal(pixCase.options[0].interest, 12.5)
  assert.equal(pixCase.options[0].installments, 12)

  // Arredondamento meio para cima em Pix e juros
  const halfUp = toProduct(
    baseRaw({ price: 100.5, pixDiscount: 5, interest: 5 }),
    10,
  )
  // 10050 * 95% = 9547.5 -> 9548
  assert.equal(halfUp.options[0].pix, 9548)
  // 10050 * 105% = 10552.5 -> 10553
  assert.equal(halfUp.options[0].card, 10553)
})

test('janela promocional: início inclusivo e fim exclusivo', () => {
  const start = '2026-06-01T00:00:00.000Z'
  const end = '2026-06-10T00:00:00.000Z'
  const raw = baseRaw({
    price: 2000,
    promoPrice: 1500,
    promoStart: start,
    promoEnd: end,
    pixDiscount: 10,
    stackPix: false,
  })

  // Antes do início: inativa
  const before = toProduct(raw, 10, new Date('2026-05-31T23:59:59.999Z'))
  assert.equal(before.options[0].promo, false)
  assert.equal(before.options[0].price, 200000)
  assert.equal(before.options[0].pix, 180000)

  // No exato início: ativa (inclusivo)
  const atStart = toProduct(raw, 10, new Date(start))
  assert.equal(atStart.options[0].promo, true)
  assert.equal(atStart.options[0].price, 150000)
  assert.equal(atStart.options[0].pix, 150000)

  // 1ms antes do fim: ativa
  const beforeEnd = toProduct(raw, 10, new Date('2026-06-09T23:59:59.999Z'))
  assert.equal(beforeEnd.options[0].promo, true)
  assert.equal(beforeEnd.options[0].price, 150000)

  // No exato fim: inativa (exclusivo)
  const atEnd = toProduct(raw, 10, new Date(end))
  assert.equal(atEnd.options[0].promo, false)
  assert.equal(atEnd.options[0].price, 200000)
  assert.equal(atEnd.options[0].pix, 180000)

  // Intervalo vazio (start === end): inativa
  const emptyWindow = toProduct(
    baseRaw({ price: 2000, promoPrice: 1500, promoStart: start, promoEnd: start }),
    10,
    new Date(start),
  )
  assert.equal(emptyWindow.options[0].promo, false)

  // Data inválida: inativa
  const invalidDate = toProduct(
    baseRaw({ price: 2000, promoPrice: 1500, promoStart: 'invalida' }),
    10,
    new Date(start),
  )
  assert.equal(invalidDate.options[0].promo, false)

  // Sem datas: ativa se promoPrice < price
  const unbounded = toProduct(baseRaw({ price: 2000, promoPrice: 1700 }), 10)
  assert.equal(unbounded.options[0].promo, true)
  assert.equal(unbounded.options[0].price, 170000)

  // promoPrice >= price: não é promoção
  const equalPromo = toProduct(baseRaw({ price: 2000, promoPrice: 2000 }), 10)
  assert.equal(equalPromo.options[0].promo, false)
  const higherPromo = toProduct(baseRaw({ price: 2000, promoPrice: 2200 }), 10)
  assert.equal(higherPromo.options[0].promo, false)
})

test('stackPix controla acúmulo de desconto Pix sobre promoção e juros incidem sobre preço vigente', () => {
  const noStack = toProduct(
    baseRaw({
      price: 2000,
      promoPrice: 1800,
      pixDiscount: 10,
      stackPix: false,
      interest: 10,
    }),
    8,
  )
  assert.equal(noStack.options[0].promo, true)
  assert.equal(noStack.options[0].regular, 200000)
  assert.equal(noStack.options[0].price, 180000)
  assert.equal(noStack.options[0].pix, 180000)
  assert.equal(noStack.options[0].card, 198000)

  const withStack = toProduct(
    baseRaw({
      price: 2000,
      promoPrice: 1800,
      pixDiscount: 10,
      stackPix: true,
      interest: 10,
    }),
    8,
  )
  assert.equal(withStack.options[0].promo, true)
  assert.equal(withStack.options[0].regular, 200000)
  assert.equal(withStack.options[0].price, 180000)
  assert.equal(withStack.options[0].pix, 162000)
  assert.equal(withStack.options[0].card, 198000)
})

test('variantes: somente linhas do array, SKU estável, herança de preço e regra de promo de base', () => {
  const product = toProduct(
    baseRaw({
      price: 2000,
      promoPrice: 1600,
      promoStart: '2026-06-01T00:00:00.000Z',
      promoEnd: '2026-06-15T00:00:00.000Z',
      pixDiscount: 5,
      stackPix: true,
      interest: 10,
      variants: [
        // Herda preço base e promo de base
        {
          id: 'row-1',
          sku: 'SOF-OLI-CZ-LIN',
          color: 'Cinza',
          hex: '#7d8085',
          fabric: 'Linho',
          size: '2,50 m',
          material: 'Pés de madeira',
          stock: 'available',
          photos: [
            {
              id: 21,
              url: '/api/media/file/sofa-cinza.jpg',
              sizes: { thumbnail: { url: '/api/media/file/sofa-cinza-thumb.jpg' } },
            },
          ],
        },
        // Herda preço base, mas define promo própria
        {
          id: 'row-2',
          sku: 'SOF-OLI-BG-LIN',
          color: 'Bege',
          hex: '#d9d0c1',
          fabric: 'Linho',
          size: '2,50 m',
          promoPrice: 1500,
        },
        // Preço próprio sem promo -> NÃO herda promo de base e faz fallback para foto do produto
        {
          id: 'row-3',
          sku: 'SOF-OLI-AZ-SUE',
          color: 'Azul',
          hex: 'invalido',
          fabric: 'Suede',
          size: '2,80 m',
          price: 2500,
          stock: 'order',
          photos: [],
        },
        // Preço próprio + promo própria
        {
          id: 'row-4',
          sku: 'SOF-OLI-VD-SUE',
          color: 'Verde',
          hex: '#3b5249',
          fabric: 'Suede',
          size: '2,80 m',
          price: 2500,
          promoPrice: 2200,
        },
        // Preço próprio igual ao base, sem promo -> NÃO herda promo de base
        {
          id: 'row-5',
          sku: 'SOF-OLI-PR-LIN',
          price: 2000,
        },
      ],
    }),
    10,
    new Date('2026-06-05T12:00:00.000Z'),
  )

  assert.equal(product.options.length, 5)

  const [v1, v2, v3, v4, v5] = product.options

  // V1: herdou preço base e promo de base, label com COR · TECIDO · TAMANHO · material da variante
  assert.equal(v1.sku, 'SOF-OLI-CZ-LIN')
  assert.equal(v1.label, 'Cinza · Linho · 2,50 m · Pés de madeira')
  assert.equal(v1.label.includes(product.name), false)
  assert.equal(v1.hex, '#7d8085')
  assert.equal(v1.material, 'Pés de madeira')
  assert.deepEqual(v1.images, ['/api/media/file/sofa-cinza.jpg'])
  assert.equal(v1.regular, 200000)
  assert.equal(v1.price, 160000)
  assert.equal(v1.pix, 152000)
  assert.equal(v1.card, 176000)
  assert.equal(v1.promo, true)

  // V2: herdou preço base, usou promo própria, herdou estoque e foto do produto
  assert.equal(v2.sku, 'SOF-OLI-BG-LIN')
  assert.equal(v2.label, 'Bege · Linho · 2,50 m')
  assert.equal(v2.material, '')
  assert.equal(v2.stock, 'available')
  assert.deepEqual(v2.images, ['/api/media/file/sofa-olinda.jpg'])
  assert.equal(v2.regular, 200000)
  assert.equal(v2.price, 150000)
  assert.equal(v2.promo, true)

  // V3: preço próprio sem promo -> NÃO herda promo de base
  assert.equal(v3.sku, 'SOF-OLI-AZ-SUE')
  assert.equal(v3.hex, '')
  assert.equal(v3.stock, 'order')
  assert.deepEqual(v3.images, ['/api/media/file/sofa-olinda.jpg'])
  assert.equal(v3.regular, 250000)
  assert.equal(v3.price, 250000)
  assert.equal(v3.pix, 237500)
  assert.equal(v3.card, 275000)
  assert.equal(v3.promo, false)

  // V4: preço próprio com promo própria
  assert.equal(v4.regular, 250000)
  assert.equal(v4.price, 220000)
  assert.equal(v4.pix, 209000)
  assert.equal(v4.card, 242000)
  assert.equal(v4.promo, true)

  // V5: preço próprio numericamente igual ao base não herda promo de base e label sem repetir nome
  assert.equal(v5.label, '')
  assert.equal(v5.regular, 200000)
  assert.equal(v5.price, 200000)
  assert.equal(v5.promo, false)

  // Nenhuma propriedade extra da variante vazou (ex: id do array do Payload)
  assert.equal('id' in v1, false)
})

test('fallback de fotos para /sem-foto.svg, URLs relativas e descarte de URLs inseguras', () => {
  const noPhotos = toProduct(baseRaw({ photos: [] }), 10)
  assert.deepEqual(noPhotos.options[0].images, ['/sem-foto.svg'])

  const mixedPhotos = toProduct(
    baseRaw({
      photos: [
        null,
        42,
        { id: 1, url: 'https://loja.exemplo.com/api/media/file/mesa-1.webp?v=2' },
        { id: 2, url: '/api/media/file/mesa-1.webp' }, // duplicada
        { id: 3, filename: 'mesa 2.png' }, // sem url -> deriva de filename
        { id: 4, url: 'https://externo.exemplo.com/fora.jpg' }, // rejeitada
        { id: 5, url: '/api/media/file/..%2Fsegredo' }, // rejeitada
        { id: 6, url: '/api/media/file/sofa-final.jpg', sizes: { small: { url: '/api/media/file/small.jpg' } } },
      ],
    }),
    10,
  )

  assert.deepEqual(mixedPhotos.options[0].images, [
    '/api/media/file/mesa-1.webp',
    '/api/media/file/mesa%202.png',
    '/api/media/file/sofa-final.jpg',
  ])
})

test('frete, montagem e parcelamento respeitam limites e fallbacks', () => {
  const p = toProduct(
    baseRaw({
      shippingMode: 'fixed',
      shippingPrice: 89.9,
      assemblyMode: 'consult',
      assemblyPrice: 50,
      installments: undefined,
    }),
    12,
  )
  assert.deepEqual(p.shipping, { mode: 'fixed', amount: 8990 })
  assert.deepEqual(p.assembly, { mode: 'consult', amount: 0 })
  assert.equal(p.options[0].installments, 12)

  // fixed sem valor vira consult com 0
  const invalidFixed = toProduct(
    baseRaw({
      shippingMode: 'fixed',
      shippingPrice: undefined,
      assemblyMode: 'invalido',
      installments: 30,
    }),
    10,
  )
  assert.deepEqual(invalidFixed.shipping, { mode: 'consult', amount: 0 })
  assert.deepEqual(invalidFixed.assembly, { mode: 'consult', amount: 0 })
  assert.equal(invalidFixed.options[0].installments, 24)

  const lowInstallments = toProduct(baseRaw({ installments: 0 }), 0)
  assert.equal(lowInstallments.options[0].installments, 1)

  const defaultClamped = toProduct(baseRaw({ installments: null }), 0)
  assert.equal(defaultClamped.options[0].installments, 1)
})

test('rejeita documentos, room ou variantes inválidos e SKUs duplicados', () => {
  assert.throws(() => toProduct(null, 10))
  assert.throws(() => toProduct(baseRaw({ id: 0 }), 10))
  assert.throws(() => toProduct(baseRaw({ room: 'Varanda' }), 10))
  assert.throws(() => toProduct(baseRaw({ price: 0 }), 10))
  assert.throws(() => toProduct(baseRaw({ sku: '' }), 10))
  assert.throws(() =>
    toProduct(baseRaw({ variants: [{ sku: '' }] }), 10),
  )
  assert.throws(() =>
    toProduct(baseRaw({ variants: [{ sku: 'DUP' }, { sku: 'DUP' }] }), 10),
  )
})
