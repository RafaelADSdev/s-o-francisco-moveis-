import type { GlobalConfig, NumberField, TextField } from 'payload'
import { storeWhatsapp } from '@/lib/loja'
import { adminOnly } from './access'

export function installments(global = false): NumberField {
  return {
    name: 'installments',
    type: 'number',
    label: 'Máximo de parcelas',
    min: 1,
    max: 24,
    required: global,
    defaultValue: global ? 10 : undefined,
    admin: { step: 1, description: global ? 'De 1 a 24 parcelas.' : 'Em branco, usa o padrão da loja.' },
    validate: (value) => {
      if (value == null && !global) return true
      return (
        (value != null && Number.isInteger(value) && value >= 1 && value <= 24) ||
        'Informe um número inteiro de 1 a 24.'
      )
    },
  }
}

function commercialPhone(): TextField {
  return {
    name: 'whatsapp',
    label: 'WhatsApp comercial',
    type: 'text',
    defaultValue: () => storeWhatsapp,
    admin: { description: 'Inclua o código do país e o DDD. Para o Brasil, comece com 55.' },
    hooks: {
      beforeValidate: [({ value }) => (typeof value === 'string' ? value.replace(/[+()\s-]/g, '') : value)],
    },
    validate: (value: unknown) =>
      (typeof value === 'string' && /^[1-9]\d{7,14}$/.test(value)) ||
      'Informe o número com código do país e DDD, usando apenas dígitos.',
  }
}

export const Settings: GlobalConfig = {
  slug: 'settings',
  label: 'Configurações da loja',
  admin: {
    group: 'Administração',
    description: 'Gerencie o contato da loja, o parcelamento padrão e a validade dos orçamentos.',
  },
  access: { read: adminOnly, update: adminOnly },
  fields: [
    commercialPhone(),
    // Preserva o campo legado no banco, sem usá-lo no atendimento.
    { name: 'testWhatsapp', type: 'text', hidden: true },
    installments(true),
    {
      name: 'quoteDays',
      label: 'Validade dos novos orçamentos em dias',
      type: 'number',
      required: true,
      defaultValue: 7,
      min: 1,
      admin: { step: 1, description: 'Após esse prazo, o link com as fotos deixa de abrir. A configuração vale para os próximos orçamentos.' },
      validate: (value: number | null | undefined) =>
        (value != null && Number.isSafeInteger(value) && value >= 1) ||
        'Informe uma quantidade inteira de dias maior que zero.',
    },
    {
      type: 'collapsible',
      label: 'Integração com a Meta',
      fields: [
        {
          name: 'metaCatalog',
          type: 'checkbox',
          defaultValue: false,
          label: 'Disponibilizar o catálogo para a Meta',
          admin: { description: 'Em produção, habilita o arquivo público com os móveis publicados. O envio é agendado no Gerenciador de Comércio.' },
        },
        { name: 'metaHelp', type: 'ui', admin: { components: { Field: '@/cms/CatalogFeed#CatalogFeed' } } },
      ],
    },
  ],
}
