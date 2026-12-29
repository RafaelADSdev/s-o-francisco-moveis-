import {
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  FilePenLine,
  Files,
  Plus,
  Sofa,
} from 'lucide-react'
import type { AdminViewServerProps } from 'payload'
import { demo } from '@/lib/urls'

type RecentProduct = {
  id: number | string
  name?: string
  sku?: string
  photos?: { filename?: string }[]
  _status: 'published' | 'draft'
  updatedAt: string
}

const updated = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Sao_Paulo',
})

function Shortcut({
  href,
  label,
  icon: Icon,
  count,
}: {
  href: string
  label: string
  icon: typeof Sofa
  count?: number
}) {
  return (
    <a href={href} className="sf-home__shortcut">
      <Icon size={21} aria-hidden="true" />
      {label}
      <strong>{count == null ? <small>Indisponível</small> : count.toLocaleString('pt-BR')}</strong>
      <ArrowRight size={18} aria-hidden="true" />
    </a>
  )
}

export async function Dashboard({ initPageResult }: AdminViewServerProps) {
  const { req, permissions } = initPageResult
  const { payload } = req
  const access = permissions.collections
  const products = `${payload.config.routes.admin}/collections/products`
  const quotes = `${payload.config.routes.admin}/collections/quotes`
  const options = { req, overrideAccess: false }

  // A última revisão pode ser um rascunho mesmo com uma versão publicada na loja.
  const [recent, drafts, budgets] = await Promise.allSettled([
    access?.products?.read &&
      payload.find({
        ...options,
        collection: 'products',
        draft: true,
        depth: 1,
        limit: 5,
        sort: '-updatedAt',
        select: { name: true, sku: true, photos: true, _status: true, updatedAt: true },
        populate: { media: { filename: true } },
      }),
    access?.products?.read &&
      payload.find({
        ...options,
        collection: 'products',
        draft: true,
        depth: 0,
        limit: 1,
        select: { id: true },
        where: { _status: { equals: 'draft' } },
      }),
    access?.quotes?.read && payload.count({ ...options, collection: 'quotes' }),
  ])
  const latest = recent.status === 'fulfilled' ? recent.value : undefined

  return (
    <main className="sf-home">
      <header className="sf-home__header">
        <div>
          <p>São Francisco Móveis</p>
          <h1>Visão geral</h1>
          {demo && <small>Catálogo de demonstração · Valores ilustrativos</small>}
        </div>
        <div className="sf-home__actions">
          {access?.products?.create && (
            <a className="sf-home__create" href={`${products}/create`}>
              <Plus size={18} aria-hidden="true" /> Novo produto
            </a>
          )}
          <a href="/" target="_blank" rel="noreferrer" aria-label="Ver vitrine em nova aba">
            Ver vitrine <ArrowUpRight size={17} aria-hidden="true" />
          </a>
        </div>
      </header>

      {(access?.products?.read || access?.quotes?.read) && (
        <nav className="sf-home__summary" aria-label="Resumo e atalhos">
          {access.products?.read && (
            <>
              <Shortcut href={products} label="Produtos" count={latest?.totalDocs} icon={Sofa} />
              <Shortcut
                href={`${products}?where[or][0][and][0][_status][equals]=draft`}
                label="Rascunhos"
                count={drafts.status === 'fulfilled' ? drafts.value?.totalDocs : undefined}
                icon={FilePenLine}
              />
            </>
          )}
          {access.quotes?.read && (
            <Shortcut
              href={quotes}
              label="Orçamentos"
              count={budgets.status === 'fulfilled' ? budgets.value?.totalDocs : undefined}
              icon={Files}
            />
          )}
        </nav>
      )}

      {access?.products?.read && (
        <section aria-labelledby="sf-recent">
          <div className="sf-home__title">
            <h2 id="sf-recent">Produtos recentes</h2>
            <a href={products}>
              Ver todos <ArrowRight size={16} aria-hidden="true" />
            </a>
          </div>
          {!latest ? (
            <p>
              Não foi possível carregar os produtos recentes. <a href={products}>Abrir produtos</a>
            </p>
          ) : !latest.docs.length ? (
            <p>Nenhum produto cadastrado.</p>
          ) : (
            <ul className="sf-home__list">
              {(latest.docs as RecentProduct[]).map((product) => {
                const filename = product.photos?.[0]?.filename
                const published = product._status === 'published'
                return (
                  <li key={product.id}>
                    <a className="sf-home__row" href={`${products}/${product.id}`}>
                      {filename && (
                        <img
                          src={`/api/media/file/${encodeURIComponent(filename)}`}
                          width="64"
                          height="52"
                          loading="lazy"
                          alt=""
                        />
                      )}
                      <span className="sf-home__name">
                        {product.name || `Produto #${product.id}`}
                        {product.sku && <small>{product.sku}</small>}
                      </span>
                      <time dateTime={product.updatedAt}>
                        {updated.format(new Date(product.updatedAt))}
                      </time>
                      <span className="sf-home__status" data-published={published}>
                        {published ? 'Publicado' : 'Rascunho'}
                      </span>
                      <ChevronRight size={17} aria-hidden="true" />
                    </a>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      )}
    </main>
  )
}
