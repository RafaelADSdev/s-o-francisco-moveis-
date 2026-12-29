import { constants } from 'node:fs'
import { lstat, open, realpath } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import sharp from 'sharp'

const mediaPrefix = '/api/media/file/'
const formats = /\.(?:avif|jpe?g|png|webp)$/i
const windowsDeviceName = /^(?:con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])(?:\.|$)/i
const maxPhotoBytes = 16 * 1024 * 1024
const maxPhotoPixels = 32_000_000
const photoBackground = '#f8f6f1'

export function localPhotoName(url: string): string | null {
  if (!url.startsWith(mediaPrefix) || /[?#]/.test(url)) return null

  try {
    const name = decodeURIComponent(url.slice(mediaPrefix.length))
    if (!formats.test(name) || !/^[\p{L}\p{M}\p{N} _().+'%&-]+$/u.test(name)) return null
    if (Buffer.byteLength(name) > 255 || name.startsWith('.') || name.includes('..') || windowsDeviceName.test(name)) {
      return null
    }
    return name
  } catch {
    return null
  }
}

function isRaster(buffer: Buffer): boolean {
  return (
    buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) ||
    buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ||
    (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') ||
    (buffer.toString('ascii', 4, 8) === 'ftyp' && /avif|avis/.test(buffer.toString('ascii', 8, 64)))
  )
}

export async function readQuotePhoto(url: string, mediaDir = process.env.MEDIA_DIR || 'media'): Promise<Buffer | null> {
  const filename = localPhotoName(url)
  if (!filename) return null

  try {
    const directory = await realpath(resolve(mediaDir))
    const candidate = join(directory, filename)
    if (!(await lstat(candidate)).isFile()) return null
    const filePath = await realpath(candidate)
    if (dirname(filePath) !== directory) return null

    const flags = constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0)
    const file = await open(filePath, flags)
    try {
      const info = await file.stat()
      if (!info.isFile() || info.size === 0 || info.size > maxPhotoBytes) return null
      const chunks: Buffer[] = []
      for await (const chunk of file.createReadStream({ autoClose: false, start: 0, end: info.size - 1 })) {
        chunks.push(chunk)
      }
      const buffer = Buffer.concat(chunks)
      if (!isRaster(buffer)) return null

      return await sharp(buffer, { limitInputPixels: maxPhotoPixels, failOn: 'error' })
        .autoOrient()
        .resize(1200, 800, { fit: 'inside', withoutEnlargement: true })
        .flatten({ background: photoBackground })
        .jpeg({ quality: 86 })
        .toBuffer()
    } finally {
      await file.close()
    }
  } catch {
    return null
  }
}

export const ogWidth = 1200
export const ogHeight = 630

export async function quotePreview(photos: string[], mediaDir?: string): Promise<Buffer> {
  const sources = [...new Set(photos.filter(localPhotoName))].slice(0, 4)
  const images = (await Promise.all(sources.map((url) => readQuotePhoto(url, mediaDir))))
    .filter((image) => image !== null)

  const left = 48
  const top = 153
  const gap = 10
  const panelWidth = ogWidth - 2 * left
  const tileWidth = Math.floor((panelWidth - Math.max(0, images.length - 1) * gap) / Math.max(1, images.length))
  const tileHeight = 400
  const footer = images.length ? 'Itens e condições no orçamento' : 'Consulte os itens e as condições no link'
  const background = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${ogWidth}" height="${ogHeight}">
    <rect width="100%" height="100%" fill="#fff"/>
    <rect width="100%" height="10" fill="#171bc1"/>
    <rect x="${left}" y="${top}" width="${panelWidth}" height="${tileHeight}" fill="${photoBackground}"/>
    <g font-family="sans-serif">
      <text x="${left}" y="98" fill="#171e2b" font-size="44" font-weight="700">Seu orçamento</text>
      <text x="${left}" y="598" fill="#606673" font-size="24">${footer}</text>
    </g>
  </svg>`)

  const layers = await Promise.all(images.map(async (image, index) => ({
    input: await sharp(image)
      .resize(tileWidth, tileHeight, { fit: 'contain', background: photoBackground })
      .jpeg({ quality: 88 })
      .toBuffer(),
    top,
    left: left + index * (tileWidth + gap),
  })))

  const logo = await sharp(resolve('public/identidade/assinatura-azul.svg')).resize(248).png().toBuffer()
  layers.push({input:logo,top:37,left:ogWidth-left-248})
  return sharp(background).composite(layers).jpeg({ quality: 87, mozjpeg: true }).toBuffer()
}
