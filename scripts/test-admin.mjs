import { chromium } from '@playwright/test'
import { config } from 'dotenv'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
config({quiet:true})
const base=process.env.SITE_URL
assert.equal(base,'http://127.0.0.1:3077')
assert.equal(process.env.DEMO_MODE,'true')
const quote=JSON.parse(fs.readFileSync('.local/orcamento.json','utf8'))
const chrome=process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'
const browser=await chromium.launch({...(fs.existsSync(chrome)?{executablePath:chrome}:{})})
const admin=await browser.newContext({baseURL:base,viewport:{width:1460,height:960}})
const visitor=await browser.newContext({baseURL:base})
const page=await admin.newPage()
const req=admin.request
page.setDefaultTimeout(20000)
page.on('pageerror',e=>console.error('Exceção no painel',e.message.slice(0,120)))
const snap=async name=>{
  await page.evaluate(()=>document.fonts.ready)
  await page.waitForTimeout(620)
  await page.screenshot({path:'.local/'+name+'.png'})
}
let toRestore,userId,quoteId
const testEmail='test-'+randomBytes(4).toString('hex')+'@catalogo.local'
try{
  for(const url of ['/api/users','/api/quotes','/api/products','/api/globals/settings']){
    const res=await visitor.request.get(url)
    assert.ok([401,403].includes(res.status()),url+' '+res.status())
  }
  await page.goto('/admin/login')
  await page.locator('input[name=email]').fill(process.env.ADMIN_EMAIL)
  await page.locator('input[name=password]').fill(process.env.ADMIN_PASSWORD)
  await page.getByRole('button',{name:'Login',exact:true}).click()
  await page.waitForURL(/\/admin\/?$/)
  await page.getByRole('heading',{name:'Central da loja',exact:true}).waitFor()
  const dashboard=page.locator('.sf-control')
  assert.equal(await dashboard.getByRole('link',{name:'Novo produto'}).getAttribute('href'),'/admin/collections/products/create')
  assert.equal(await dashboard.getByRole('link',{name:/Ver vitrine/}).getAttribute('href'),'/')
  await dashboard.getByRole('heading',{name:'Gerenciar produtos'}).waitFor()
  assert.ok(await dashboard.locator('.sf-control__row').count()>0)
  await snap('painel')
  await page.setViewportSize({width:390,height:844})
  await page.waitForFunction(()=>document.documentElement.scrollWidth===window.innerWidth)
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390)
  await snap('painel-inicio-mobile')
  await page.setViewportSize({width:1460,height:960})
  await dashboard.getByRole('searchbox').fill('DEMO-001')
  await dashboard.getByRole('button',{name:'Buscar',exact:true}).click()
  await page.waitForURL(/\/collections\/products\?search=DEMO-001$/)
  await page.getByText('Sofá de 3 lugares',{exact:true}).first().waitFor()
  console.log('Autenticação no navegador e acesso restrito OK')
  const feed='/integracoes/meta/catalogo.csv'
  assert.equal((await visitor.request.get(feed)).status(),404)
  assert.equal((await visitor.request.get(feed+'?previa=1')).status(),403)
  const preview=await req.get(feed+'?previa=1')
  assert.equal(preview.status(),200)
  assert.match(preview.headers()['content-type'],/text\/csv/)
  const csv=await preview.text()
  assert.match(csv,/Sofá de 3 lugares/)
  assert.doesNotMatch(csv,/Cliente Interno QA|ObsInternaQA|SF-[A-F0-9]{8}/)
  console.log('Prévia do catálogo Meta acessível só ao administrador na demonstração.')
  const list=await req.get('/api/products?where[sku][equals]=DEMO-001&depth=0')
  assert.equal(list.status(),200)
  const product=(await list.json()).docs[0]
  assert.equal(product.sku,'DEMO-001')
  const item='/api/products/'+product.id
  await page.goto('/admin/collections/products')
  await page.getByText('Sofá de 3 lugares').first().waitFor()
  await snap('painel-lista')
  await page.goto('/admin/collections/products/'+product.id)
  await page.locator('#field-price').waitFor()
  assert.equal(await page.locator('#field-sku:visible, #field-slug:visible').count(), 0)
  const payment = page.locator('.sf-essentials .collapsible__toggle').first()
  if ((await payment.getAttribute('class')).includes('--collapsed')) await payment.click()
  await page.getByText('Preços vigentes agora').first().waitFor()
  await snap('painel-precos')
  console.log('Formulário e prévia de preços OK')
  const token=new URL(quote.url).pathname.split('/').pop()
  const stored=(await (await req.get('/api/quotes?where[token][equals]='+token)).json()).docs[0]
  assert.match(stored.code,/^SF-/)
  assert.equal(stored.data.pixTotal,309900)
  quoteId=stored.id
  await page.goto('/admin/collections/quotes/'+stored.id)
  await page.getByText('Sofá de 3 lugares').first().waitFor()
  await snap('painel-orcamento')
  await page.setViewportSize({width:390,height:844})
  await snap('painel-orcamento-mobile')
  console.log('Consulta pelo link e referência interna OK')
  const patch=async data=>req.patch(item,{data:{...data,_status:'published'}})
  toRestore=async()=>{const res=await patch({price:product.price,featured:product.featured});assert.equal(res.status(),200)}
  await page.setViewportSize({width:1460,height:960})
  await page.goto('/admin/collections/products/'+product.id)
  await page.locator('#field-price').fill('1977')
  const featured=page.getByRole('checkbox',{name:/Destacar na vitrine/})
  if(await featured.isChecked())await featured.uncheck()
  const saved=page.waitForResponse(response=>
    new URL(response.url()).pathname===item && response.request().method()==='PATCH' && response.status()===200
  )
  await page.getByRole('button',{name:'Publicar alterações',exact:true}).click()
  await saved
  const title=await visitor.newPage()
  await title.goto('/produto/'+product.slug)
  assert.ok((await title.locator('main').innerText()).includes('1.977,00'))
  await title.goto('/')
  assert.ok(!(await title.locator('h1').innerText()).includes('Sofá'))
  await title.goto(quote.url)
  assert.ok((await title.locator('main').innerText()).includes('3.099,00'))
  console.log('Alterações de preço e destaque refletidas na vitrine. Orçamento original preservado.')
  await toRestore()
  toRestore=null
  const update=await req.patch('/api/quotes/'+quoteId,{data:{revoked:true,status:'contact',data:{pixTotal:1}}})
  assert.equal(update.status(),200)
  assert.equal((await update.json()).doc.data.pixTotal,309900)
  for(const path of ['/og.jpg','/foto/0'])assert.equal((await visitor.request.get(quote.url+path)).status(),404)
  await title.goto(quote.url)
  assert.ok(!(await title.locator('body').innerText()).includes('3.099,00'))
  console.log('Revogação de página, fotos e prévia OK')
  const pass=randomBytes(20).toString('hex')
  const editor=await req.post('/api/users',{data:{email:testEmail,password:pass,role:'editor'}})
  assert.equal(editor.status(),201)
  userId=(await editor.json()).doc.id
  const staff=await browser.newContext({baseURL:base})
  const sign=await staff.request.post('/api/users/login',{data:{email:testEmail,password:pass}})
  assert.equal(sign.status(),200)
  assert.equal((await staff.request.get('/api/quotes')).status(),200)
  assert.equal((await staff.request.get(item)).status(),200)
  assert.equal((await staff.request.get(feed+'?previa=1')).status(),403)
  const invalid=await staff.request.patch('/api/users/'+userId,{data:{role:'admin'}})
  assert.ok([401,403,404].includes(invalid.status()))
  assert.ok([401,403].includes((await staff.request.get('/api/globals/settings')).status()))
  console.log('Permissões do funcionário OK')
} finally{
  if(toRestore)await toRestore()
  if(quoteId)await req.patch('/api/quotes/'+quoteId,{data:{revoked:false,status:'generated'}})
  if(userId)await req.delete('/api/users/'+userId)
  await browser.close()
}
