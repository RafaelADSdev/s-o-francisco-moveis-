import { getSettings } from '@/lib/catalog'
import { address, instagram } from '@/lib/loja'

export const metadata = { title:'Privacidade' }
export default async function Privacidade(){
 const {quoteDays}=await getSettings()
 return <article className="container policy">
   <h1>Privacidade</h1>
   <h2>Carrinho neste aparelho</h2>
   <p>O navegador guarda a seleção, as quantidades e os preços dos móveis. Para apagar a lista, esvazie o carrinho ou apague os dados deste site no navegador. O resumo do último orçamento pode ser recuperado na mesma aba por até 24 horas.</p>
   <h2>Orçamento e fotos</h2>
   <p>Ao gerar ou copiar o orçamento, o site registra os itens, fotos, valores e modalidade de entrega ou retirada. A equipe utiliza esse registro para o atendimento. Quem tiver o link poderá consultar a seleção por até {quoteDays} dias, salvo revogação anterior. O registro interno permanece no painel para acompanhamento.</p>
   <h2>Conversa com a loja</h2>
   <p>Nome, cidade, bairro e observações são opcionais. Esses campos entram na mensagem preparada no aparelho e ficam fora do registro e do link do orçamento. Ao abrir o WhatsApp, o texto é encaminhado para esse serviço e pode ficar no histórico do navegador. Revise a mensagem e o destinatário antes de enviar.</p>
   <h2>Como chegar</h2>
   <p>Ao exibir o mapa da loja, o navegador se conecta ao Google Maps. A rota abre no serviço do Google, onde você pode escolher o ponto de partida.</p>
   <h2>Contato</h2>
   <p>Para tirar dúvidas ou solicitar a remoção de um orçamento, entre em contato com a São Francisco Móveis pelo <a href={instagram} target="_blank" rel="noreferrer">Instagram</a> ou na loja, em {address}.</p>
 </article>
}
