import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, rmdir, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import sharp from 'sharp'
import { localPhotoName, ogHeight, ogWidth, quotePreview, readQuotePhoto } from '@/lib/quote-media'

test('aceita somente nomes locais de imagens raster em URLs de mídia do Payload', () => {
  assert.equal(localPhotoName('/api/media/file/Poltrona%20caf%C3%A9.webp'), 'Poltrona café.webp')
  assert.equal(localPhotoName('/api/media/file/sofa-02.JPG'), 'sofa-02.JPG')
  for (const url of [
    'https://loja.example/api/media/file/sofa.jpg',
    '//localhost/api/media/file/sofa.jpg',
    'file:///media/sofa.jpg',
    '/media/sofa.jpg',
    '/api/media/file/../sofa.jpg',
    '/api/media/file/%2e%2e%2fsofa.jpg',
    '/api/media/file/%5csofa.jpg',
    '/api/media/file/%00sofa.jpg',
    '/api/media/file/C%3Asofa.jpg',
    '/api/media/file/subpasta/sofa.jpg',
    '/api/media/file/CON.png',
    '/api/media/file/sofa.jpg?secret=x',
    '/api/media/file/sofa.svg',
    '/api/media/file/%zz.jpg',
  ]) assert.equal(localPhotoName(url), null, url)
})

test('lê fotos locais, descarta arquivos inválidos e compõe as duas fotos em um JPEG', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'sf-quote-media-'))
  const mediaDir = join(directory, 'media')
  const left = join(mediaDir, 'sofá.png')
  const right = join(mediaDir, 'cadeira.png')
  const falseRaster = join(mediaDir, 'indisponivel.png')
  const link = join(mediaDir, 'atalho.png')
  const outside = join(directory, 'externa.png')
  await mkdir(mediaDir)
  t.after(async () => {
    for (const file of [left, right, falseRaster, link, outside]) await rm(file, { force: true })
    await rmdir(mediaDir)
    await rmdir(directory)
  })

  const photo = (background: string) => sharp({ create: { width: 360, height: 270, channels: 3, background } }).png()
  await photo('#ed202d').toFile(left)
  await photo('#173fc9').toFile(right)
  await photo('#18cb57').toFile(outside)
  await writeFile(falseRaster, '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>')

  const leftUrl = '/api/media/file/sof%C3%A1.png'
  const rightUrl = '/api/media/file/cadeira.png'
  const safePhoto = await readQuotePhoto(leftUrl, mediaDir)
  assert.ok(safePhoto)
  assert.equal((await sharp(safePhoto).metadata()).format, 'jpeg')
  assert.equal(await readQuotePhoto('/api/media/file/indisponivel.png', mediaDir), null)
  assert.equal(await readQuotePhoto('/api/media/file/missing.jpg', mediaDir), null)

  await t.test('ignora links simbólicos para fora do diretório', async (subtest) => {
    try {
      await symlink(outside, link, 'file')
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EPERM') throw error
      subtest.skip('Esta sessão do Windows não permite criar links simbólicos.')
      return
    }
    assert.equal(await readQuotePhoto('/api/media/file/atalho.png', mediaDir), null)
  })

  const card = await quotePreview([leftUrl, leftUrl, rightUrl, 'https://example.test/external.jpg'], mediaDir)
  const meta = await sharp(card).metadata()
  assert.deepEqual([meta.format, meta.width, meta.height], ['jpeg', ogWidth, ogHeight])
  const { data, info } = await sharp(card).raw().toBuffer({ resolveWithObject: true })
  const colorAt = (x: number, y: number) => [...data.subarray((x + info.width * y) * 3, (x + info.width * y) * 3 + 3)]
  const [leftRed, , leftBlue] = colorAt(300, 350)
  const [rightRed, , rightBlue] = colorAt(900, 350)
  assert.ok(leftRed > 180 && leftBlue < 80)
  assert.ok(rightBlue > 150 && rightRed < 80)

  const fallback = await quotePreview([], mediaDir)
  assert.equal((await sharp(fallback).metadata()).format, 'jpeg')
})
