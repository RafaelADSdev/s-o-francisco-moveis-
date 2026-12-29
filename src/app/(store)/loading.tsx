import { SkeletonCards, SkeletonScreen } from '@/components/Skeleton'

export default function Loading(){
  return <SkeletonScreen label="Carregando a página…">
    <div className="feature">
      <div className="feature-photo skeleton"/>
      <div className="feature-content"><div className="skeleton-copy">
        <span className="skeleton skeleton-line skeleton-short"/>
        <span className="skeleton skeleton-title"/>
        <span className="skeleton skeleton-line"/>
        <span className="skeleton skeleton-button"/>
      </div></div>
    </div>
    <div className="container home-section"><div className="product-grid"><SkeletonCards/></div></div>
  </SkeletonScreen>
}
