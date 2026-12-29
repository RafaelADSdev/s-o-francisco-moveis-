import { cms } from '@/lib/cms'
import { getProducts, getSettings } from '@/lib/catalog'
import { demo, siteUrl } from '@/lib/urls'
import { metaFeed } from '@/lib/meta-feed'

export const dynamic='force-dynamic'

export async function GET(request:Request){
  const preview=new URL(request.url).searchParams.get('previa')==='1'
  const headers={
    'Cache-Control':'private, no-store',
    'X-Robots-Tag':'noindex, nofollow',
  }
  if(preview){
    const db=await cms()
    const {user}=await db.auth({headers:request.headers})
    if(user?.role!=='admin')return new Response(null,{status:403,headers})
  } else if(demo||!siteUrl().startsWith('https://')||!(await getSettings()).metaCatalog){
    return new Response(null,{status:404,headers})
  }
  const {csv,count}=metaFeed(await getProducts(),siteUrl())
  // Em uma importação de substituição, uma resposta vazia apagaria a lista remota.
  if(!preview && !count)return new Response(null,{status:503,headers})
  return new Response(csv,{headers:{
    ...headers,
    'Content-Type':'text/csv; charset=utf-8',
    'Content-Disposition':'attachment; filename="'+(preview?'previa-':'')+'sao-francisco-moveis.csv"',
  }})
}
