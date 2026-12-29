import Link from 'next/link'
export default function NotFound(){
 return <section className="store-empty container"><h1>Móvel não encontrado</h1><p>Este modelo pode ter saído do catálogo.</p><Link href="/catalogo" className="primary-link">Ver móveis disponíveis</Link></section>
}
