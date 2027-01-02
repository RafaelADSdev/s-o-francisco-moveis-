import assert from 'node:assert/strict'
import { test } from 'node:test'
import { activeCategories, categoryFor, categoryPath, seoCategories } from '../src/lib/seo-categories'
import { address, brand, storeDescription, storeWhatsapp, whatsappLink } from '../src/lib/loja'
import { breadcrumbSchema, catalogTitle, homeTitle, pageMetadata, parseOpeningHours, productCopy, productPath, productSchema, storeMeta, storeSchema, storeTitle } from '../src/lib/seo'
import type { Option, Product } from '../src/lib/model'
import { siteUrl } from '../src/lib/urls'

const option: Option = {
  sku: 'SOFA-CINZA',
  label: 'Cinza · 2,50 m',
  color: 'Cinza', hex: '', size: '2,50 m', fabric: 'Linho', material: '',
  stock: 'available',
  images: ['/api/media/file/sofa-linho-cinza.webp', '/sem-foto.svg'],
  regular: 200000, price: 190000, pix: 180000, card: 190000,
  installments: 10, interest: 0, promo: true,
}
const product: Product = {
  id: 1, slug: 'sofa-linho', name: 'Sofá de linho', room: 'Sala de estar', category: 'Sofás',
  material: 'Madeira', description: 'Sofá de linho com estrutura de madeira.',
  width: 250, height: 88, depth: 97, featured: true,
  shipping: { mode: 'consult', amount: 0 }, assembly: { mode: 'consult', amount: 0 },
  options: [option],
}

test('mantém os limites de título e descrição e evita ampliar o título pelo template do layout', () => {
  const rows = [
    { title: homeTitle, description: storeDescription },
    { title: catalogTitle, description: storeDescription },
    { title: storeTitle, description: storeMeta },
    ...seoCategories,
    productCopy({ ...product, name: 'Sofá retrátil de linho cinza com assento extensível, encosto reclinável, espuma de alta densidade e pés de madeira' }),
  ]
  for (const row of rows) {
    const meta = pageMetadata(row.title, row.description, '/catalogo')
    assert.ok(row.title.length <= 60, row.title)
    assert.ok(row.description.length <= 155, row.description)
    assert.deepEqual(meta.title, { absolute: row.title })
    assert.equal(meta.alternates?.canonical, '/catalogo')
  }
})

test('encontra só categorias com produtos e tem trilha com URLs canônicas', () => {
  assert.equal(categoryFor({ ...product, category: 'SOFÁS' })?.slug, 'sofas')
  const list = activeCategories([product, { ...product, category: 'Conjuntos de jantar' }])
  assert.deepEqual(list.map(categoryPath), ['/categoria/sofas', '/categoria/mesas-de-jantar'])
  assert.deepEqual(activeCategories([]), [])
  const crumbs = breadcrumbSchema([{ name: 'Início', path: '/' }, { name: product.name, path: productPath(product) }])
  assert.equal(crumbs.itemListElement[1].item, siteUrl() + '/produto/sofa-linho')
  assert.equal(crumbs.itemListElement[1].position, 2)
})

test('mantém NAP, WhatsApp comercial e cidades atendidas no schema', () => {
  const schema = storeSchema(storeWhatsapp)
  assert.equal(schema['@type'], 'FurnitureStore')
  assert.equal(schema.name, brand)
  assert.equal(schema.telephone, '+' + storeWhatsapp)
  assert.equal(schema.contactPoint.url, whatsappLink(storeWhatsapp))
  assert.ok(address.includes('Rua Francisco Gomes, 283'))
  assert.deepEqual(schema.areaServed, [
    { '@type': 'AdministrativeArea', name: 'Região Metropolitana do Recife' },
    { '@type': 'City', name: 'Recife' },
    { '@type': 'City', name: 'Olinda' },
  ])
  assert.deepEqual(parseOpeningHours(), [])
  assert.deepEqual(parseOpeningHours('invalido'), [])
  assert.deepEqual(parseOpeningHours('{"domingo":"fechado","segunda":"09:00-18:00","terca":"26:00-18:00"}'), [{
    '@type': 'OpeningHoursSpecification', dayOfWeek: 'https://schema.org/Monday', opens: '09:00', closes: '18:00',
  }])
})

test('usa preço à vista exibido, BRL, fotos reais e disponibilidade cadastrada', () => {
  const schema = productSchema(product)
  assert.equal(schema.offers.price, '1800.00')
  assert.equal(schema.offers.priceCurrency, 'BRL')
  assert.equal(schema.offers.availability, 'https://schema.org/InStock')
  assert.deepEqual(schema.image, [siteUrl() + '/api/media/file/sofa-linho-cinza.webp'])
  assert.equal(productSchema(product, { ...option, stock: 'order' }).offers.availability, 'https://schema.org/BackOrder')
  assert.equal(productSchema(product, { ...option, stock: 'unavailable' }).offers.availability, 'https://schema.org/OutOfStock')
})
