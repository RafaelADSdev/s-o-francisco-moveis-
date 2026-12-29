export function Logo() {
  return <span className="sf-logo">
    <img className="sf-positive" src="/identidade/assinatura-azul.svg" alt="São Francisco Móveis" />
    <img className="sf-negative" src="/identidade/assinatura-branca.svg" alt="São Francisco Móveis" />
  </span>
}

export function Icon() {
  return <img className="sf-icon" src="/identidade/simbolo.svg" alt="São Francisco Móveis" />
}

export function Welcome() {
  return (
    <section className="sf-welcome" aria-label="São Francisco Móveis">
      <div>
        <h2>São Francisco Móveis</h2>
        <p>
          {process.env.DEMO_MODE !== 'false'
            ? 'Catálogo de demonstração · Valores ilustrativos'
            : 'Catálogo e atendimento'}
        </p>
      </div>
      <a href="/" target="_blank" rel="noreferrer">
        Abrir vitrine ↗
      </a>
    </section>
  )
}
