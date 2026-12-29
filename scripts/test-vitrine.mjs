import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium, expect } from '@playwright/test'
import { config } from 'dotenv'

config({quiet: true})
const baseURL = process.env.SITE_URL
assert.equal(baseURL,'http://127.0.0.1:3077')
assert.equal(process.env.DEMO_MODE,'true')
const chrome = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const browser = await chromium.launch(existsSync(chrome) ? {executablePath:chrome} : {})
const errors = []

async function screen(width, settings={}) {
  const context = await browser.newContext({
    baseURL, viewport:{width,height:width < 500 ? 844 : 960}, ...settings,
  })
  // A navegação deste teste fica inteiramente na demonstração.
  await context.route('**/*', route => route.request().url().startsWith(baseURL+'/')
    ? route.continue() : route.fulfill({status:200, body:'', contentType:'text/html'}))
  const page = await context.newPage()
  page.setDefaultTimeout(7000)
  page.on('pageerror', error=>errors.push(error.message))
  return page
}
const cart = page => page.evaluate(() => JSON.parse(localStorage.getItem('sao-francisco:carrinho:v1') || '[]'))
const card = (page, name) => page.locator('.product-card').filter({has:page.getByRole('heading',{name,exact:true})})
const shot = (page,name) => page.screenshot({path:'.local/'+name+'.png'})
const settled = async page => {
  await page.locator('main section.feature .feature-photo img[data-layer="front"]').first().waitFor()
  await page.evaluate(()=>document.fonts.ready)
  await expect(page.locator('main section.feature .feature-photo')).not.toHaveAttribute('data-loading',/.+/)
  await expect(page.locator('main section.feature .feature-photo img[data-layer="pending"]')).toHaveCount(0)
}
const noOverflow = async page => {
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
}

async function hero() {
  const page = await screen(1440)
  const reduced = await screen(390,{hasTouch:true,reducedMotion:'reduce'})
  await Promise.all([page,reduced].map(async p=>{
    await p.goto('/')
    await settled(p)
  }))
  await page.mouse.move(1,1)
  await expect(page.locator('main section.feature [aria-live]')).toHaveAttribute('aria-live','off')
  await expect(page.locator('main section.feature h1')).toContainText('Mesa Aurora',{timeout:9000})
  await expect(reduced.locator('main section.feature h1')).toContainText('Sofá')
  await expect(reduced.locator('main section.feature .feature-rotation')).toHaveCount(0)
  await reduced.locator('main section.feature .feature-dots button').nth(1).tap()
  await expect(reduced.locator('main section.feature h1')).toContainText('Mesa Aurora')
  await settled(reduced)
  assert.equal(await reduced.locator('main section.feature').evaluate(el=>el.getAnimations({subtree:true}).filter(a=>a.effect.getTiming().duration>1).length),0)
  await reduced.context().close()
  await page.locator('main section.feature .feature-photo').hover()
  await expect(page.locator('main section.feature [aria-live]')).toHaveAttribute('aria-live','polite')
  await page.locator('main section.feature .feature-rotation').click()
  await page.mouse.move(1,1)
  await expect(page.locator('main section.feature .feature-rotation')).toHaveAttribute('aria-label',/Retomar/)
  await expect(page.locator('main section.feature [aria-live]')).toHaveAttribute('aria-live','polite')
  await page.locator('main section.feature').evaluate(el=>{
    window.motionLog=[]
    el.addEventListener('transitionstart',e=>window.motionLog.push([e.target.tagName,e.propertyName]))
  })
  const next=page.getByRole('button',{name:'Próximo destaque'})
  await next.click()
  await settled(page)
  await page.waitForFunction(()=>window.motionLog.some(([tag,p])=>tag==='IMG'&&p==='opacity'))
  await page.waitForTimeout(550)
  await expect(page.locator('main section.feature .feature-photo img')).toHaveCount(1)
  await expect(page.locator('main section.feature h1')).toContainText('Cama')
  await shot(page,'destaque-cama')
  await next.click()
  await next.click()
  await page.getByRole('button',{name:'Destaque anterior'}).click()
  await settled(page)
  await expect(page.locator('main section.feature h1')).toContainText('Sofá')
  await page.locator('main section.feature').getByRole('button',{name:'Caramelo'}).click()
  await settled(page)
  await expect(page.locator('main section.feature .store-price')).toContainText('2.099,00')
  await expect(page.locator('main section.feature .primary-link')).toHaveAttribute('href',/sku=/)
  const maps = new URL(await page.locator('.store-map-route').getAttribute('href'))
  assert.equal(maps.origin,'https://www.google.com')
  assert.equal(maps.pathname,'/maps/dir/')
  assert.match(maps.searchParams.get('destination'),/Francisco Gomes, 283.*Olinda/)
  assert.equal(new URL(await page.locator('#loja iframe').getAttribute('src')).searchParams.get('q'),maps.searchParams.get('destination'))
  console.log('Carrossel automático, pausa, animação da foto, trocas rápidas, cor, movimento reduzido e destino do mapa OK.')
  await page.context().close()
}

async function mobile() {
  const page = await screen(320,{hasTouch:true,isMobile:true})
  await page.goto('/')
  await settled(page)
  const client=await page.context().newCDPSession(page)
  const rect=await page.locator('main section.feature .feature-photo').boundingBox()
  const y=Math.round(rect.y+rect.height/2)
  for (const x of [265,215,160,90,50]) {
    await client.send('Input.dispatchTouchEvent',{type:x===265?'touchStart':'touchMove',touchPoints:[{x,y}]})
  }
  await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await expect(page.locator('main section.feature h1')).toContainText('Mesa Aurora')
  for (const width of [320,390,768,1024,1440,1920]) {
    await page.setViewportSize({width,height:900})
    const heights=[]
    for (let i=0;i<3;i++) {
      await page.locator('main section.feature .feature-dots button').nth(i).click()
      await settled(page)
      heights.push(Math.round((await page.locator('main section.feature').boundingBox()).height))
      await noOverflow(page)
    }
    console.log('Alturas do carrossel em',width,heights)
    assert.ok(Math.max(...heights)-Math.min(...heights)<=2,'O carrossel deslocou o restante da página em '+width+' px')
  }
  await page.setViewportSize({width:320,height:730})
  await page.goto('/catalogo')
  const sofa=card(page,'Sofá de 3 lugares')
  const trigger=sofa.locator('.quick-add-trigger')
  await expect(trigger).toBeEnabled()
  await expect(trigger).toHaveCSS('opacity','1')
  await trigger.tap()
  const dialog=page.locator('.quick-add-dialog[open]')
  await expect(dialog.locator('select')).toBeFocused()
  await dialog.locator('select').selectOption({index:1})
  await expect(dialog).toContainText('Caramelo')
  await expect(dialog).toContainText('2.099,00')
  await noOverflow(page)
  await dialog.evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)))
  await expect(dialog.locator('img[data-loading]')).toHaveCount(0)
  await shot(page,'compra-320')
  await dialog.getByRole('button',{name:'Adicionar ao carrinho'}).tap()
  await expect(dialog).toContainText('Adicionado ao carrinho')
  assert.equal((await cart(page))[0].pix,209900)
  await dialog.getByText('Continuar escolhendo').tap()
  await sofa.locator('.quick-add-photo-link').tap({position:{x:22,y:45}})
  await page.waitForURL(/sofa-de-3-lugares\?sku=/)
  await expect(page.locator('main')).toContainText('2.099,00')
  console.log('Swipe, sacola por toque, seleção de variação e ficha do produto OK.')
  await page.context().close()
}


async function purchases() {
  const page=await screen(1440)
  await page.goto('/catalogo')
  const trigger=card(page,'Mesa de cabeceira Nilo').locator('.quick-add-trigger')
  await expect(trigger).toBeEnabled()
  await expect(trigger).toHaveCSS('opacity','0')
  await card(page,'Mesa de cabeceira Nilo').locator('.card-image').hover()
  await expect(trigger).toHaveCSS('opacity','1')
  await page.waitForTimeout(450)
  await shot(page,'catalogo-hover')
  await trigger.click()
  const dialog=page.locator('.quick-add-dialog[open]')
  await expect(dialog).toContainText('Adicionado ao carrinho')
  await expect(dialog).toContainText('299,00')
  await dialog.getByText('Ver carrinho').hover()
  await expect(dialog.locator('.primary-link')).toHaveCSS('color','rgb(255, 255, 255)')
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  const chair=card(page,'Poltrona de leitura')
  const choose=chair.locator('.quick-add-trigger')
  await chair.locator('h3 a').focus()
  await page.keyboard.press('Shift+Tab')
  await expect(choose).toBeFocused()
  await expect(choose).toHaveCSS('opacity','1')
  await page.keyboard.press('Enter')
  await expect(dialog.locator('select')).toBeFocused()
  await dialog.locator('select').selectOption({index:2})
  await expect(dialog.getByRole('button',{name:'Combinação indisponível'})).toBeDisabled()
  await page.keyboard.press('Escape')
  await expect(choose).toBeFocused()
  await chair.getByRole('button',{name:'Cinza'}).click()
  await chair.locator('.card-image').hover()
  await choose.click()
  await expect(dialog).toContainText('849,00')
  await expect(dialog).toContainText('Adicionado ao carrinho')
  await dialog.getByText('Continuar escolhendo').click()
  assert.deepEqual((await cart(page)).map(x=>x.pix).sort((a,b)=>a-b),[29900,84900])
  await expect(card(page,'Cadeira giratória Noa')).toHaveCount(1)
  await expect(card(page,'Cadeira giratória Noa').locator('.quick-add-trigger')).toHaveCount(0)
  await page.locator('.bar-actions button').hover()
  await expect(page.locator('.bar-actions button svg')).not.toHaveCSS('transform','none')
  await page.locator('.filter-rooms').getByText('Quarto').hover()
  await expect(page.locator('.filter-rooms').getByText('Quarto')).not.toHaveCSS('transform','none')
  console.log('Compra rápida, hover, limite de disponibilidade, teclado, foco e Escape OK.')
  await page.context().close()
}

async function latency() {
  const page=await screen(1440)
  let release,showResults
  const photos=new Promise(resolve=>{release=resolve})
  const response=new Promise(resolve=>{showResults=resolve})
  let delayed=0
  await page.route('**/_next/image*',async route=>{
    delayed++
    await photos
    await route.continue()
  })
  await page.route('**/catalogo?**',async route=>{
    const req=route.request()
    if(req.headers().rsc==='1' && new URL(req.url()).searchParams.get('ambiente')==='Quarto')await response
    await route.continue()
  })
  try {
    await page.goto('/catalogo',{waitUntil:'domcontentloaded'})
    const photo=page.locator('main .product-card .card-image').first()
    await photo.waitFor()
    await page.waitForTimeout(600)
    assert.ok(delayed>0,'As imagens precisam passar pelo otimizador.')
    assert.ok(await photo.evaluate(el=>getComputedStyle(el,'::before').animationName.includes('skeleton-tint')))
    await shot(page,'fotos-carregando')
    release()
    await expect(photo.locator('img[data-loading]')).toHaveCount(0)
    assert.ok(await photo.locator('img').evaluate(img=>img.naturalWidth>0))
    await page.locator('.filter-rooms').getByText('Quarto').click()
    const skeleton=page.locator('.skeleton-card').first()
    await page.waitForTimeout(90)
    await expect(skeleton).toHaveCount(0)
    await expect(skeleton).toBeVisible()
    await shot(page,'catalogo-carregando')
    showResults()
    await expect(page.locator('.catalog h1')).toHaveText('Quarto')
    await expect(skeleton).toHaveCount(0)
    await expect(card(page,'Mesa de cabeceira Nilo')).toBeVisible()
    console.log('Espera simulada nas imagens e nos filtros. Skeleton aparece com atraso e sai quando os resultados chegam.')
  } finally {
    release()
    showResults()
    await page.context().close()
  }
}

try {
  for (const test of [hero,mobile,purchases,latency]) {
    if (!process.argv[2] || process.argv.slice(2).includes(test.name)) await test()
  }
  assert.deepEqual(errors,[])
} finally { await browser.close() }
