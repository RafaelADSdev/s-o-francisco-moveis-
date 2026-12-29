import type { CollectionConfig, Field, NumberField, SelectField, TextField, UploadField } from 'payload'
import { rooms } from '@/lib/model'
import { adminOnly, staff } from './access'
import { installments } from './Settings'

function requiredText(name: string, label: string, unique = false, description?: string): TextField {
  return {
    name,
    label,
    type: 'text',
    required: true,
    unique,
    ...(description ? { admin: { description } } : {}),
    hooks: { beforeValidate: [({ value }) => (typeof value === 'string' ? value.trim() : value)] },
  }
}

const stock: SelectField = {
  name: 'stock',
  type: 'select',
  label: 'Disponibilidade',
  required: true,
  defaultValue: 'available',
  admin: { description: 'Indisponível continua no catálogo, mas não pode ser comprado.' },
  options: [
    { label: 'Disponível', value: 'available' },
    { label: 'Sob encomenda', value: 'order' },
    { label: 'Indisponível', value: 'unavailable' },
  ],
}

const photos: UploadField = {
  name: 'photos',
  type: 'upload',
  relationTo: 'media',
  hasMany: true,
  label: 'Fotos',
  admin: { description: 'A primeira foto é a capa. Arraste para mudar a ordem.' },
}

function money(name: string, label: string, required = false, description?: string): NumberField {
  return {
    name,
    type: 'number',
    label: label + ' (R$)',
    required,
    min: 0.01,
    admin: { step: 0.01, description, components: { Cell: '@/cms/Cells#PriceCell' } },
    validate: (value, { data, siblingData }) => {
      if (value == null && !required) return true
      if (
        value == null ||
        !Number.isFinite(value) ||
        value <= 0 ||
        value >= 1e12 ||
        !Number.isSafeInteger(Math.round(value * 100)) ||
        Math.round(value * 100) / 100 !== value
      ) {
        return 'Informe um valor positivo com até duas casas decimais.'
      }
      if (name === 'promoPrice') {
        const regular = (siblingData as { price?: number }).price ?? (data as { price?: number }).price
        if (regular != null && value >= regular)
          return 'O preço promocional deve ser menor que o preço normal.'
      }
      return true
    },
  }
}

function service(key: 'shipping' | 'assembly', label: string): Field[] {
  const price = money(key + 'Price', 'Valor: ' + label.toLowerCase(), true)
  return [
    {
      name: key + 'Mode',
      label,
      type: 'select',
      required: true,
      defaultValue: 'consult',
      options: [
        { label: 'Grátis', value: 'free' },
        { label: 'Valor fixo', value: 'fixed' },
        { label: 'A combinar', value: 'consult' },
      ],
    },
    {
      ...price,
      admin: { ...price.admin, condition: (data) => data[key + 'Mode'] === 'fixed' },
    },
  ]
}

const variants: Field = {
  name: 'variants',
  type: 'array',
  labels: { singular: 'Variação', plural: 'Variações' },
  label: 'Variações',
  admin: {
    description:
      'Se houver variações, apenas elas ficam à venda. Sem foto ou preço próprio, a opção usa os do produto.',
    initCollapsed: true,
    components: { RowLabel: '@/cms/VariantLabel#VariantLabel' },
  },
  validate: (rows) => {
    const seen = new Set<string>()
    for (const row of rows ?? []) {
      const sku = (row as { sku?: string })?.sku
      if (typeof sku !== 'string' || !sku.trim()) return 'Informe o código de cada variação.'
      const key = sku.trim().toUpperCase()
      if (seen.has(key)) return 'Código de variação repetido: ' + sku
      seen.add(key)
    }
    return true
  },
  fields: [
    {
      type: 'row',
      fields: [
        requiredText('sku', 'Código da variação (SKU)', false, 'Não repita o código em outra variação.'),
        { ...stock, admin: { description: 'Vale só para esta variação.' } },
      ],
    },
    {
      type: 'row',
      fields: [
        money('price', 'Preço normal', false, 'Em branco, usa os preços do produto.'),
        money(
          'promoPrice',
          'Preço promocional',
          false,
          'Se a variação tem preço próprio, informe aqui a promoção dela.',
        ),
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'color', label: 'Cor', type: 'text' },
        {
          name: 'hex',
          label: 'Código hexadecimal da cor',
          type: 'text',
          admin: { placeholder: '#A69787', description: 'Pinta a amostra de cor na vitrine.' },
          validate: (value: string | null | undefined) =>
            !value ||
            /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(value) ||
            'Use # e três ou seis dígitos, como #A69787.',
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'size', label: 'Tamanho', type: 'text' },
        { name: 'fabric', label: 'Tecido', type: 'text' },
        { name: 'material', label: 'Material', type: 'text' },
      ],
    },
    { ...photos, admin: { description: 'Deixe em branco para usar as fotos do produto.' } },
  ],
}

const dateAdmin = {
  date: { pickerAppearance: 'dayAndTime', displayFormat: 'dd/MM/yyyy HH:mm', timeFormat: 'HH:mm' },
} as const

export const Products: CollectionConfig = {
  slug: 'products',
  labels: { singular: 'Produto', plural: 'Produtos' },
  versions: { drafts: true, maxPerDoc: 30 },
  access: { read: staff, readVersions: staff, create: staff, update: staff, delete: adminOnly },
  admin: {
    group: 'Catálogo',
    useAsTitle: 'name',
    description: 'Salvar rascunho guarda sem mostrar na vitrine. Publicar atualiza o site.',
    listSearchableFields: ['name', 'sku', 'category', 'manufacturer', 'material', 'variants.sku'],
    defaultColumns: ['name', 'sku', 'price', 'promoPrice', 'stock', '_status', 'featured'],
    pagination: { defaultLimit: 25, limits: [10, 25, 50, 100] },
  },
  defaultSort: 'position',
  fields: [
    requiredText('name', 'Nome do produto'),
    {
      name: 'slug',
      type: 'text',
      label: 'Endereço do produto',
      unique: true,
      required: true,
      admin: { description: 'Parte final do link. Exemplo: sofa-de-linho. Mudar depois de publicar quebra links já enviados.' },
      validate: (value: string | null | undefined) =>
        (value && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) ||
        'Use letras minúsculas sem acento, números e hífens.',
    },
    requiredText('sku', 'Código (SKU)', true, 'Código interno, único para cada produto.'),
    {
      name: 'featured',
      label: 'Destacar na vitrine',
      type: 'checkbox',
      defaultValue: false,
      admin: { position: 'sidebar', description: 'Aparece primeiro na vitrine e na página inicial.' },
    },
    {
      name: 'position',
      label: 'Ordem na vitrine',
      type: 'number',
      defaultValue: 0,
      admin: { position: 'sidebar', step: 1, description: 'Números menores aparecem antes.' },
    },
    {
      name: 'previewPrices',
      type: 'ui',
      admin: { position: 'sidebar', components: { Field: '@/cms/PricePreview#PricePreview' } },
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Detalhes e fotos',
          fields: [
            photos,
            { name: 'room', type: 'select', label: 'Ambiente', options: [...rooms], required: true },
            requiredText('category', 'Categoria', false, 'Use sempre a mesma grafia. Exemplo: Sofás.'),
            { name:'manufacturer', type:'text', label:'Marca do fabricante', admin:{ description:'Se o produto tem marca, informe como ela aparece na embalagem. O catálogo da Meta usa esse campo.' } },
            { name: 'description', type: 'textarea', label: 'Descrição' },
            { name: 'material', type: 'text', label: 'Material' },
            {
              type: 'row',
              fields: [
                { name: 'width', type: 'number', label: 'Largura (cm)', min: 0 },
                { name: 'height', type: 'number', label: 'Altura (cm)', min: 0 },
                { name: 'depth', type: 'number', label: 'Profundidade (cm)', min: 0 },
              ],
            },
          ],
        },
        {
          label: 'Preços e pagamento',
          fields: [
            {
              type: 'row',
              fields: [
                money('price', 'Preço normal', true),
                money('promoPrice', 'Preço promocional', false, 'Em branco, não há promoção. Deve ser menor que o normal.'),
              ],
            },
            {
              ...stock,
              admin: {
                description:
                  'Indisponível continua no catálogo, mas não pode ser comprado. Se houver variações, vale a disponibilidade de cada uma.',
              },
            },
            {
              name: 'promoStart',
              label: 'Início da promoção',
              type: 'date',
              admin: { ...dateAdmin, description: 'Em branco, começa assim que publicar.' },
            },
            {
              name: 'promoEnd',
              label: 'Fim da promoção',
              type: 'date',
              admin: { ...dateAdmin, description: 'Em branco, a promoção não tem data para acabar.' },
              validate: (value, { data }) => {
                if (!value) return true
                const start = (data as { promoStart?: string }).promoStart
                const end = new Date(value).getTime()
                if (!Number.isFinite(end)) return 'Informe uma data válida.'
                return (
                  !start ||
                  end > new Date(start).getTime() ||
                  'O fim da promoção deve ser posterior ao início.'
                )
              },
            },
            {
              name: 'pixDiscount',
              label: 'Desconto no Pix (%)',
              type: 'number',
              min: 0,
              max: 99.99,
              defaultValue: 0,
              admin: { step: 0.01, description: 'Não vale sobre a promoção, a menos que a opção abaixo esteja marcada.' },
            },
            {
              name: 'stackPix',
              label: 'Aplicar o desconto no Pix também sobre o preço promocional',
              type: 'checkbox',
              defaultValue: false,
            },
            installments(),
            {
              name: 'interest',
              label: 'Juros totais no cartão (%)',
              type: 'number',
              min: 0,
              defaultValue: 0,
              admin: { step: 0.01, description: 'Use 0 para parcelar sem juros.' },
            },
          ],
        },
        { label: 'Variações', fields: [variants] },
        {
          label: 'Frete e montagem',
          fields: [...service('shipping', 'Frete'), ...service('assembly', 'Montagem')],
        },
      ],
    },
  ],
}
