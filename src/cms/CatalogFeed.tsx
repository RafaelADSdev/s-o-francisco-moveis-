import { Download } from 'lucide-react'
import { demo, siteUrl } from '@/lib/urls'

export function CatalogFeed() {
  return (
    <section className="sf-feed-preview" aria-labelledby="sf-feed-preview-heading">
      <div>
        <h2 id="sf-feed-preview-heading">Prévia do catálogo da Meta</h2>
        <p>
          {demo
            ? 'Em demonstração, somente a prévia privada está disponível.'
            : 'Confira as fotos, variações e preços antes de agendar a importação no Gerenciador de Comércio.'}
        </p>
      </div>
      {!demo && <div className="sf-feed-preview__address">
        <span>Endereço para importação</span>
        <code>{siteUrl()}/integracoes/meta/catalogo.csv</code>
      </div>}
      <a href="/integracoes/meta/catalogo.csv?previa=1" target="_blank" rel="noreferrer">
        <Download size={17} aria-hidden="true" />
        Baixar prévia do arquivo CSV
      </a>
    </section>
  )
}
