import { chromium } from '@playwright/test'
import { config } from 'dotenv'
import assert from 'node:assert/strict'
config({ quiet: true })
const browser = await chromium.launch()
const contexto = await browser.newContext({ baseURL: process.env.SITE_URL, viewport: { width: 1440, height: 900 } })
const page = await contexto.newPage()
const erros = []
page.on('pageerror', e => erros.push(e.message.slice(0, 200)))
await page.goto('/admin/login')
await page.locator('input[name=email]').fill(process.env.ADMIN_EMAIL)
await page.locator('input[name=password]').fill(process.env.ADMIN_PASSWORD)
await page.getByRole('button', { name: 'Login', exact: true }).click()
await page.waitForURL(/\/admin\/?$/)
await page.locator('.sf-control__welcome').waitFor()
const agora = new Date()
const hora = Number(new Intl.DateTimeFormat('pt-BR', { hour: 'numeric', hourCycle: 'h23', timeZone: 'America/Recife' }).format(agora))
const esperada = hora < 5 || hora >= 18 ? 'Boa noite!' : hora < 12 ? 'Bom dia!' : 'Boa tarde!'
const dia = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'full', timeZone: 'America/Recife' }).format(agora)
assert.equal(await page.locator('.sf-control__welcome strong').innerText(), esperada)
assert.equal(await page.locator('.sf-control__welcome time').innerText(), dia)
console.log(`Saudação às ${hora}h de Recife: ${esperada} ${dia}`)
for (const tema of ['light', 'dark']) {
  await contexto.addCookies([{ name: 'payload-theme', value: tema, url: process.env.SITE_URL }])
  for (const largura of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width: largura, height: largura < 500 ? 844 : 900 })
    await page.goto('/admin')
    await page.locator('.sf-control__welcome').waitFor()
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(400)
    const m = await page.evaluate(() => {
      const r = s => { const b = document.querySelector(s).getBoundingClientRect(); return { x: b.left, y: b.top, d: b.right, b: b.bottom } }
      const a = r('.sf-control__top > span'), w = r('.sf-control__welcome')
      return {
        tema: document.documentElement.dataset.theme, rolagem: document.documentElement.scrollWidth - innerWidth,
        sobrepoe: a.x < w.d && w.x < a.d && a.y < w.b && w.y < a.b, fora: w.x < 0 || w.d > innerWidth + 1,
        letra: getComputedStyle(document.querySelector('.sf-control__welcome strong')).fontSize,
      }
    })
    console.log(tema, largura, JSON.stringify(m))
    assert.equal(m.tema, tema)
    assert.ok(m.rolagem <= 0 && !m.sobrepoe && !m.fora, `layout quebrado em ${largura}px, tema ${tema}`)
    await page.screenshot({ path: `provas/saudacao-${tema}-${largura}.png` })
  }
}
assert.deepEqual(erros, [])
await browser.close()
console.log('Saudação OK nos dois temas e em quatro larguras.')
