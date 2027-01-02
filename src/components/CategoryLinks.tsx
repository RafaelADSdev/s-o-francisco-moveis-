import Link from 'next/link'
import { categoryPath, type SeoCategory } from '@/lib/seo-categories'

export function CategoryLinks({ categories }: { categories: SeoCategory[] }) {
  if (!categories.length) return null
  return (
    <nav className="seo-category-links" aria-label="Categorias de móveis">
      {categories.map(category => <Link key={category.slug} href={categoryPath(category)}>{category.name}</Link>)}
    </nav>
  )
}
