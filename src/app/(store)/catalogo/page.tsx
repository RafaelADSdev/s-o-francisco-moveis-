import { getProducts } from '@/lib/catalog'
import { Catalog } from './Catalog'

export const metadata={title:'Catálogo de móveis', alternates:{canonical:'/catalogo'}}

export default async function CatalogPage(){
  const products=await getProducts()
  return <Catalog products={products}/>
}
