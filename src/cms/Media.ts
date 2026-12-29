import path from 'node:path'
import type { CollectionConfig } from 'payload'
import { deny, staff } from './access'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Foto', plural: 'Fotos' },
  admin: {
    group: 'Catálogo',
    useAsTitle: 'alt',
    defaultColumns: ['filename', 'alt', 'createdAt'],
    description:
      'Para trocar uma foto, envie uma nova e selecione-a no produto. Os orçamentos anteriores mantêm a imagem original.',
  },
  access: {
    read: (args) => args.isReadingStaticFile === true || staff(args),
    create: staff,
    update: deny,
    delete: deny,
  },
  disableDuplicate: true,
  upload: {
    staticDir: path.resolve(process.env.MEDIA_DIR || 'media'),
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
    pasteURL: false,
    focalPoint: false,
    crop: false,
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      label: 'Descrição da foto',
      required: true,
      admin: { description: 'Descreva o móvel, a cor e o ambiente para quem usa leitor de tela.' },
    },
  ],
}
