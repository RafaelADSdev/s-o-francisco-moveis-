'use client'
export default function StoreError({reset}:{reset:()=>void}){
 return <section className="store-empty container"><h1>Não foi possível abrir a vitrine</h1><p>Tente novamente em instantes. Sua seleção continua salva neste navegador.</p><button onClick={reset} className="primary-link">Tentar de novo</button></section>
}
