export function siteUrl() {
  const url = new URL(process.env.SITE_URL || 'http://127.0.0.1:3077')
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('SITE_URL inválida')
  return url.origin
}

export const demo = process.env.DEMO_MODE !== 'false'

