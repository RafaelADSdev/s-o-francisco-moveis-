import type { CollectionConfig, Field, NumberField, SelectField, TextField, UploadField } from 'payload'
import { rooms } from '@/lib/model'
import { adminOnly, staff } from './access'
import { installments } from './Settings'

type SingleTextField = Extract<TextField, { hasMany?: false }>

function requiredText(name: string, label: string, unique = false, description?: string): SingleTextField {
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

function identifier(name: 'slug' | 'sku', unique = true): SingleTextField {
  return {
    ...requiredText(name, name === 'slug' ? 'Endereço' : 'Código', unique),
    disableDuplicate: true,
    admin: { hidden: true },
  }
}

function section(label: string, fields: Field[]): Field {
  return { type: 'collapsible', label, admin: { initCollapsed: true, className: 'sf-extra' }, fields }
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
      if (typeof sku !== 'string' || !sku.trim()) continue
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
        identifier('sku', false),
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
    listSearchableFields: ['name', 'sku', 'category', 'manufacturer', 'material', 'variants.sku'],
    defaultColumns: ['name', 'price', 'promoPrice', 'stock', '_status', 'featured'],
    pagination: { defaultLimit: 25, limits: [10, 25, 50, 100] },
  },
  hooks: {
    beforeValidate: [
      ({ data, originalDoc }) => {
        if (!data) return data
        const token = () => crypto.randomUUID().replaceAll('-', '').slice(0, 12)
        const sku = () => 'SF-' + token().toUpperCase()
        data.sku = data.sku?.trim() || originalDoc?.sku || sku()
        const base = String(data.name || '')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
        data.slug = data.slug || originalDoc?.slug || (base || 'produto') + '-' + token()
        for (const row of data.variants ?? []) {
          const saved =
            row.id && originalDoc?.variants?.find((item: { id: string }) => item.id === row.id)
          row.sku = row.sku?.trim() || saved?.sku || sku()
        }
        return data
      },
    ],
  },
  defaultSort: 'position',
  fields: [
    identifier('sku'),
    {
      ...identifier('slug'),
      hasMany: false,
      validate: (value: string | null | undefined) =>
        (value && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) || 'Endereço inválido.',
    },
    {
      type: 'row',
      admin: { className: 'sf-product-editor' },
      fields: [
        { ...photos, admin: { className: 'sf-photos' } },
        {
          type: 'group',
          label: false,
          admin: { className: 'sf-essentials', hideGutter: true },
          fields: [
            {
              ...requiredText('name', 'Nome do produto'),
              admin: { className: 'sf-name', placeholder: 'Nome do móvel' },
            },
            {
              type: 'row',
              fields: [
                { name: 'room', type: 'select', label: 'Ambiente', options: [...rooms], required: true },
                requiredText('category', 'Categoria'),
              ],
            },
            { type: 'row', fields: [money('price', 'Preço', true), { ...stock, admin: {} }] },
            { name: 'featured', type: 'checkbox', label: 'Destacar na vitrine', defaultValue: false },
            section('Promoção e pagamento', [
              {
                type: 'row',
                fields: [
                  money('promoPrice', 'Preço promocional'),
                  {
                    name: 'pixDiscount',
                    type: 'number',
                    label: 'Desconto no Pix (%)',
                    min: 0,
                    max: 99.99,
                    defaultValue: 0,
                    admin: { step: 0.01 },
                  },
                ],
              },
              {
                type: 'row',
                fields: [
                  {
                    name: 'promoStart',
                    label: 'Início da promoção',
                    type: 'date',
                    admin: { ...dateAdmin },
                  },
                  {
                    name: 'promoEnd',
                    label: 'Fim da promoção',
                    type: 'date',
                    admin: { ...dateAdmin },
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
                ],
              },
              {
                name: 'stackPix',
                type: 'checkbox',
                label: 'Aplicar desconto no Pix também na promoção',
                defaultValue: false,
              },
              {
                type: 'row',
                fields: [
                  installments(),
                  {
                    name: 'interest',
                    type: 'number',
                    label: 'Juros no cartão (%)',
                    min: 0,
                    defaultValue: 0,
                    admin: { step: 0.01 },
                  },
                ],
              },
              {
                name: 'previewPrices',
                type: 'ui',
                admin: { components: { Field: '@/cms/PricePreview#PricePreview' } },
              },
            ]),
            section('Entrega e montagem', [
              { type: 'row', fields: service('shipping', 'Entrega') },
              { type: 'row', fields: service('assembly', 'Montagem') },
            ]),
          ],
        },
      ],
    },
    {
      type: 'row',
      admin: { className: 'sf-details' },
      fields: [
        {
          name: 'description',
          type: 'textarea',
          label: 'Sobre o móvel',
          admin: { rows: 5, placeholder: 'Descrição do produto' },
        },
        {
          type: 'group',
          label: 'Medidas e acabamento',
          admin: { hideGutter: true },
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'width', type: 'number', label: 'Largura (cm)', min: 0 },
                { name: 'height', type: 'number', label: 'Altura (cm)', min: 0 },
                { name: 'depth', type: 'number', label: 'Profundidade (cm)', min: 0 },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'material', type: 'text', label: 'Material' },
                { name: 'manufacturer', type: 'text', label: 'Marca' },
              ],
            },
          ],
        },
      ],
    },
    section('Variações', [variants]),
    section('Ordem na vitrine', [
      { name: 'position', label: 'Posição', type: 'number', defaultValue: 0, admin: { step: 1 } },
    ]),
  ],
}
