import type { CollectionConfig } from 'payload'
import { adminOnly, staff } from './access'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Usuário', plural: 'Usuários' },
  auth: true,
  admin: {
    group: 'Administração',
    useAsTitle: 'email',
    defaultColumns: ['email', 'role', 'updatedAt'],
  },
  access: {
    admin: staff,
    create: adminOnly,
    read: (args) => adminOnly(args) || (staff(args) && { id: { equals: args.req.user!.id } }),
    update: adminOnly,
    delete: adminOnly,
    unlock: adminOnly,
  },
  // O primeiro administrador é provisionado pelo seed local.
  endpoints: [
    { path: '/first-register', method: 'post', handler: () => new Response(null, { status: 403 }) },
  ],
  fields: [
    {
      name: 'role',
      label: 'Perfil',
      type: 'select',
      required: true,
      defaultValue: 'editor',
      options: [
        { label: 'Administrador', value: 'admin' },
        { label: 'Editor', value: 'editor' },
      ],
    },
  ],
}
