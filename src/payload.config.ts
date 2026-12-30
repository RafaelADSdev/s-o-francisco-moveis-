import path from 'node:path'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { pt } from '@payloadcms/translations/languages/pt'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { Media } from './cms/Media'
import { Products } from './cms/Products'
import { Quotes } from './cms/Quotes'
import { Settings } from './cms/Settings'
import { Users } from './cms/Users'

const connectionString = process.env.DATABASE_URL
const localDatabase =
  connectionString &&
  URL.canParse(connectionString) &&
  ['localhost', '127.0.0.1', '[::1]'].includes(new URL(connectionString).hostname)

export default buildConfig({
  secret: process.env.PAYLOAD_SECRET || '',
  db: postgresAdapter({
    pool: { connectionString },
    migrationDir: path.resolve('src/migrations'),
    push: Boolean(
      localDatabase && process.env.PAYLOAD_PUSH === 'true' && process.env.NODE_ENV !== 'production',
    ),
  }),
  admin: {
    user: 'users',
    importMap: { baseDir: path.resolve('src') },
    meta: { titleSuffix: ' · São Francisco Móveis', icons: [{ url: '/identidade/simbolo.svg' }] },
    components: {
      actions: ['@/cms/ThemeToggle#ThemeToggle'],
      graphics: { Logo: '@/cms/Brand#Logo', Icon: '@/cms/Brand#Icon' },
      beforeLogin: ['@/cms/AdminLoginIntro#AdminLoginIntro'],
      beforeNavLinks: ['@/cms/AdminNavigation#AdminNavigation'],
      views: { dashboard: { Component: '@/cms/Dashboard#Dashboard' } },
    },
    dateFormat: 'dd/MM/yyyy HH:mm',
  },
  i18n: { supportedLanguages: { pt }, fallbackLanguage: 'pt' },
  typescript: { autoGenerate: false },
  graphQL: { disable: true },
  collections: [Products, Media, Quotes, Users],
  globals: [Settings],
  upload: { limits: { fileSize: 16 * 1024 * 1024 }, abortOnLimit: true },
  sharp,
})
