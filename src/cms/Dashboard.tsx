import { ArrowDownRight, ArrowLeftRight, ArrowRight, ArrowUpRight, ClipboardList, ImageIcon, LayoutGrid, Plus, Search, Sofa } from 'lucide-react'
import type { AdminViewServerProps } from 'payload'
import { demo } from '@/lib/urls'

const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const storeTimeZone = 'America/Recife'
const weekday = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'full',
  timeZone: storeTimeZone,
})
const storeHour = new Intl.DateTimeFormat('pt-BR', {
  hour: 'numeric',
  hourCycle: 'h23',
  timeZone: storeTimeZone,
})

type ProductRow = {
  id: string | number
  name?: string
  sku?: string
  price?: number
  featured?: boolean
  photos?: { filename?: string }[]
  _status?: 'published' | 'draft'
}

const number = (value?: number) => value?.toLocaleString('pt-BR') ?? '—'
const photo = (item?: ProductRow) => {
  const value = item?.photos?.[0]?.filename
  return value ? '/api/media/file/' + encodeURIComponent(value) : undefined
}

export async function Dashboard({ initPageResult }: AdminViewServerProps) {
  const { req, permissions } = initPageResult
  const { payload } = req
  const productAccess = permissions.collections?.products
  const canReadQuotes = Boolean(permissions.collections?.quotes?.read)
  const admin = payload.config.routes.admin
  const products = admin + '/collections/products'
  const quotes = admin + '/collections/quotes'
  const drafts = products + '?where[or][0][and][0][_status][equals]=draft'
  const pending = quotes + '?where[or][0][and][0][status][equals]=generated'
  const query = { req, overrideAccess: false as const }
  const [productList, draftList, quoteList, featureList] = await Promise.allSettled([
    productAccess?.read && payload.find({
      ...query, collection: 'products', draft: true, depth: 1, limit: 5,
      sort: '-updatedAt',
      select: { name: true, sku: true, price: true, featured: true, photos: true, _status: true },
      populate: { media: { filename: true } },
    }),
    productAccess?.read && payload.find({
      ...query, collection: 'products', draft: true, depth: 0, limit: 1,
      select: { id: true }, where: { _status: { equals: 'draft' } },
    }),
    canReadQuotes && payload.find({
      ...query, collection: 'quotes', depth: 0, limit: 3, sort: '-createdAt',
      select: { code: true }, where: { status: { equals: 'generated' } },
    }),
    productAccess?.read && payload.find({
      ...query, collection: 'products', depth: 1, limit: 1, sort: 'position',
      select: { photos: true }, populate: { media: { filename: true } },
      where: { and: [{ featured: { equals: true } }, { _status: { equals: 'published' } }] },
    }),
  ])
  const catalog = productList.status === 'fulfilled' && productList.value || undefined
  const draftCount = draftList.status === 'fulfilled' && draftList.value ? draftList.value.totalDocs : undefined
  const queue = quoteList.status === 'fulfilled' && quoteList.value || undefined
  const recent = catalog?.docs as ProductRow[] | undefined
  const feature = featureList.status === 'fulfilled' && featureList.value || undefined
  const cover = photo(feature?.docs[0] as ProductRow | undefined)
  const now = new Date()
  const hour = Number(storeHour.format(now))
  const greeting = hour < 5 || hour >= 18 ? 'Boa noite!' : hour < 12 ? 'Bom dia!' : 'Boa tarde!'

  return (
    <main className="sf-control" id="sf-admin-content">
      <header className="sf-control__top">
        <span><LayoutGrid size={16} aria-hidden="true" /> Painel da loja</span>
        <div className="sf-control__welcome">
          <strong>{greeting}</strong>
          <time dateTime={now.toISOString()}>{weekday.format(now)}</time>
        </div>
      </header>

      <section className="sf-control__hero" aria-labelledby="sf-control-title">
        {cover && <img className="sf-control__cover" src={cover} alt="" fetchPriority="high" />}
        <div className="sf-control__intro">
          {demo && <p className="sf-control__demo">Demonstração</p>}
          <h1 id="sf-control-title">Central da loja</h1>
          <p>Encontre um móvel, atualize o catálogo e acompanhe os orçamentos.</p>
          <div className="sf-control__actions">
            {productAccess?.create && <a className="sf-control__new" href={products + '/create'}>
              <Plus size={19} aria-hidden="true" /> Novo produto
            </a>}
            <a href="/" target="_blank" rel="noreferrer" aria-label="Ver vitrine em nova aba">
              Ver vitrine <ArrowUpRight size={17} aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      <nav className="sf-control__stats" aria-label="Resumo do painel">
        {productAccess?.read && <>
          <a href={products}><Sofa aria-hidden="true" /><span>Produtos cadastrados</span><strong>{number(catalog?.totalDocs)}</strong><ArrowDownRight aria-hidden="true" /></a>
          <a href={drafts}><ArrowLeftRight aria-hidden="true" /><span>Rascunhos de produtos</span><strong>{number(draftCount)}</strong><ArrowDownRight aria-hidden="true" /></a>
        </>}
        {canReadQuotes && <a href={pending}><ClipboardList aria-hidden="true" /><span>Novos orçamentos</span><strong>{number(queue?.totalDocs)}</strong><ArrowDownRight aria-hidden="true" /></a>}
      </nav>

      <div className="sf-control__workspace">
        {productAccess?.read && <section className="sf-control__products" aria-labelledby="sf-control-products">
          <header>
            <div>
              <h2 id="sf-control-products">Gerenciar produtos</h2>
              <p>Os últimos móveis atualizados na loja.</p>
            </div>
            <a className="sf-control__more" href={products}>Todos os produtos <ArrowRight size={16} aria-hidden="true" /></a>
          </header>
          <form className="sf-control__search" action={products} role="search" aria-label="Buscar produtos">
            <Search size={18} aria-hidden="true" />
            <label htmlFor="sf-product-search" className="sf-control__sr">Nome, código ou material do produto</label>
            <input id="sf-product-search" name="search" type="search" placeholder="Busque por nome, código ou material" maxLength={120} />
            <button type="submit">Buscar</button>
          </form>
          {recent?.length ? <>
            <div className="sf-control__columns" aria-hidden="true"><span>Produto</span><span>Preço normal</span><span>Situação</span><span /></div>
            <ul className="sf-control__rows">
              {recent.map(item => {
                const src = photo(item)
                return <li key={item.id}>
                  <a className="sf-control__row" href={products + '/' + item.id} aria-label={'Editar ' + (item.name || 'produto')}>
                    <span className="sf-control__item">
                      <span className="sf-control__thumb">{src
                        ? <img src={src} loading="lazy" alt="" />
                        : <ImageIcon size={18} aria-hidden="true" />}</span>
                      <span><strong>{item.name || 'Produto sem nome'}</strong><small>{item.sku}{item.featured ? ' · Destaque' : ''}</small></span>
                    </span>
                    <span className="sf-control__price">{typeof item.price === 'number' ? money.format(item.price) : '—'}</span>
                    <span className="sf-control__status" data-live={item._status === 'published'}>
                      {item._status === 'published' ? 'Publicado' : 'Rascunho'}
                    </span>
                    <span className="sf-control__edit">Editar <ArrowRight size={15} aria-hidden="true" /></span>
                  </a>
                </li>
              })}
            </ul>
          </> : <p className="sf-control__empty">
            {recent ? 'Nenhum produto cadastrado.' : 'Não foi possível carregar os produtos recentes.'}
          </p>}
        </section>}

        {canReadQuotes && <section className="sf-control__quotes" aria-labelledby="sf-control-quotes">
          <span className="sf-control__quote-icon"><ClipboardList size={22} aria-hidden="true" /></span>
          <h2 id="sf-control-quotes">Fila de orçamentos</h2>
          <p>Orçamentos registrados que aguardam atendimento.</p>
          {queue?.docs.length ? <ul>
            {queue.docs.map(item => <li key={item.id}>
              <a href={quotes + '/' + item.id}>{String(item.code || 'Orçamento')} <ArrowRight size={15} aria-hidden="true" /></a>
            </li>)}
          </ul> : <p className="sf-control__empty">{queue ? 'Nenhum orçamento novo.' : 'Fila temporariamente indisponível.'}</p>}
          <a className="sf-control__more" href={quotes}>Abrir atendimento <ArrowRight size={16} aria-hidden="true" /></a>
        </section>}
      </div>
    </main>
  )
}
