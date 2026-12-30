import Link from 'next/link'
import { ArrowUpRight, MapPin, MessageCircle } from 'lucide-react'
import { JsonLd } from '@/components/JsonLd'
import { StoreMap } from '@/components/StoreMap'
import { getSettings } from '@/lib/catalog'
import { address, brand, deliveryRegion, directions, displayPhone, whatsappLink } from '@/lib/loja'
import { pageMetadata, parseOpeningHours, storeMeta, storeSchema, storeTitle } from '@/lib/seo'
import { demo } from '@/lib/urls'

export const metadata = pageMetadata(storeTitle, storeMeta, '/loja')

const faqs = [
  {
    question: 'A loja entrega em toda a Região Metropolitana do Recife?',
    answer: `Sim. Entregamos em toda a ${deliveryRegion}. Envie o CEP e os móveis escolhidos pelo WhatsApp para a equipe confirmar o frete, o prazo e a disponibilidade.`,
  },
  {
    question: 'Posso retirar os móveis na loja física em Olinda?',
    answer: 'Sim. Combine a retirada com antecedência pelo WhatsApp para confirmar a disponibilidade do móvel e o horário de atendimento na Rua Francisco Gomes, 283, em Caixa d’Água.',
  },
  {
    question: 'A loja oferece montagem?',
    answer: 'Consulte a informação de montagem na ficha do móvel. Para artigos com montagem sob consulta, a equipe informa as condições, o custo e o agendamento pelo WhatsApp.',
  },
  {
    question: 'Quais são as formas de pagamento?',
    answer: 'O catálogo informa o preço à vista e, quando disponível para o móvel, as condições no cartão. Confirme Pix, parcelamento e o total com entrega no WhatsApp antes de fechar o pedido.',
  },
  {
    question: 'Como saber se um sofá está à pronta entrega?',
    answer: 'Abra a ficha e selecione a cor ou medida desejada. A disponibilidade pode mudar por variação, então confirme com a loja o estoque e a primeira data de entrega para seu bairro.',
  },
]

const weekday = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', timeZone: 'UTC' })
const dayIndex = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export default async function StorePage() {
  const { whatsapp } = await getSettings()
  const openingHours = parseOpeningHours(process.env.STORE_OPENING_HOURS)
  const contact = whatsappLink(whatsapp, 'Olá! Gostaria de conferir as condições de entrega de móveis para o meu bairro.')
  return (
    <div className="container seo-page">
      {!demo && <JsonLd data={storeSchema(whatsapp)} />}
      <header className="seo-page__header">
        <p className="kicker">{brand}</p>
        <h1>Visite nossa loja de móveis em Olinda</h1>
        <p>Há mais de 20 anos no mercado. Escolha seus móveis e combine a retirada em Olinda ou a entrega em toda a {deliveryRegion}.</p>
      </header>
      <section className="seo-visit" aria-labelledby="seo-visite">
        <div>
          <h2 id="seo-visite">Endereço e atendimento</h2>
          <address>{brand}<br />{address}</address>
          <a href={whatsappLink(whatsapp)}><MessageCircle size={18} aria-hidden="true" /> WhatsApp {displayPhone(whatsapp)}</a>
          <a href={directions} target="_blank" rel="noreferrer"><MapPin size={18} aria-hidden="true" /> Traçar rota no Google Maps<ArrowUpRight size={15} aria-hidden="true" /></a>
          {openingHours.length ? <dl className="seo-hours">
            {openingHours.map(({dayOfWeek, opens, closes}) => (
              <div key={dayOfWeek}>
                <dt>{weekday.format(new Date(Date.UTC(2024, 0, 7 + dayIndex.indexOf(dayOfWeek.split('/').at(-1) ?? ''))))}</dt>
                <dd>{opens} às {closes}</dd>
              </div>
            ))}
          </dl> : <p>Confirme o horário de atendimento pelo WhatsApp antes de sair.</p>}
        </div>
        <StoreMap />
      </section>
      <section className="seo-help" aria-labelledby="seo-entrega">
        <h2 id="seo-entrega">Entrega em toda a {deliveryRegion}</h2>
        <p>Atendemos Boa Viagem, Casa Forte, Boa Vista e Imbiribeira, no Recife, e Casa Caiada, Bairro Novo e Rio Doce, em Olinda, além dos demais bairros e municípios da região metropolitana.</p>
        <p>Envie o CEP e o nome do móvel. A loja informa o frete, a disponibilidade, a montagem e o primeiro prazo possível para o pedido.</p>
        <a href={contact}>Consultar frete e prazo pelo WhatsApp</a>
        <Link href="/catalogo">Escolher móveis no catálogo</Link>
      </section>
      <section className="seo-faq" aria-labelledby="seo-faq">
        <h2 id="seo-faq">Dúvidas sobre entrega e pagamento</h2>
        {faqs.map(({ question, answer }) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}
      </section>
    </div>
  )
}
