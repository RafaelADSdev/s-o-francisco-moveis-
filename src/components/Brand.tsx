import { brand } from '@/lib/loja'

export function Brand({ inverse=false }: { inverse?:boolean }) {
  return <span className="store-brand"><img src={inverse?'/identidade/assinatura-branca.svg':'/identidade/assinatura-azul.svg'} width="192" height="66" alt={brand}/></span>
}

export function InstagramIcon() {
  return <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
    <rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.3"/><circle cx="17.5" cy="6.6" r="1" stroke="none" fill="currentColor"/>
  </svg>
}
