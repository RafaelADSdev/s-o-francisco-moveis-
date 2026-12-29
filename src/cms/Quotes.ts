import type { CollectionConfig } from 'payload'
import { adminOnly, deny, staff } from './access'

const frozen = {
  required: true,
  access: { update: deny },
  admin: { readOnly: true },
} as const

export const Quotes: CollectionConfig = {
  slug: 'quotes',
  labels: { singular: 'Orçamento', plural: 'Orçamentos' },
  disableDuplicate: true,
  defaultSort: '-createdAt',
  admin: {
    group: 'Atendimento',
    useAsTitle: 'code',
    listSearchableFields: ['code', 'token'],
    defaultColumns: ['code', 'status', 'data', 'createdAt', 'expiresAt', 'revoked'],
    description:
      'Busque pela parte final do link recebido no WhatsApp, depois de /o/, ou pela referência interna. Marque o início do atendimento quando a mensagem chegar.',
  },
  access: { create: deny, read: staff, update: adminOnly, delete: deny },
  hooks: {
    beforeChange: [
      ({ operation, data, originalDoc }) => {
        // Mantém o registro original inclusive em atualizações pela API local.
        if (operation === 'update') {
          for (const key of ['code', 'token', 'requestKey', 'data', 'expiresAt', 'createdAt']) {
            data[key] = originalDoc[key]
          }
        }
        return data
      },
    ],
  },
  fields: [
    { ...frozen, name: 'code', type: 'text', label: 'Referência interna', unique: true },
    { ...frozen, name: 'token', type: 'text', unique: true, admin: { hidden: true } },
    { ...frozen, name: 'requestKey', type: 'text', unique: true, admin: { hidden: true } },
    {
      name: 'summary',
      type: 'ui',
      admin: { components: { Field: '@/cms/QuoteSummary#QuoteSummary' } },
    },
    {
      name: 'status',
      label: 'Atendimento',
      type: 'select',
      required: true,
      defaultValue: 'generated',
      admin: { position: 'sidebar', components: { Cell: '@/cms/Cells#StatusCell' } },
      options: [
        { label: 'Gerado', value: 'generated' },
        { label: 'Em atendimento', value: 'contact' },
        { label: 'Vendido', value: 'sold' },
        { label: 'Perdido', value: 'lost' },
      ],
    },
    {
      ...frozen,
      name: 'expiresAt',
      type: 'date',
      label: 'Validade do link',
      admin: {
        ...frozen.admin,
        position: 'sidebar',
        date: { pickerAppearance: 'dayAndTime', displayFormat: 'dd/MM/yyyy HH:mm' },
      },
    },
    {
      name: 'revoked',
      label: 'Revogar link público',
      type: 'checkbox',
      defaultValue: false,
      admin: { position: 'sidebar' },
    },
    {
      name: 'notes',
      label: 'Observações internas',
      type: 'textarea',
      admin: { description: 'Registre o andamento sem incluir dados pessoais do cliente.' },
    },
    {
      label: 'Registro original',
      type: 'collapsible',
      admin: { initCollapsed: true },
      fields: [
        {
          ...frozen,
          name: 'data',
          type: 'json',
          label: 'Subtotal dos móveis',
          admin: {
            ...frozen.admin,
            description: 'Dados em JSON. Os valores são registrados em centavos.',
            components: { Cell: '@/cms/Cells#TotalsCell' },
          },
        },
      ],
    },
  ],
}
