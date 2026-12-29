import { siteUrl, demo } from '@/lib/urls'

export function CatalogFeed() {
  return <div className="sf-prices">
    <strong>Catálogo do WhatsApp Business</strong>
    {demo ? <p>A exportação pública fica bloqueada durante a demonstração.</p> :
      <p>URL para a importação agendada<br/>{siteUrl()}/integracoes/meta/catalogo.csv</p>}
    <p>Confira as variações, preços e fotos antes de conectar o catálogo. O WhatsApp pode arquivar o catálogo atual ao fazer a troca.</p>
    <p><a href="/integracoes/meta/catalogo.csv?previa=1" target="_blank" rel="noreferrer">Baixar prévia do arquivo CSV</a></p>
  </div>
}
