import { SkeletonCards, SkeletonScreen } from '@/components/Skeleton'

export default function Loading(){
  return <SkeletonScreen label="Carregando o catálogo…">
    <div className="container catalog">
      <div className="catalog-heading">
        <div style={{width:'min(100%,420px)'}}><span className="skeleton skeleton-line skeleton-short"/><span className="skeleton skeleton-title"/></div>
        <span className="skeleton skeleton-field"/>
      </div>
      <div className="filter-rooms">{Array.from({length:6},(_,i)=><span className="skeleton skeleton-pill" key={i}/>)}</div>
      <div className="result-bar"><span className="skeleton skeleton-pill"/></div>
      <div className="product-grid"><SkeletonCards count={8}/></div>
    </div>
  </SkeletonScreen>
}
