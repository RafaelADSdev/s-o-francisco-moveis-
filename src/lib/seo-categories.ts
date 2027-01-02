import { normalize } from './browse'
import type { Product } from './model'

export const seoCategories = [
  {
    slug: 'sofas', name: 'Sofás', match: ['sofás', 'sofás-cama', 'sofá-cama'],
    title: 'Sofás em Olinda com entrega a consultar para Recife',
    description: 'Vai comprar sofá em Recife ou Olinda? Compare medidas, tecidos e preços. Visite a loja em Olinda ou consulte disponibilidade e entrega pelo WhatsApp.',
    intro: 'Compare larguras, tecidos e cores para escolher um sofá para sua sala. Informe o bairro pelo WhatsApp para confirmar disponibilidade e entrega em Recife ou Olinda.',
    tip: 'Meça o espaço da sala e as passagens da entrada, do elevador e das portas antes de escolher o modelo.',
  },
  {
    slug: 'mesas-de-jantar', name: 'Mesas de jantar', match: ['mesas de jantar', 'conjuntos de jantar'],
    title: 'Mesas de jantar em Olinda e atendimento em Recife',
    description: 'Veja mesas e conjuntos de jantar na São Francisco Móveis, em Olinda. Compare tamanhos e preços e consulte entrega para Recife e Olinda.',
    intro: 'Encontre mesas e conjuntos de jantar para a rotina e para receber visitas. Confira as medidas e veja em cada ficha o que acompanha o modelo.',
    tip: 'Pense em quantos lugares você usa no dia a dia e deixe espaço para puxar as cadeiras e circular.',
  },
  {
    slug: 'guarda-roupas', name: 'Guarda-roupas', match: ['guarda-roupas', 'roupeiros'],
    title: 'Guarda-roupas em Olinda e atendimento em Recife',
    description: 'Compare guarda-roupas por tamanho, acabamento e preço. Visite a loja em Olinda ou consulte entrega e montagem para seu bairro de Recife ou Olinda.',
    intro: 'Compare medidas, acabamentos e distribuição interna para organizar seu quarto. Consulte as condições de entrega e montagem para o modelo escolhido.',
    tip: 'Confira a altura do teto e o espaço para abrir portas e gavetas. Se o quarto for pequeno, observe também a circulação ao lado da cama.',
  },
  {
    slug: 'camas', name: 'Camas', match: ['camas'],
    title: 'Camas em Olinda e atendimento em Recife',
    description: 'Confira camas, medidas e preços na São Francisco Móveis, em Olinda. Pergunte sobre disponibilidade e entrega para seu bairro em Recife ou Olinda.',
    intro: 'Veja tamanhos e acabamentos de camas disponíveis no catálogo. Consulte a ficha para saber quais itens acompanham o móvel e confirme a entrega com a loja.',
    tip: 'Compare as dimensões da estrutura com as medidas do colchão e do espaço disponível no quarto.',
  },
] as const

export type SeoCategory = typeof seoCategories[number]
export const categoryPath = (category: SeoCategory) => '/categoria/' + category.slug

export function categoryFor(product: Product) {
  const category = normalize(product.category)
  return seoCategories.find(entry => (entry.match as readonly string[]).some(label => normalize(label) === category))
}

export function activeCategories(products: Product[]) {
  const active = new Set(products.map(categoryFor))
  return seoCategories.filter(category => active.has(category))
}
